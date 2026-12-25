import { createRequestHandler, RouterContextProvider } from "react-router";
import { pilotContext } from "../app/server/context.server";
import { handleApi } from "../app/server/api.server";
import { checkLimit, clientIp, fail, HttpError, randomToken, secured, type PilotEnv, ready } from "../app/server/security.server";

const requestHandler=createRequestHandler(()=>import("virtual:react-router/server-build"),import.meta.env.MODE);
export default {
 async fetch(request,rawEnv){
  const env=rawEnv as PilotEnv;
  const url=new URL(request.url),nonce=randomToken(16),api=url.pathname.startsWith("/api/");
  const privatePage=true; // dynamic documents/API never cached; asset-first routing handles static assets
  const protect=(r:Response)=>secured(r,nonce,privatePage,import.meta.env.DEV);
  try{
   if(url.pathname.length+url.search.length>2048)return protect(fail(414,"Đường dẫn quá dài."));
   if(api)return protect(await handleApi(request,env));
   if(!["GET","HEAD"].includes(request.method))return protect(fail(405,"Phương thức không hỗ trợ."));
   if(env.READ_LIMIT)await checkLimit(env.READ_LIMIT,clientIp(request,env));
   if(!/^(?:\/|\/_root\.data|\/(?:demo|templates|editor|guide|pricing)(?:\.data)?|\/studio(?:\.data)?|\/(?:studio|i)\/[A-Za-z0-9_-]{22}(?:\.data)?|\/__manifest)$/.test(url.pathname))return protect(fail(404,"Không tìm thấy."));
   if(url.pathname.startsWith("/i/") && !ready(request,env))return protect(fail(503,"Thiệp chưa sẵn sàng."));
   const context=new RouterContextProvider();context.set(pilotContext,{env,nonce});
   return protect(await requestHandler(request,context));
  }catch(e){return protect(e instanceof HttpError?fail(e.status,e.message):fail(503,"Hệ thống tạm bận."))}
 }
} satisfies ExportedHandler<Env>;
