/** Produce a staging-only Wrangler config from the locally built artifact.
 * This script NEVER sends network requests, creates Cloud resources, or deploys.
 * Pass operator attestations only after the corresponding Access checks.
 */
import {existsSync,readFileSync,writeFileSync} from "node:fs";
import {fileURLToPath,pathToFileURL} from "node:url";
import path from "node:path";
const root=fileURLToPath(new URL("../",import.meta.url));
const name="thiepcuoi-staging";
const limits=[["READ_LIMIT",120],["LOGIN_LIMIT",6],["WRITE_LIMIT",20],["RSVP_LIMIT",8],["GLOBAL_WRITE_LIMIT",180],["MEDIA_LIMIT",6],["MEDIA_READ_LIMIT",90]];
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function stagingConfig(base,options){
 const {phase="locked",databaseId,databaseName="thiepcuoi-db",subdomain,siteKey,googleClientId,accessProtected=false,accessVerified=false,mediaBucket,mediaBudgetApproved=false,mediaPrivateVerified=false}=options;
 if(!["locked","access","active"].includes(phase))throw Error("Invalid phase.");
 if(!uuid.test(databaseId??"")||databaseId==="00000000-0000-0000-0000-000000000000")throw Error("Use the actual staging-only D1 database ID.");
 if(!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,62}$/.test(databaseName))throw Error("Use the exact staging-only D1 database name.");
 if(!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(subdomain??""))throw Error("Enter only the account workers.dev subdomain label (no protocol).");
 if(!base||base.main!=="index.js"||base.assets?.directory!=="../client"||!base.compatibility_date)throw Error("Run npm run build first; expected generated Worker artifact config.");
 if(phase!=="locked"&&!accessProtected)throw Error("First enable Worker-level Access for ALL traffic; confirm protection before opening the route.");
 if(phase==="active"){
  if(!accessVerified)throw Error("Verify unauthenticated denial and allowlisted entry before activating.");
  if(!/^[A-Za-z0-9_-]{10,128}$/.test(siteKey??"")||/^1x0+/.test(siteKey??"")||/^2x0+/.test(siteKey??"")||/^3x0+/.test(siteKey??""))throw Error("Set the real Turnstile site key (no testing key).");
  if(!/^[0-9]+-[a-z0-9_-]+\.apps\.googleusercontent\.com$/i.test(googleClientId??""))throw Error("Set Web OAuth client ID.");
 }
 // An operator may generate an active media config only after explicitly
 // confirming the dedicated private R2 bucket and approved billing/limits.
 // This script cannot independently verify those account settings.
 if(mediaBucket!==undefined||mediaBudgetApproved||mediaPrivateVerified){
  if(phase!=="active"||!mediaBudgetApproved||!mediaPrivateVerified)throw Error("Media requires active Access-verified staging, an approved R2 budget and a verified private staging bucket.");
  if(!/^thiepcuoi-staging-[a-z0-9](?:[a-z0-9-]{0,41}[a-z0-9])?$/.test(mediaBucket??"")||(mediaBucket??"").length>63)throw Error("Use a dedicated private bucket named thiepcuoi-staging-<suffix>.");
 }
 const host=name+"."+subdomain+".workers.dev";
 const active=phase==="active";
 return {
  name,main:base.main,compatibility_date:base.compatibility_date,compatibility_flags:base.compatibility_flags??[],rules:base.rules??[],
  no_bundle:true,assets:{directory:"../client"},workers_dev:phase!=="locked",preview_urls:false,
  // No R2 or paid integrations by default. An opt-in is staging only.
  d1_databases:[{binding:"DB",database_name:databaseName,database_id:databaseId,migrations_dir:"../../migrations"}],
  ...(mediaBucket?{r2_buckets:[{binding:"PHOTOS",bucket_name:mediaBucket}]}:{}),
  ratelimits:limits.map(([binding,limit],i)=>({name:binding,namespace_id:String(732201+i),simple:{limit,period:60}})),
  vars:{PILOT_ENABLED:active?"1":"0",LOCAL_PILOT:"0",MEDIA_ENABLED:mediaBucket?"1":"0",ALLOWED_HOST:host,TURNSTILE_SITEKEY:active?siteKey:"",GOOGLE_OAUTH_ENABLED:active?"1":"0",GOOGLE_CLIENT_ID:active?googleClientId:""},
  ...(active?{secrets:{required:["SESSION_SECRET","TURNSTILE_SECRET","GOOGLE_CLIENT_SECRET","GOOGLE_TEST_EMAILS"]}}:{}),
  // Query strings may contain Google authorization codes or personal invitation bearer tokens.
  observability:{enabled:false},upload_source_maps:false
 };
}
function parseArgs(args){
 const result={};const map={"--phase":"phase","--database-id":"databaseId","--database-name":"databaseName","--subdomain":"subdomain","--turnstile-sitekey":"siteKey","--google-client-id":"googleClientId","--media-bucket":"mediaBucket"};
 while(args.length){const flag=args.shift();if(flag==="--access-protected")result.accessProtected=true;else if(flag==="--access-verified")result.accessVerified=true;else if(flag==="--media-budget-approved")result.mediaBudgetApproved=true;else if(flag==="--media-private-verified")result.mediaPrivateVerified=true;else if(map[flag]&&args.length&&!args[0].startsWith("--"))result[map[flag]]=args.shift();else throw Error("Unknown or incomplete argument: "+flag);}
 return result;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 try{
  const basePath=path.join(root,"build/server/wrangler.json");
  if(!existsSync(basePath))throw Error("Run npm run build first.");
  const config=stagingConfig(JSON.parse(readFileSync(basePath,"utf8")),parseArgs(process.argv.slice(2)));
  const output=path.join(root,"build/server/wrangler.staging.json");
  writeFileSync(output,JSON.stringify(config,null,2)+"\n",{mode:0o600});
  console.log("Local config prepared: build/server/wrangler.staging.json");
  console.log("Worker: "+config.name+" | Route: "+(config.workers_dev?"enabled in generated config":"disabled")+" | Backend: "+config.vars.PILOT_ENABLED+" | R2: "+(config.vars.MEDIA_ENABLED==="1"?"opt-in staging only":"off"));
  console.log("OAuth callback (only after Access): https://"+config.vars.ALLOWED_HOST+"/auth/google/callback");
  console.log("Nothing deployed. Review the phase checklist before any remote action.");
 }catch(e){console.error(e.message);process.exitCode=1;}
}
