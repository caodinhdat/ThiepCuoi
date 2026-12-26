export interface Limiter { limit(input:{key:string}):Promise<{success:boolean}> }
export interface PilotEnv {
 DB?: D1Database; PHOTOS?: R2Bucket; MEDIA_ENABLED?:string; MEDIA_LIMIT?:Limiter; MEDIA_READ_LIMIT?:Limiter; READ_LIMIT?:Limiter; LOGIN_LIMIT?:Limiter; WRITE_LIMIT?:Limiter; RSVP_LIMIT?:Limiter; GLOBAL_WRITE_LIMIT?:Limiter;
 GOOGLE_OAUTH_ENABLED?:string; GOOGLE_CLIENT_ID?:string; GOOGLE_CLIENT_SECRET?:string; GOOGLE_TEST_EMAILS?:string;
 SESSION_SECRET?:string; TURNSTILE_SECRET?:string; TURNSTILE_SITEKEY?:string; PILOT_ENABLED?:string; LOCAL_PILOT?:string; ALLOWED_HOST?:string;
}
export const MAX_BODY=16*1024;
const enc=new TextEncoder();
const b64=(b:Uint8Array)=>btoa(String.fromCharCode(...b)).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
function unb64(s:string){return Uint8Array.from(atob(s.replaceAll("-","+").replaceAll("_","/")), c=>c.charCodeAt(0))}
export const randomToken=(bytes=32)=>b64(crypto.getRandomValues(new Uint8Array(bytes)));
export async function digest(value:string){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(value))),b=>b.toString(16).padStart(2,"0")).join("")}
export const localPilot=(req:Request,env:PilotEnv)=>env.LOCAL_PILOT==="1" && ["localhost","127.0.0.1","[::1]"].includes(new URL(req.url).hostname);
export function ready(req:Request,env:PilotEnv) {
 const url=new URL(req.url);
 return env.PILOT_ENABLED==="1" && !!env.DB && !!env.SESSION_SECRET && env.SESSION_SECRET.length>=43 && !!env.READ_LIMIT && !!env.LOGIN_LIMIT && !!env.WRITE_LIMIT && !!env.RSVP_LIMIT && !!env.GLOBAL_WRITE_LIMIT &&
 (localPilot(req,env) || (url.protocol==="https:" && !!env.ALLOWED_HOST && url.hostname===env.ALLOWED_HOST && !!env.TURNSTILE_SECRET && !!env.TURNSTILE_SITEKEY));
}
export function clientIp(req:Request,env:PilotEnv) {
 // Only trust Cloudflare-provided CF-Connecting-IP, not arbitrary X-Forwarded-For. No IPs persisted.
 return localPilot(req,env)?"local":(req.headers.get("CF-Connecting-IP")||"unknown").slice(0,64);
}
export function sameOrigin(req:Request){
 return req.headers.get("Origin")===new URL(req.url).origin && (!req.headers.has("Sec-Fetch-Site") || req.headers.get("Sec-Fetch-Site")==="same-origin");
}
export class HttpError extends Error { constructor(public status:number,message:string){super(message)} }
export async function readJson(req:Request):Promise<unknown> {
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get("Content-Type")||""))throw new HttpError(415,"Chỉ nhận JSON.");
 if(req.headers.has("Content-Encoding") && req.headers.get("Content-Encoding")!=="identity")throw new HttpError(415,"Không nhận dữ liệu nén.");
 const length=req.headers.get("Content-Length");
 if(length!==null && (!/^\d+$/.test(length)||Number(length)>MAX_BODY))throw new HttpError(413,"Dữ liệu quá lớn.");
 if(!req.body)throw new HttpError(400,"Thiếu dữ liệu.");
 const reader=req.body.getReader(), chunks:Uint8Array[]=[];let size=0;
 try{
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_BODY){await reader.cancel();throw new HttpError(413,"Dữ liệu quá lớn.")}chunks.push(value)}
 }finally{reader.releaseLock()}
 const data=new Uint8Array(size);let offset=0;for(const chunk of chunks){data.set(chunk,offset);offset+=chunk.byteLength}
 try {return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(data))}catch{throw new HttpError(400,"JSON không hợp lệ.")}
}
export const json=(body:unknown,status=200,extra?:HeadersInit)=>Response.json(body,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff",...extra}});
export function fail(status:number,message:string){return json({error:message},status,status===429?{"Retry-After":"60"}:undefined)}
export async function checkLimit(limiter:Limiter|undefined,key:string){if(!limiter)throw new HttpError(503,"Tạm đóng để bảo vệ hệ thống.");try{if(!(await limiter.limit({key})).success)throw new HttpError(429,"Bạn thao tác hơi nhanh. Vui lòng thử lại sau 1 phút.")}catch(e){if(e instanceof HttpError)throw e;throw new HttpError(503,"Tạm đóng để bảo vệ hệ thống.")}}
function cookieName(req:Request,env:PilotEnv){return localPilot(req,env)?"hy_local":"__Host-hy"}
const maxAge=8*3600;
async function key(secret:string){return crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign","verify"])}
// Domain separation and the server-side registry deliberately invalidate legacy self-contained cookies.
const signedSessionText=(req:Request,env:PilotEnv,msg:string)=>"hy-session-v2:"+cookieName(req,env)+":"+new URL(req.url).origin+":"+msg;
export async function makeSession(req:Request,env:PilotEnv,owner:string){
 if(!env.DB||!env.SESSION_SECRET||env.SESSION_SECRET.length<43)throw new HttpError(503,"Đăng nhập chưa khả dụng.");
 const created=Math.floor(Date.now()/1000),expires=created+maxAge,nonce=randomToken(16);
 const msg=owner+"."+expires+"."+nonce;
 const sig=b64(new Uint8Array(await crypto.subtle.sign("HMAC",await key(env.SESSION_SECRET),enc.encode(signedSessionText(req,env,msg)))));
 // Cap/expiry maintenance occurs in the same SQL statement via trigger; never return a cookie for an unregistered session.
 const r=await env.DB.prepare("INSERT INTO creator_sessions(nonce_hash,owner_id,created_at,expires_at) SELECT ?,id,?,? FROM creators WHERE id=? AND enabled=1 RETURNING owner_id").bind(await digest(nonce),created,expires,owner).first<{owner_id:string}>();
 if(r?.owner_id!==owner)throw new HttpError(401,"Tài khoản không khả dụng.");
 return cookieName(req,env)+"="+msg+"."+sig+"; Path=/; HttpOnly; SameSite=Strict; Max-Age="+maxAge+(localPilot(req,env)?"":"; Secure");
}
export function clearSession(req:Request,env:PilotEnv){return cookieName(req,env)+"=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0"+(localPilot(req,env)?"":"; Secure")}
async function signedSession(req:Request,env:PilotEnv):Promise<{owner:string;nonceHash:string;expires:number}|null>{
 if(!env.SESSION_SECRET||env.SESSION_SECRET.length<43)return null;
 const cookie=(req.headers.get("Cookie")||"").split(";").map(x=>x.trim()).filter(s=>s.startsWith(cookieName(req,env)+"="));if(cookie.length!==1)return null;
 const parts=cookie[0].slice(cookieName(req,env).length+1).split(".");
 if(parts.length!==4||!/^[A-Za-z0-9_-]{22}$/.test(parts[0])||!/^\d{10}$/.test(parts[1])||!/^[A-Za-z0-9_-]{22}$/.test(parts[2])||!/^[A-Za-z0-9_-]{43}$/.test(parts[3]))return null;
 const now=Math.floor(Date.now()/1000),expires=Number(parts[1]);if(expires<=now||expires>now+maxAge+5)return null;
 try{
  const ok=await crypto.subtle.verify("HMAC",await key(env.SESSION_SECRET),unb64(parts[3]),enc.encode(signedSessionText(req,env,parts.slice(0,3).join("."))));
  return ok?{owner:parts[0],nonceHash:await digest(parts[2]),expires}:null;
 }catch{return null}
}
export async function sessionOwner(req:Request,env:PilotEnv,beforeLookup?:(owner:string)=>Promise<void>):Promise<string|null>{
 if(!env.DB)return null;
 const session=await signedSession(req,env);if(!session)return null; // Invalid, forged or legacy cookies do not hit D1.
 if(beforeLookup)await beforeLookup(session.owner); // Rate-limit trusted owner claims before D1.
 const row=await env.DB.prepare("SELECT s.owner_id AS id FROM creator_sessions s JOIN creators c ON c.id=s.owner_id WHERE s.nonce_hash=? AND s.owner_id=? AND s.expires_at=? AND s.expires_at>? AND c.enabled=1").bind(session.nonceHash,session.owner,session.expires,Math.floor(Date.now()/1000)).first<{id:string}>();
 return row?.id??null;
}
export async function revokeCurrentSession(req:Request,env:PilotEnv){
 const session=await signedSession(req,env);
 if(session&&env.DB)await env.DB.prepare("DELETE FROM creator_sessions WHERE nonce_hash=? AND owner_id=?").bind(session.nonceHash,session.owner).run();
}
export async function revokeAllSessions(db:D1Database,owner:string){
 await db.prepare("DELETE FROM creator_sessions WHERE owner_id=?").bind(owner).run();
}
export async function verifyTurnstile(req:Request,env:PilotEnv,token:unknown,slug:string,fetcher=fetch,action="rsvp"){
 if(localPilot(req,env))return true;
 if(typeof token!=="string"||!token||token.length>2048||!env.TURNSTILE_SECRET)return false;
 try{
  const res=await fetcher("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({secret:env.TURNSTILE_SECRET,response:token,remoteip:clientIp(req,env)}),signal:AbortSignal.timeout(4000)});
  if(!res.ok)return false;const data=await res.json() as {success?:boolean;hostname?:string;action?:string;cdata?:string};return data.success===true&&data.hostname===new URL(req.url).hostname&&data.action===action&&data.cdata===slug;
 }catch{return false}
}
export function secured(response:Response,nonce:string,privatePage=true,development=false){
 const h=new Headers(response.headers);h.set("X-Content-Type-Options","nosniff");h.set("X-Frame-Options","DENY");h.set("Referrer-Policy","no-referrer");h.set("Permissions-Policy","camera=(), microphone=(), geolocation=(), payment=()");
 // Vite HMR requires development script and socket concessions; prod uses per-request nonce.
 h.set("Content-Security-Policy",`default-src 'self'; script-src 'self' https://challenges.cloudflare.com ${development?"'unsafe-inline' 'unsafe-eval'":"'nonce-"+nonce+"'"}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' https:; connect-src 'self' https://challenges.cloudflare.com${development?" ws: wss:":""}; frame-src https://challenges.cloudflare.com; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'`);
 if(privatePage)h.set("Cache-Control","no-store");
 return new Response(response.body,{status:response.status,statusText:response.statusText,headers:h})
}
