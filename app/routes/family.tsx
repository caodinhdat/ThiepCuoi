import {useState} from "react";
import {Link,redirect,useLoaderData} from "react-router";
import type {Route} from "./+types/family";
import {pilotContext} from "../server/context.server";
import {ready,sessionOwner} from "../server/security.server";
import {activeOwner,ownerInvite,listInvitations} from "../server/repository.server";
import {familyPair,ownerReviews} from "../server/family.server";
import {validSlug} from "../lib/lifecycle";
import {formatDate,visibleCeremonies,weddingForGuest} from "../lib/wedding";
import {familyName,otherSide,reviewSections,type FamilyPair,type FamilySide,type ReviewSummary} from "../lib/family";
import {post} from "../lib/client-api";
import {WorkspaceFrame} from "../components/WorkspaceNav";
const summary=(r:Awaited<ReturnType<typeof listInvitations>>[number])=>({slug:r.slug,title:r.draft.wedding.groom+" & "+r.draft.wedding.bride,date:weddingForGuest(r.draft.wedding).date,side:r.draft.wedding.details?.invitedSide??"both",ceremonies:visibleCeremonies(r.draft.wedding),published:r.published,archived:!!r.archivedAt,responseCount:r.responseCount});
export async function loader({request,params,context}:Route.LoaderArgs){
 const {env}=context.get(pilotContext);if(!ready(request,env))return redirect("/studio");
 const owner=await sessionOwner(request,env);if(!owner||!await activeOwner(env.DB!,owner))return redirect("/studio");
 if(!validSlug(params.slug))throw new Response("Không tìm thấy",{status:404});
 const current=await ownerInvite(env.DB!,owner,params.slug);if(!current)throw new Response("Không tìm thấy",{status:404});if(current.archivedAt)return redirect("/studio/data");
 const [records,pair,reviews]=await Promise.all([listInvitations(env.DB!,owner),familyPair(env.DB!,owner,params.slug),ownerReviews(env.DB!,owner,params.slug)]);
 const candidate=new URL(request.url).searchParams.get("candidate");
 return {current:summary(current),revision:current.revision,records:records.map(summary),pair,reviews,now:Date.now(),candidate:records.some(r=>r.slug===candidate&&r.slug!==current.slug)?candidate!:""};
}
export function meta(){return [{title:"Hai gia đình | Hỷ Studio"},{name:"robots",content:"noindex,nofollow"}]}
const prettyTime=(t:number)=>new Date(t).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh",dateStyle:"short",timeStyle:"short"});
export default function Family({isDemo=false}:{isDemo?:boolean}={}){
 const data=useLoaderData<typeof loader>();return <FamilyPanel key={data.current.slug} data={data} isDemo={isDemo}/>;
}
function FamilyPanel({data,isDemo}:{data:ReturnType<typeof useLoaderData<typeof loader>>;isDemo:boolean}){
 const {current,revision,records,pair}=data;
 const [now,setNow]=useState(data.now);
 const [side,setSide]=useState<FamilySide>(current.side==="bride"?"bride":"groom"),[second,setSecond]=useState(data.candidate),[reviews,setReviews]=useState(data.reviews),[links,setLinks]=useState<Partial<Record<FamilySide,string>>>({});
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const base="/api/studio/"+current.slug+"/";
 function go(path:string){if(isDemo){window.location.hash=path;window.location.reload()}else window.location.assign(path)}
 async function action(kind:string,body:object){if(busy)return;setBusy(true);setError("");setNotice("");try{
   const result=await post<{slug?:string;token?:string;expiresAt?:number;reviews?:ReviewSummary[]}>(base+kind,body);
   if(kind==="family-copy"&&result.slug){go("/studio/"+current.slug+"/family?candidate="+result.slug);return;}
   if(kind==="family-link"||kind==="family-unlink"){go("/studio/"+current.slug+"/family");return;}
   if((kind==="review-issue"||kind==="review-revoke")&&"side" in body){const key=body.side as FamilySide;setLinks(old=>({...old,[key]:result.token?isDemo?new URL("#/family-review/"+result.token,location.href).href:new URL("/review#"+result.token,location.origin).href:undefined}));}
   const next=kind==="family-get"?result:await post<{reviews:ReviewSummary[];pair:FamilyPair|null}>(base+"family-get",{});setReviews(next.reviews??[]);setNow(Date.now());setNotice(kind==="review-issue"?"Link duyệt đã tạo. Chỉ gửi cho người cần duyệt.":kind==="review-revoke"?"Đã thu hồi link duyệt.":"Đã cập nhật phản hồi.");
 }catch(e){setError(e instanceof Error?e.message:"Không thể cập nhật.")}finally{setBusy(false)}}
 function link(){if(!second)return;void action("family-link",{groomSlug:side==="groom"?current.slug:second,brideSlug:side==="bride"?current.slug:second})}
 return <WorkspaceFrame title="Hai gia đình, một ngày vui" subtitle={current.title} slug={current.slug}>
  <div className="family-workspace"><section className="management-panel family-panel"><p className="label">01 · HỒ SƠ HAI NHÀ</p><h2>Thiệp nhà trai & nhà gái</h2><p>Mỗi thiệp có đường dẫn, nội dung, danh sách khách và RSVP riêng. Ghép thiệp để tiện chuyển qua lại, không tự sửa nội dung hoặc xuất bản.</p>
  {pair?<><div className="family-cards">{(["groom","bride"] as const).map(k=>{const slug=k==="groom"?pair.groomSlug:pair.brideSlug,r=records.find(v=>v.slug===slug);return r&&<article key={k} className="family-card"><span className="label">{familyName(k)}</span><h3>{r.title}</h3><p>{formatDate(r.date)} · {r.archived?"Đã lưu trữ":r.published?"Đã xuất bản":"Bản nháp"}</p><p>{r.responseCount} phản hồi</p><div className="family-note">{r.ceremonies.filter(c=>c.side===familyName(k)).map(c=><p key={c.side}><b>{formatDate(c.date)} · {c.time}</b><br/>{c.venue}<br/>{c.address}</p>)}</div>{r.side!==k&&<p className="editor-example-warning">Hiện thiệp chưa giới hạn khách {familyName(k).toLowerCase()}; chọn trong Lịch cưới.</p>}<div className="action-row"><Link className="outline-button" to={"/studio/"+slug}>Chỉnh thiệp</Link><Link className="outline-button" to={"/studio/"+slug+"/guests"}>Khách mời</Link>{r.published&&!r.archived&&<a className="outline-button" href={(isDemo?"#":"")+"/i/"+slug} target="_blank" rel="noopener noreferrer">Xem bản đã xuất bản</a>}{slug!==current.slug&&<Link className="outline-button" to={"/studio/"+slug+"/family"}>Duyệt thiệp này</Link>}</div></article>})}</div><button className="outline-button" disabled={busy} onClick={()=>{if(confirm("Bỏ liên kết hai thiệp? Nội dung, khách và link công khai vẫn giữ nguyên."))void action("family-unlink",pair)}}>Bỏ ghép hai thiệp</button></>:<>
  <div className="family-card"><strong>Thiệp đang xem</strong><p>{current.title} · {formatDate(current.date)}</p><label>Thiệp này dành cho<select value={side} onChange={e=>setSide(e.target.value as FamilySide)}><option value="groom">Nhà trai</option><option value="bride">Nhà gái</option></select></label>{current.side!==side&&<p className="help">Ghép không đổi đối tượng khách. Sau khi ghép, hãy chỉnh Lịch cưới và lưu bản nháp.</p>}</div>
  <label>Chọn thiệp {familyName(otherSide(side)).toLowerCase()}<select value={second} onChange={e=>setSecond(e.target.value)}><option value="">— Chọn thiệp —</option>{records.filter(r=>r.slug!==current.slug&&!r.archived).map(r=><option value={r.slug} key={r.slug}>{r.title} · {formatDate(r.date)} · {r.side==="both"?"Cả hai nhà":familyName(r.side)}</option>)}</select></label>
  <button className="primary-button" disabled={busy||!second} onClick={link}>Ghép hai thiệp</button><details className="family-copy"><summary>Chưa có thiệp thứ hai?</summary><p>Tạo bản nháp {familyName(otherSide(side)).toLowerCase()} từ tên, gia đình, lịch lễ và mẫu của thiệp hiện tại. Không sao chép ảnh tải lên, tài khoản mừng cưới, khách, phản hồi hay trạng thái xuất bản. Sau đó chọn và ghép.</p><button className="outline-button" disabled={busy||records.length>=20} onClick={()=>action("family-copy",{side:otherSide(side),revision})}>Tạo bản nháp thứ hai</button></details></>}
  <Link className="outline-button" to={"/studio/"+current.slug}>Kiểm tra lịch & bên nhận thiệp</Link></section>
  <section className="management-panel family-panel"><p className="label">02 · DUYỆT NỘI DUNG</p><h2>Mời bố mẹ kiểm tra thiệp</h2>{isDemo&&<p className="family-note">Đây là duyệt thử trong cùng trình duyệt, không gửi cho người thật.</p>}<p>Link riêng có hiệu lực 48 giờ, chỉ đọc tên, thông tin gia đình, lời mời và lịch lễ của bản nháp đã lưu (phiên bản {revision}); không gồm ảnh, khách mời, QR ngân hàng. Người nhận không cần đăng nhập, gửi phản hồi một lần. Không thể sửa hoặc xuất bản thiệp.</p>
  <p className="family-note">Lưu/chỉnh hoặc xuất bản thiệp làm link duyệt cũ hết hiệu lực. Hãy tạo lại sau khi sửa nội dung; gửi link chỉ cho người tin cậy. Ai có link đều có thể duyệt trong thời hạn.</p>
  {(["groom","bride"] as const).map(k=>{const r=reviews.find(v=>v.side===k),active=r&&!r.revoked&&r.revision===revision&&r.expiresAt>now;return <article key={k} className="family-card"><h3>{familyName(k)}</h3><p><span className={r?.decision==="approve"&&active?"status published":"status"}>{!r?"Chưa tạo link":!active?"Link không còn hiệu lực":r.decision==="approve"?"Đã đồng ý":r.decision==="changes"?"Có góp ý":"Đang chờ duyệt"}</span></p>
   {r&&<><p className="help">Bản {r.revision} · hạn {prettyTime(r.expiresAt)}</p>{r.decision&&<div className="family-feedback"><strong>{r.decision==="approve"?"Đồng ý nội dung":"Đề nghị chỉnh sửa"}{r.revision!==revision?" (bản cũ)":""}</strong>{reviewSections.filter(({key})=>r.notes[key]).map(({key,label})=><p key={key}><b>{label}:</b> {r.notes[key]}</p>)}</div>}</>}
   {links[k]&&active&&<label>Link riêng (chỉ hiện lúc tạo)<input value={links[k]} readOnly onFocus={e=>e.target.select()}/></label>}
   <div className="action-row"><button className="primary-button" disabled={busy} onClick={()=>{if(!r||confirm("Tạo link mới sẽ thu hồi link cũ và thay phản hồi đang lưu. Tiếp tục?"))void action("review-issue",{side:k,revision})}}>{r?"Tạo link mới":"Tạo link duyệt"}</button>{active&&<button className="outline-button" disabled={busy} onClick={()=>action("review-revoke",{side:k})}>Thu hồi</button>}{links[k]&&active&&<button className="outline-button" disabled={busy} onClick={async()=>{try{await navigator.clipboard.writeText(links[k]!);setNotice("Đã sao chép link duyệt.")}catch{setNotice("Chọn link bên trên để sao chép.")}}}>Sao chép link</button>}{links[k]&&active&&<a className="outline-button" href={links[k]} target="_blank" rel="noopener noreferrer">Mở bản duyệt</a>}</div>
  </article>})}
  <button className="outline-button" disabled={busy} onClick={()=>action("family-get",{})}>Tải lại phản hồi</button><p className="help">Chủ thiệp luôn quyết định chỉnh sửa và xuất bản; Hỷ Studio không tự gửi tin nhắn.</p></section></div>
  {notice&&<p role="status" className="form-notice">{notice}</p>}{error&&<p role="alert" className="form-error">{error}</p>}
 </WorkspaceFrame>
}
