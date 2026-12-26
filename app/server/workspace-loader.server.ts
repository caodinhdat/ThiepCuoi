import {redirect,type LoaderFunctionArgs,type RouterContextProvider} from "react-router";
import {pilotContext} from "./context.server";
import {ready,sessionOwner} from "./security.server";
import {activeOwner,listInvitations} from "./repository.server";
import {parsePlanChoice} from "../lib/plans";
import {productSettings} from "./access.server";
import {readPlan} from "./plans.server";
import {profile,mediaUsage} from "./media.server";
export async function workspaceLoader({request,context}:LoaderFunctionArgs,kind:"account"|"billing"|"albums"){
 const {env}=(context as RouterContextProvider).get(pilotContext);if(!ready(request,env))return redirect("/studio");
 const owner=await sessionOwner(request,env);if(!owner||!await activeOwner(env.DB!,owner))return redirect("/studio");
 const params=new URL(request.url).searchParams;
 const records=kind==="account"?[]:await listInvitations(env.DB!,owner);
 const suggested=kind==="billing"?parsePlanChoice({plan:params.get("plan"),quantity:Number(params.get("quantity"))})??undefined:undefined;
 return {kind,suggested,settings:kind==="billing"?await productSettings(env.DB!):undefined,profile:await profile(env.DB!,owner),records:kind==="albums"?records.filter(r=>!r.archivedAt):records,usage:kind==="billing"?await mediaUsage(env.DB!,owner):undefined,plan:kind==="billing"?await readPlan(env.DB!,owner):undefined};
}
