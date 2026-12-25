// Google OIDC authorization code + PKCE: https://developers.google.com/identity/openid-connect/openid-connect
// Fixed HTTPS token/UserInfo endpoints. The access token is used only server-to-server, never returned or persisted.
import {type PilotEnv,ready,clientIp,checkLimit,randomToken,digest,makeSession,fail,HttpError} from "./security.server";
const startPath="/auth/google/start",callbackPath="/auth/google/callback";
const cookieName="__Host-hy_oauth",ttl=600,maxCreators=20,maxUsedStates=3000;
const enc=new TextEncoder();
const b64=(bytes:Uint8Array)=>btoa(String.fromCharCode(...bytes)).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
const unb64=(s:string)=>Uint8Array.from(atob(s.replaceAll("-","+").replaceAll("_","/")),c=>c.charCodeAt(0));
const tokenPattern=/^[A-Za-z0-9_-]{43}$/;
const redirect=(env:PilotEnv,path:string)=>"https://"+env.ALLOWED_HOST+path;
const emailPattern=/^[^\s@,]{1,100}@[^\s@,]{1,120}$/;
function allowEmails(env:PilotEnv){
 const list=(env.GOOGLE_TEST_EMAILS??"").split(",").map(s=>s.trim().toLowerCase()).filter(Boolean);
 return list.length>0&&list.length<=20&&list.every(e=>emailPattern.test(e))?new Set(list):null;
}
export function googleEnabled(req:Request,env:PilotEnv){
 const url=new URL(req.url);
 return ready(req,env)&&env.LOCAL_PILOT!=="1"&&url.protocol==="https:"&&url.origin==="https://"+env.ALLOWED_HOST&&
 env.GOOGLE_OAUTH_ENABLED==="1"&&typeof env.GOOGLE_CLIENT_ID==="string"&&/^[A-Za-z0-9_-]{10,200}\.apps\.googleusercontent\.com$/.test(env.GOOGLE_CLIENT_ID)&&
 typeof env.GOOGLE_CLIENT_SECRET==="string"&&env.GOOGLE_CLIENT_SECRET.length>=16&&env.GOOGLE_CLIENT_SECRET.length<=512&&!!allowEmails(env);
}
function cookie(value:string,maxAge:number){return cookieName+"="+value+"; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age="+maxAge}
const clear=()=>cookie("",0);
function location(env:PilotEnv,path:string,cookies:string[],status=303){
 const h=new Headers({"Location":path.startsWith("https://accounts.google.com/")?path:redirect(env,path),"Cache-Control":"no-store","Referrer-Policy":"no-referrer"});
 for(const c of cookies)h.append("Set-Cookie",c);
 return new Response(null,{status,headers:h});
}
const rejected=(env:PilotEnv)=>location(env,"/studio?oauth=failed",[clear()]);
async function key(env:PilotEnv){return crypto.subtle.importKey("raw",enc.encode(env.SESSION_SECRET!),{name:"HMAC",hash:"SHA-256"},false,["sign","verify"])}
const signedText=(env:PilotEnv,value:string)=>"google-oidc-v1:"+env.ALLOWED_HOST+":"+env.GOOGLE_CLIENT_ID+":"+value;
async function makeState(env:PilotEnv){
 const state=randomToken(),verifier=randomToken(),expires=Math.floor(Date.now()/1000)+ttl,value=state+"."+verifier+"."+expires;
 const signature=b64(new Uint8Array(await crypto.subtle.sign("HMAC",await key(env),enc.encode(signedText(env,value)))));
 return {state,verifier,value:value+"."+signature};
}
async function verifyState(req:Request,env:PilotEnv,state:string){
 const matches=(req.headers.get("Cookie")??"").split(";").map(s=>s.trim()).filter(s=>s.startsWith(cookieName+"="));
 if(matches.length!==1)return null;
 const parts=matches[0].slice(cookieName.length+1).split(".");
 if(parts.length!==4||!tokenPattern.test(parts[0])||!tokenPattern.test(parts[1])||!/^\d{10}$/.test(parts[2])||!tokenPattern.test(parts[3])||parts[0]!==state)return null;
 const expires=Number(parts[2]),now=Math.floor(Date.now()/1000);
 if(expires<=now||expires>now+ttl+5)return null;
 try{if(!await crypto.subtle.verify("HMAC",await key(env),unb64(parts[3]),enc.encode(signedText(env,parts.slice(0,3).join(".")))))return null}
 catch{return null}
 return {verifier:parts[1],expires};
}
async function consumeState(db:D1Database,state:string,expires:number){
 const now=Math.floor(Date.now()/1000);
 // Bounded maintenance, no code/token retained; unique digest atomically prevents callback replay.
 await db.prepare("DELETE FROM oauth_state_used WHERE state_hash IN (SELECT state_hash FROM oauth_state_used WHERE expires_at<=? LIMIT 100)").bind(now).run();
 const result=await db.prepare("INSERT INTO oauth_state_used(state_hash,expires_at) SELECT ?,? WHERE (SELECT COUNT(*) FROM oauth_state_used)<? ON CONFLICT(state_hash) DO NOTHING").bind(await digest(state),expires,maxUsedStates).run();
 return result.meta.changes===1;
}
async function getGoogleOwner(db:D1Database,sub:string){
 const id=randomToken(16),hash=await digest(randomToken());
 // All account types count toward the private staging cap; an existing Google subject can still sign in at quota.
 await db.prepare("INSERT INTO creators(id,access_hash,google_sub) SELECT ?,?,? WHERE (SELECT COUNT(*) FROM creators)<? ON CONFLICT(google_sub) DO NOTHING").bind(id,hash,sub,maxCreators).run();
 const owner=await db.prepare("SELECT id FROM creators WHERE google_sub=? AND enabled=1").bind(sub).first<{id:string}>();
 return owner?.id??null;
}
async function boundedJson(response:Response):Promise<Record<string,unknown>>{
 if(!response.ok||!response.body||!/^application\/json(?:\s*;|$)/i.test(response.headers.get("Content-Type")??""))throw Error("Provider response invalid");
 const reader=response.body.getReader(),decoder=new TextDecoder("utf-8",{fatal:true});let size=0,value="";
 try{while(true){const r=await reader.read();if(r.done)break;size+=r.value.byteLength;if(size>16384){await reader.cancel();throw Error("Provider response oversized")}value+=decoder.decode(r.value,{stream:true})}value+=decoder.decode()}finally{reader.releaseLock()}
 const obj:unknown=JSON.parse(value);if(!obj||typeof obj!=="object"||Array.isArray(obj))throw Error("Provider response invalid");return obj as Record<string,unknown>;
}
async function identity(env:PilotEnv,code:string,verifier:string,fetcher:typeof fetch){
 const token=await boundedJson(await fetcher("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded","Accept":"application/json"},body:new URLSearchParams({code,client_id:env.GOOGLE_CLIENT_ID!,client_secret:env.GOOGLE_CLIENT_SECRET!,redirect_uri:redirect(env,callbackPath),grant_type:"authorization_code",code_verifier:verifier}),redirect:"manual",signal:AbortSignal.timeout(5000)}));
 const access=token.access_token;if(typeof access!=="string"||access.length<1||access.length>4096||! /^[\x21-\x7e]+$/.test(access)||typeof token.token_type!=="string"||token.token_type.toLowerCase()!=="bearer")return null;
 const info=await boundedJson(await fetcher("https://openidconnect.googleapis.com/v1/userinfo",{method:"GET",headers:{Authorization:"Bearer "+access,Accept:"application/json"},redirect:"manual",signal:AbortSignal.timeout(5000)}));
 if(typeof info.sub!=="string"||! /^[A-Za-z0-9_-]{1,255}$/.test(info.sub)||info.email_verified!==true||typeof info.email!=="string")return null;
 const email=info.email.toLowerCase();
 if(!allowEmails(env)?.has(email))return null;
 // Google is authoritative for Gmail or a Workspace address with matching verified hosted-domain claim.
 // A third-party mailbox verified at Google account creation is not sufficient for allowlisted staging.
 const domain=email.split("@")[1];
 if(domain!=="gmail.com"&&!(typeof info.hd==="string"&&info.hd.toLowerCase()===domain))return null;
 return info.sub;
}
export async function handleGoogleOAuth(req:Request,env:PilotEnv,fetcher:typeof fetch=fetch):Promise<Response>{
 const url=new URL(req.url),path=url.pathname;
 if(path!==startPath&&path!==callbackPath)return fail(404,"Không tìm thấy.");
 if(!googleEnabled(req,env))return fail(404,"Đăng nhập Google chưa khả dụng.");
 if(req.method!=="GET")return fail(405,"Phương thức không hỗ trợ.");
 if(url.search.length>1800)return fail(414,"Đường dẫn quá dài.");
 try{
  const ip=clientIp(req,env);
  await checkLimit(env.READ_LIMIT,ip);await checkLimit(env.LOGIN_LIMIT,ip);await checkLimit(env.GLOBAL_WRITE_LIMIT,"all-writes");
  if(path===startPath){
   // Same-origin link only when Fetch Metadata is available; reject third-party subresource initiations.
   const site=req.headers.get("Sec-Fetch-Site");if(site&&site!=="same-origin"&&site!=="none")return fail(403,"Nguồn yêu cầu không hợp lệ.");
   const {state,verifier,value}=await makeState(env),challenge=b64(new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(verifier))));
   const auth=new URL("https://accounts.google.com/o/oauth2/v2/auth");
   auth.search=new URLSearchParams({client_id:env.GOOGLE_CLIENT_ID!,redirect_uri:redirect(env,callbackPath),response_type:"code",scope:"openid email",state,code_challenge:challenge,code_challenge_method:"S256",access_type:"online",prompt:"select_account"}).toString();
   return location(env,auth.href,[cookie(value,ttl)]);
  }
  const states=url.searchParams.getAll("state"),codes=url.searchParams.getAll("code");
  if(states.length!==1||!tokenPattern.test(states[0]))return rejected(env);
  const state=await verifyState(req,env,states[0]);if(!state)return rejected(env);
  if(!await consumeState(env.DB!,states[0],state.expires))return rejected(env);
  if(url.searchParams.has("error")||codes.length!==1||! /^[\x21-\x7e]{1,1024}$/.test(codes[0]))return rejected(env);
  const sub=await identity(env,codes[0],state.verifier,fetcher);if(!sub)return rejected(env);
  const owner=await getGoogleOwner(env.DB!,sub);if(!owner)return rejected(env);
  return location(env,"/studio?oauth=success",[clear(),await makeSession(req,env,owner)]);
 }catch(e){if(e instanceof HttpError)return fail(e.status,e.message);return rejected(env)}
}
