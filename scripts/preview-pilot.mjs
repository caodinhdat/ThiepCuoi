// Private localhost preview of the compiled Worker. Test data only, in-memory SQLite. Never expose this server publicly.
import http from "node:http";
import {Readable} from "node:stream";
import {createReadStream,statSync} from "node:fs";
import {resolve,sep,extname} from "node:path";
import {fileURLToPath} from "node:url";
import worker from "../build/server/index.js";
import {localBindings} from "./local-adapter.mjs";
const {env,code,adminCode,ensureTestOwner}=localBindings({code:process.env.PILOT_TEST_CODE||undefined,adminCode:process.env.PILOT_ADMIN_TEST_CODE||undefined,adminPreview:process.env.PREVIEW_ADMIN==="1",limit:!process.env.PILOT_TEST_CODE,extraTestCodes:process.env.PILOT_TEST_CODE?(process.env.PILOT_TEST_EXTRA_CODES??"").split(",").filter(Boolean):[]});
// Test-only locked demo. Simulates PILOT_ENABLED=0 without any remote resources.
if(process.env.PREVIEW_LOCKED_DEMO==="1"){env.PILOT_ENABLED="0";delete env.DB;delete env.PHOTOS;delete env.SESSION_SECRET;}
const root=fileURLToPath(new URL("../build/client/",import.meta.url));
const port=Number(process.env.PORT||5173);if(!Number.isInteger(port)||port<1024||port>65535)throw Error("Invalid port");
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".webp":"image/webp",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".ico":"image/x-icon",".woff2":"font/woff2",".ttf":"font/ttf",".mp3":"audio/mpeg",".txt":"text/plain; charset=utf-8"};
const server=http.createServer(async(req,res)=>{
 try{
  if(![`127.0.0.1:${port}`,`localhost:${port}`].includes(req.headers.host)){res.writeHead(403).end();return}
  const url=new URL(req.url,"http://"+req.headers.host);
  if(["GET","HEAD"].includes(req.method)&&(/^\/(?:assets|art|fonts|music)\//.test(url.pathname)||url.pathname==="/favicon.svg"||/^\/review-v36\.(?:html|js|css)$/.test(url.pathname)||/^\/review-v(?:3[789]|4[012])\.html$/.test(url.pathname))){
   const name=resolve(root,"."+decodeURIComponent(url.pathname)),type=mime[extname(name)];
   if(name.startsWith(root.endsWith(sep)?root:root+sep)&&type){try{const info=statSync(name);if(info.isFile()){res.writeHead(200,{"Content-Type":type,"Content-Length":info.size,"X-Content-Type-Options":"nosniff"});if(req.method==="HEAD")res.end();else createReadStream(name).pipe(res);return}}catch{}}
  }
  const headers=new Headers();for(const [k,v] of Object.entries(req.headers))if(v!==undefined)headers.set(k,Array.isArray(v)?v.join(", "):v);
  const request=new Request(url,{method:req.method,headers,...(["GET","HEAD"].includes(req.method)?{}:{body:Readable.toWeb(req),duplex:"half"})});
  if(process.env.PILOT_TEST_CODE&&process.env.PILOT_TEST_EXTRA_CODES&&req.method==="POST"&&url.pathname==="/api/auth/login"){try{ensureTestOwner((await request.clone().json()).code)}catch{/* malformed data handled by the actual Worker */}}
  const response=await worker.fetch(request,env);
  res.writeHead(response.status,Object.fromEntries(response.headers));
  if(response.body&&req.method!=="HEAD")Readable.fromWeb(response.body).pipe(res);else res.end();
 }catch{if(!res.headersSent)res.writeHead(503,{"Content-Type":"text/plain"});res.end("Preview temporarily unavailable")}
});
server.listen(port,"127.0.0.1",()=>{console.log("LOCAL PREVIEW ONLY (fictional data; resets on stop): http://127.0.0.1:"+port+"/studio");if(!process.env.PILOT_TEST_CODE)console.log("Local access code: "+code);else console.log("Using explicit local test code");if(adminCode&&!process.env.PILOT_ADMIN_TEST_CODE)console.log("Local admin access code: "+adminCode)});
