import {isInvitationDocumentPath} from "../app/lib/invitation-link";
import {handleMemoryApi,handleMemoryPhoto} from "../app/server/memory.server";
import { createRequestHandler, RouterContextProvider } from "react-router";
import { pilotContext } from "../app/server/context.server";
import {handleGoogleOAuth} from "../app/server/oauth.server";
import {handleOwnerDataApi} from "../app/server/owner-data.server";
import { handleApi } from "../app/server/api.server";
import { checkLimit, clientIp, fail, HttpError, randomToken, secured, type PilotEnv, ready } from "../app/server/security.server";

import {handleUpload,handlePhoto} from "../app/server/media.server";
const requestHandler=createRequestHandler(()=>import("virtual:react-router/server-build"),import.meta.env.MODE);
export default {
 async fetch(request,rawEnv){
  const env=rawEnv as PilotEnv;
  const url=new URL(request.url),nonce=randomToken(16),api=url.pathname.startsWith("/api/");
  const privatePage=true; // dynamic documents/API never cached; asset-first routing handles static assets
  const protect=(r:Response)=>secured(r,nonce,privatePage,import.meta.env.DEV);
  try{
   if(url.pathname.length+url.search.length>2048)return protect(fail(414,"Đường dẫn quá dài."));
   if(url.pathname==="/auth/google/start"||url.pathname==="/auth/google/callback")return protect(await handleGoogleOAuth(request,env));
   const upload=/^\/api\/studio\/([A-Za-z0-9_-]{22})\/media-upload$/.exec(url.pathname);
   if(upload)return protect(await handleUpload(request,env,upload[1]));
   const photo=/^\/m\/([A-Za-z0-9_-]{22})\/([A-Za-z0-9_-]{22})$/.exec(url.pathname);
   if(photo)return protect(await handlePhoto(request,env,photo[1],photo[2]));
   const memoryApi=/^\/api\/memory\/([A-Za-z0-9_-]{22})\/(settings|upload|moderate|remove)$/.exec(url.pathname);
   if(memoryApi)return protect(await handleMemoryApi(request,env,memoryApi[1],memoryApi[2]));
   const memoryPhoto=/^\/memory-photo\/([A-Za-z0-9_-]{22})\/([A-Za-z0-9_-]{22})$/.exec(url.pathname);
   if(memoryPhoto)return protect(await handleMemoryPhoto(request,env,memoryPhoto[1],memoryPhoto[2]));
   if(url.pathname.startsWith("/api/data/"))return protect(await handleOwnerDataApi(request,env));
   if(api)return protect(await handleApi(request,env));
   if(!["GET","HEAD"].includes(request.method))return protect(fail(405,"Phương thức không hỗ trợ."));
   if(env.READ_LIMIT)await checkLimit(env.READ_LIMIT,clientIp(request,env));
   if(!/^(?:\/|\/_root\.data|\/(?:demo|templates|editor|guide|pricing|review|trinh-chieu)(?:\.data)?|\/admin\/(?:config|operations|orders)(?:\.data)?|\/studio(?:\.data)?|\/studio\/(?:account|billing|albums|portfolio|orders|data|collaboration)(?:\.data)?|\/studio\/[A-Za-z0-9_-]{22}\/(?:album|guests|share|family|collaborators|stage)(?:\.data)?|\/studio\/[A-Za-z0-9_-]{22}(?:\.data)?|\/__manifest)$/.test(url.pathname)&&!isInvitationDocumentPath(url.pathname))return protect(fail(404,"Không tìm thấy."));
   if(url.pathname.startsWith("/i/") && !ready(request,env))return protect(fail(503,"Thiệp chưa sẵn sàng."));
   const context=new RouterContextProvider();context.set(pilotContext,{env,nonce});
   return protect(await requestHandler(request,context));
  }catch(e){return protect(e instanceof HttpError?fail(e.status,e.message):fail(503,"Hệ thống tạm bận."))}
 }
} satisfies ExportedHandler<Env>;
