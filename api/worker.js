const cors = (origin, env) => {
  const allowed = String(env.CORS_ORIGINS || "https://henrycabanayanjr.github.io").split(",").map(x=>x.trim()).filter(Boolean);
  return allowed.includes(origin) ? {"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"GET,POST,OPTIONS","Access-Control-Allow-Headers":"Content-Type","Vary":"Origin"} : {};
};
const json = (data,status=200,headers={}) => new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",...headers}});
const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");
const randomId = () => crypto.randomUUID();
const codeChars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function randomCode(){const b=crypto.getRandomValues(new Uint8Array(16));let s="";for(let i=0;i<b.length;i++)s+=codeChars[b[i]%codeChars.length];return "TALAAN-"+s.match(/.{1,4}/g).join("-");}
async function hash(v){return hex(await crypto.subtle.digest("SHA-256",enc.encode(v)));}
async function signLicense(payload,env){
  if(!env.LICENSE_SIGNING_PRIVATE_JWK)throw new Error("License signing is not configured");
  const jwk=JSON.parse(env.LICENSE_SIGNING_PRIVATE_JWK);
  const key=await crypto.subtle.importKey("jwk",jwk,{name:"ECDSA",namedCurve:"P-256"},false,["sign"]);
  const data=enc.encode(JSON.stringify(payload));
  const sig=await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},key,data);
  return {payload,signature:btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")};
}
function adminOK(req,env){const k=req.headers.get("X-TALAAN-ADMIN-KEY");return !!env.TALAAN_SUPER_ADMIN_KEY&&!!k&&k===env.TALAAN_SUPER_ADMIN_KEY;}
async function handle(req,env){
 const url=new URL(req.url),path=url.pathname,method=req.method,origin=req.headers.get("Origin")||"";
 const headers=cors(origin,env);
 if(method==="OPTIONS")return new Response(null,{status:204,headers});
 if(path==="/api/health"&&method==="GET")return json({success:true,service:"TALAAN licensing API",database:"available"},200,headers);
 try{
  if(path==="/api/v1/license/public-key"&&method==="GET"){
   if(!env.LICENSE_SIGNING_PRIVATE_JWK)return json({success:false,message:"License signing is not configured"},503,headers);
   const privateJwk=JSON.parse(env.LICENSE_SIGNING_PRIVATE_JWK);
   const publicJwk={kty:"EC",crv:"P-256",x:privateJwk.x,y:privateJwk.y,ext:true,key_ops:["verify"]};
   return json({success:true,publicKey:publicJwk},200,headers);
  }
  if(path==="/api/v1/license/activate"&&method==="POST"){
   const body=await req.json();
   const owner=String(body.ownerName||"").trim().slice(0,120),store=String(body.storeName||"").trim().slice(0,120),mobile=String(body.mobile||"").replace(/[^0-9+]/g,"").slice(0,20),device=String(body.deviceId||"").trim().slice(0,100),code=String(body.voucherCode||"").trim().toUpperCase();
   if(!owner||!store||!/^09[0-9]{9}$/.test(mobile)||!device||code.length<15||code.length>40)return json({success:false,message:"Complete the owner, store, mobile number, device and voucher fields."},400,headers);
   const codeHash=await hash(code);
   const voucher=await env.DB.prepare("SELECT id,status FROM talaan_vouchers WHERE code_hash=?").bind(codeHash).first();
   if(!voucher)return json({success:false,message:"Voucher code not recognized."},404,headers);
   if(voucher.status!=="available")return json({success:false,message:"This voucher has already been used or cancelled. Contact TALAAN support if this is your first activation."},409,headers);
   const licenseId=randomId();
   const results=await env.DB.batch([
    env.DB.prepare("UPDATE talaan_vouchers SET status='redeemed',redeemed_at=datetime('now'),license_id=? WHERE id=? AND status='available'").bind(licenseId,voucher.id),
    env.DB.prepare("INSERT INTO talaan_licenses(id,voucher_id,owner_name,store_name,mobile,device_id,last_seen_at) SELECT ?,?,?,?,?,?,datetime('now') WHERE changes()=1").bind(licenseId,voucher.id,owner,store,mobile,device)
   ]);
   const check=await env.DB.prepare("SELECT id,owner_name,store_name,mobile,device_id,status,activated_at FROM talaan_licenses WHERE id=?").bind(licenseId).first();
   if(!check)return json({success:false,message:"Voucher activation could not be completed. Please retry; the code will remain unused if activation failed."},409,headers);
   const token=await signLicense({licenseId,deviceId:device,ownerName:owner,storeName:store,activatedAt:check.activated_at,permanent:true,product:"TALAAN"},env);
   return json({success:true,license:token},200,headers);
  }
  if(path==="/api/v1/license/check"&&method==="POST"){
   const b=await req.json(),id=String(b.licenseId||""),device=String(b.deviceId||"");
   const row=await env.DB.prepare("SELECT status,device_id FROM talaan_licenses WHERE id=?").bind(id).first();
   if(!row)return json({success:false,valid:false,message:"License not found."},404,headers);
   if(row.status!=="active"||row.device_id!==device)return json({success:true,valid:false,message:"License is not active on this device."},200,headers);
   await env.DB.prepare("UPDATE talaan_licenses SET last_seen_at=datetime('now') WHERE id=?").bind(id).run();
   return json({success:true,valid:true},200,headers);
  }
  if(path.startsWith("/api/v1/central-admin/")){
   if(!adminOK(req,env))return json({success:false,message:"Unauthorized"},401);
   if(path==="/api/v1/central-admin/vouchers"&&method==="POST"){
    const b=await req.json(),qty=Math.max(1,Math.min(100,Number(b.quantity)||1)),created=[];
    for(let i=0;i<qty;i++){const code=randomCode(),id=randomId();await env.DB.prepare("INSERT INTO talaan_vouchers(id,code_hash,code_prefix,created_by) VALUES(?,?,?,?)").bind(id,await hash(code),code.slice(0,11),String(b.createdBy||"central-admin").slice(0,100)).run();created.push({id,code,status:"available"});}
    return json({success:true,vouchers:created});
   }
   if(path==="/api/v1/central-admin/vouchers"&&method==="GET"){
    const rows=await env.DB.prepare("SELECT v.id,v.code_prefix,v.status,v.created_at,v.redeemed_at,l.owner_name,l.store_name,l.mobile,l.activated_at,l.status AS license_status FROM talaan_vouchers v LEFT JOIN talaan_licenses l ON l.id=v.license_id ORDER BY v.created_at DESC LIMIT 500").all();
    return json({success:true,vouchers:rows.results||[]});
   }
   const cancel=path.match(/^\/api\/v1\/central-admin\/vouchers\/([^/]+)\/cancel$/);
   if(cancel&&method==="POST"){
    const r=await env.DB.prepare("UPDATE talaan_vouchers SET status='cancelled' WHERE id=? AND status='available'").bind(cancel[1]).run();
    return json({success:true,changed:Number(r.meta?.changes||0)});
   }
   const transfer=path.match(/^\/api\/v1\/central-admin\/licenses\/([^/]+)\/transfer$/);
   if(transfer&&method==="POST"){
    const b=await req.json(),note=String(b.note||"").trim().slice(0,500);
    const r=await env.DB.prepare("UPDATE talaan_licenses SET status='transfer_pending',transfer_note=? WHERE id=? AND status='active'").bind(note,transfer[1]).run();
    return json({success:true,changed:Number(r.meta?.changes||0),message:"Transfer marked for controlled recovery. The previous device can remain usable offline until it reconnects."});
   }
  }
  return json({success:false,message:"Route not found"},404,headers);
 }catch(e){return json({success:false,message:e.message||"Request failed"},500,headers);}
}
export default {fetch:handle};
