import {ownerMemory} from "../server/memory.server";
import {MemoryManager} from "../components/MemoryManager";
import {redirect,useLoaderData} from "react-router";
import type {Route} from "./+types/project-panel";
import {pilotContext} from "../server/context.server";
import {ready,sessionOwner} from "../server/security.server";
import {activeOwner,ownerInvite} from "../server/repository.server";
import {mediaReady,listMedia} from "../server/media.server";
import {validSlug} from "../lib/lifecycle";
import {ProjectAlbum} from "../components/ProjectAlbum";
import {WorkspaceFrame} from "../components/WorkspaceNav";
import {GuestPlanner} from "../components/GuestPlanner";
import {ResponseManager} from "../components/ResponseManager";
import {MealPlanner} from "../components/MealPlanner";
import {WeddingStage} from "../components/WeddingStage";
import {ShareManager} from "../components/ShareManager";
export async function loader({request,params,context}:Route.LoaderArgs){
 const {section,slug}=params;if(!validSlug(slug)||!["album","guests","share","stage"].includes(section))throw new Response("Không tìm thấy",{status:404});
 const {env}=context.get(pilotContext);if(!ready(request,env))return redirect("/studio");
 const owner=await sessionOwner(request,env);if(!owner||!await activeOwner(env.DB!,owner))return redirect("/studio");
 const record=await ownerInvite(env.DB!,owner,slug);if(!record)throw new Response("Không tìm thấy",{status:404});
 if(record.archivedAt)return redirect("/studio/data");
 const available=mediaReady(request,env);
 return {record,section,available,memory:section==="album"?await ownerMemory(env.DB!,owner,slug,available):null,assets:section==="album"&&available?await listMedia(env.DB!,owner,slug):[]};
}
export function meta(){return [{title:"Quản lý thiệp | Hỷ Studio"},{name:"robots",content:"noindex,nofollow"}]}
export default function Project(){const {record,section,available,assets,memory}=useLoaderData<typeof loader>();const w=record.draft.wedding;return <WorkspaceFrame slug={record.slug} title={section==="album"?"Album ảnh cưới":section==="guests"?"Quản lý khách mời":section==="stage"?"Trình chiếu LED":"Xuất bản & chia sẻ thiệp"} subtitle={w.groom+" & "+w.bride}>{section==="album"?<>{memory?.eligible&&<MemoryManager key={record.slug+"-memory"} record={record} initial={memory}/>}<ProjectAlbum key={record.slug} record={record} available={available} initialAssets={assets}/>{memory&&!memory.eligible&&<MemoryManager key={record.slug+"-memory"} record={record} initial={memory}/>}</>:section==="guests"?<div className="management-grid"><section className="management-panel"><GuestPlanner slug={record.slug} published={record.published} publishedWedding={record.publishedDraft?.wedding}/></section><ResponseManager slug={record.slug} total={record.responseCount}/><MealPlanner key={record.slug} slug={record.slug}/></div>:section==="stage"?<WeddingStage key={record.slug} wedding={(record.publishedDraft??record.draft).wedding} slug={record.slug} isDemo={false} published={record.published}/>:<ShareManager key={record.slug} record={record}/>}</WorkspaceFrame>}
