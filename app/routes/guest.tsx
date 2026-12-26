import {publicStudioBrand} from "../server/studio-portfolio.server";
import {publicMemory} from "../server/memory.server";
import {mediaReady} from "../server/media.server";
import {MemoryGuest} from "../components/MemoryGuest";
import {defaultDetails} from "../lib/wedding";
import type {InvitationDraft} from "../lib/lifecycle";
type GuestDraft=InvitationDraft & {scheduleChangedAt?:number|null};
const memoryDraft=(draft:GuestDraft,mediaAvailable:boolean):GuestDraft=>({...draft,scheduleChangedAt:null,rsvpEnabled:false,wedding:{bride:draft.wedding.bride,groom:draft.wedding.groom,date:draft.wedding.date,greeting:"Cảm ơn bạn đã là một phần trong ngày vui của chúng mình.",story:"",ceremonies:draft.wedding.ceremonies.map(c=>({side:c.side,date:c.date,time:"",venue:"",address:""})),details:{...defaultDetails(),invitedSide:draft.wedding.details?.invitedSide??"both",showMaps:false,showAlbum:mediaAvailable&&draft.wedding.details?.showAlbum===true,album:[],photos:mediaAvailable&&draft.wedding.details?.showAlbum?draft.wedding.details.photos:[],coverPhoto:mediaAvailable?draft.wedding.details?.coverPhoto??null:null}}});
import { useLoaderData } from "react-router";
import type {Route} from "./+types/guest";
import {pilotContext} from "../server/context.server";
import {ready,localPilot} from "../server/security.server";
import {publicInvite,personalInvite,publicWishes} from "../server/repository.server";
import {validSlug} from "../lib/lifecycle";
import {Invitation} from "../components/Invitation";
import {Wishbook} from "../components/Wishbook";
import {ScheduleChangeNotice} from "../components/ScheduleChangeNotice";
import {RsvpForm} from "../components/RsvpForm";
import {publicShareCard} from "../lib/share-card";
import {guestViewPath,liteDraft,wantsLite} from "../lib/guest-lite";
import {LiteInvitation,LiteViewLink} from "../components/LiteInvitation";
export async function loader({request,params,context}:Route.LoaderArgs){
 const {env}=context.get(pilotContext);
 if(!ready(request,env))throw new Response("Chưa sẵn sàng",{status:503});
 if(!validSlug(params.slug))throw new Response("Không tìm thấy",{status:404});
 const paramsView=new URL(request.url).searchParams,lite=wantsLite(paramsView),tokens=paramsView.getAll("guest");
 if(tokens.length){if(tokens.length!==1||!validSlug(tokens[0]))throw new Response("Không tìm thấy",{status:404});
  const personal=await personalInvite(env.DB!,params.slug,tokens[0]);if(!personal)throw new Response("Không tìm thấy",{status:404});
  const available=mediaReady(request,env),memory=await publicMemory(env.DB!,params.slug,available),studioBrand=await publicStudioBrand(env.DB!,params.slug);
  if(memory)return {slug:params.slug,shareOrigin:new URL(request.url).origin,studioBrand,draft:memoryDraft(personal.draft,memory.mediaAvailable),memory,lite:false,wishes:await publicWishes(env.DB!,params.slug),guestId:undefined,guestName:undefined,responded:false,sitekey:env.TURNSTILE_SITEKEY,local:localPilot(request,env)};
  return {slug:params.slug,shareOrigin:new URL(request.url).origin,studioBrand,...personal,draft:lite?liteDraft(personal.draft):personal.draft,memory:null,lite,wishes:lite?[]:await publicWishes(env.DB!,params.slug),guestId:tokens[0],sitekey:env.TURNSTILE_SITEKEY,local:localPilot(request,env)};
 }
 const draft=await publicInvite(env.DB!,params.slug);if(!draft)throw new Response("Không tìm thấy",{status:404});
 const available=mediaReady(request,env),memory=await publicMemory(env.DB!,params.slug,available),studioBrand=await publicStudioBrand(env.DB!,params.slug);
 return {slug:params.slug,shareOrigin:new URL(request.url).origin,studioBrand,draft:memory?memoryDraft(draft,memory.mediaAvailable):lite?liteDraft(draft):draft,memory,lite:!memory&&lite,wishes:!memory&&lite?[]:await publicWishes(env.DB!,params.slug),guestId:undefined,guestName:undefined,responded:false,sitekey:env.TURNSTILE_SITEKEY,local:localPilot(request,env)};
}
export function meta({loaderData:data}:Route.MetaArgs){
 if(!data)return [{title:"Thiệp không khả dụng"},{name:"robots",content:"noindex"}];
 const card=publicShareCard(data.draft.wedding,data.draft.template,data.shareOrigin,data.slug);
 return [{title:card.title},{property:"og:title",content:card.title},{property:"og:description",content:card.description},{property:"og:image",content:card.image},{property:"og:image:width",content:"1200"},{property:"og:image:height",content:"630"},{property:"og:image:type",content:"image/jpeg"},{property:"og:type",content:"website"},{property:"og:url",content:card.url},{name:"robots",content:"noindex,nofollow"}]
}
export default function Guest(){
 const {slug,draft,sitekey,local,guestId,guestName,responded,wishes,lite,memory,studioBrand}=useLoaderData<typeof loader>();
 if(memory)return <main className="public-invitation"><MemoryGuest studioBrand={studioBrand} slug={slug} wedding={draft.wedding} template={draft.template} memory={memory} wishes={wishes} local={local} sitekey={sitekey}/></main>;
 const rsvp=draft.rsvpEnabled?<RsvpForm key={guestId??slug} slug={slug} sitekey={sitekey} local={local} guestId={guestId} guestName={guestName} responded={responded}/>:undefined;
 if(lite)return <LiteInvitation studioBrand={studioBrand} wedding={draft.wedding} guestName={guestName} fullHref={guestViewPath(slug,guestId)} responded={responded} rsvpForm={rsvp} changedAt={draft.scheduleChangedAt}/>;
 return <main className="public-invitation"><ScheduleChangeNotice changedAt={draft.scheduleChangedAt}/><LiteViewLink href={guestViewPath(slug,guestId,true)}/><Invitation studioBrand={studioBrand} wedding={draft.wedding} template={draft.template} slug={slug} guestName={guestName} demoMode={local} published wishbook={<Wishbook wishes={wishes}/>} guestForm={rsvp}/></main>
}
