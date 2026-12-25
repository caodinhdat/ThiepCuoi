import { useLoaderData } from "react-router";
import type {Route} from "./+types/guest";
import {pilotContext} from "../server/context.server";
import {ready,localPilot} from "../server/security.server";
import {publicInvite} from "../server/repository.server";
import {validSlug} from "../lib/lifecycle";
import {Invitation} from "../components/Invitation";
import {RsvpForm} from "../components/RsvpForm";
import {formatDate} from "../lib/wedding";
export async function loader({request,params,context}:Route.LoaderArgs){
 const {env}=context.get(pilotContext);
 if(!ready(request,env))throw new Response("Chưa sẵn sàng",{status:503});
 if(!validSlug(params.slug))throw new Response("Không tìm thấy",{status:404});
 const draft=await publicInvite(env.DB!,params.slug);if(!draft)throw new Response("Không tìm thấy",{status:404});
 return {slug:params.slug,draft,sitekey:env.TURNSTILE_SITEKEY,local:localPilot(request,env)};
}
export function meta({loaderData:data}:Route.MetaArgs){
 if(!data)return [{title:"Thiệp không khả dụng"},{name:"robots",content:"noindex"}];
 const w=data.draft.wedding,t=`${w.groom} & ${w.bride} | ${formatDate(w.date)}`;
 return [{title:t},{property:"og:title",content:t},{property:"og:description",content:w.greeting},{name:"robots",content:"noindex,nofollow"}]
}
export default function Guest(){
 const {slug,draft,sitekey,local}=useLoaderData<typeof loader>();
 return <main className="public-invitation"><Invitation wedding={draft.wedding} template={draft.template} slug={slug} published guestForm={draft.rsvpEnabled?<RsvpForm slug={slug} sitekey={sitekey} local={local}/>:undefined}/></main>
}
