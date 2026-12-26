import {demoCoupleNotes} from "../lib/couple-notes";
import { Link,useLoaderData } from "react-router";
import type {Route} from "./+types/demo";
import {pilotContext} from "../server/context.server";
import {requestPolicies} from "../server/template-policy.server";
import {requestViewer} from "../server/access.server";
import {canSelectTemplate,visiblePolicies} from "../lib/template-policy";
import {useViewer} from "../components/ViewerContext";
import { demoWedding, isTemplate } from "../lib/wedding";
import { RsvpForm } from "../components/RsvpForm";
import { Invitation } from "../components/Invitation";
import {LiteInvitation,LiteViewLink} from "../components/LiteInvitation";
import {demoViewPath,wantsLite} from "../lib/guest-lite";
export async function loader({request,context}:Route.LoaderArgs) {
  const t = new URL(request.url).searchParams.get("template");
  const {env}=context.get(pilotContext),policies=await requestPolicies(request,env);
  const template=isTemplate(t)?t:visiblePolicies(policies).find(p=>p.id==="do-son")?.id??visiblePolicies(policies)[0]!.id;
  const policy=policies.find(p=>p.id===template)!;
  if(!policy.visible&&(await requestViewer(request,env)).kind!=="admin")throw new Response("Không tìm thấy mẫu",{status:404});
  return { template,policy,lite:wantsLite(new URL(request.url).searchParams) };
}
export function meta() { return [
  {title: "Minh Quân & Thanh Mai | Thiệp cưới minh hoạ"},
  {name:"description",content:"Trân trọng kính mời bạn đến chung vui trong ngày trọng đại. Đây là thiệp mẫu, dữ liệu hư cấu."},
  {property:"og:title",content:"Minh Quân & Thanh Mai · 14.03.2027"},
  {property:"og:description",content:"Trân trọng kính mời bạn chung vui · Thiệp mẫu"},
  {name:"robots",content:"noindex"}
]; }
export default function Demo() { const {template,policy,lite}=useLoaderData<typeof loader>();const viewer=useViewer(); if(lite)return <LiteInvitation wedding={demoWedding} fullHref={demoViewPath(template)} demo rsvpForm={<RsvpForm slug="demo" demo/>}/>; return <main className="public-invitation"><div className="sample-actions"><Link className="outline-button" to="/templates">Kho mẫu</Link>{canSelectTemplate(policy,viewer)?<Link className="primary-button" to={"/studio?template="+template}>Dùng mẫu này</Link>:policy.visible?<Link className="primary-button" to={viewer.kind==="free"?"/studio/billing":"/pricing"}>Xem gói nâng cao</Link>:<span className="status">Mẫu đã ẩn · xem trước admin</span>}</div><LiteViewLink href={demoViewPath(template,true)}/><Invitation wedding={{...demoWedding,details:{...demoWedding.details!,coupleNotes:demoCoupleNotes}}} template={template} guestForm={<RsvpForm slug="demo" demo/>}/></main>; }
