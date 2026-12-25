import type { EntryContext, RouterContextProvider } from "react-router";
import { ServerRouter } from "react-router";
import { renderToReadableStream } from "react-dom/server";
import { isbot } from "isbot";
import { pilotContext } from "./server/context.server";
export const streamTimeout=5_000;
export default async function handleRequest(request:Request,status:number,headers:Headers,routerContext:EntryContext,loadContext:RouterContextProvider){
 if(request.method==="HEAD")return new Response(null,{status,headers});
 const nonce=loadContext.get(pilotContext).nonce;
 const body=await renderToReadableStream(<ServerRouter context={routerContext} url={request.url} nonce={nonce}/>,{nonce,signal:AbortSignal.timeout(streamTimeout+1000),onError(){status=500}});
 if(isbot(request.headers.get("user-agent")||"")||routerContext.isSpaMode)await body.allReady;
 headers.set("Content-Type","text/html");
 return new Response(body,{status,headers});
}
