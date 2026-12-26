import {mediaReady,listMedia} from "../server/media.server";
import { useState } from "react";
import { redirect,useLoaderData,Link } from "react-router";
import type {Route} from "./+types/studio-edit";
import {WeddingEditor} from "./home";
import {pilotContext} from "../server/context.server";
import {ready,sessionOwner} from "../server/security.server";
import {activeOwner,ownerInvite} from "../server/repository.server";
import {parseDraft,validSlug,type InvitationDraft} from "../lib/lifecycle";
import {templatePolicies} from "../server/template-policy.server";
import {post} from "../lib/client-api";
import {PreflightPanel,ShareCardPreview} from "../components/PreflightPanel";
export async function loader({request,params,context}:Route.LoaderArgs){
 const {env}=context.get(pilotContext);
 if(!ready(request,env))return redirect("/studio");
 const owner=await sessionOwner(request,env);if(!owner||!await activeOwner(env.DB!,owner))return redirect("/studio");
 if(!validSlug(params.slug))throw new Response("Không tìm thấy",{status:404});
 const record=await ownerInvite(env.DB!,owner,params.slug);if(!record)throw new Response("Không tìm thấy",{status:404});
 if(record.archivedAt)return redirect("/studio/data");
 return {record,policies:await templatePolicies(env.DB!),storyAssets:mediaReady(request,env)?(await listMedia(env.DB!,owner,params.slug)).filter(a=>a.id!==record.draft.wedding.details?.gift.qrPhoto&&a.id!==record.publishedDraft?.wedding.details?.gift.qrPhoto):[]};
}
export function meta(){return [{title:"Chỉnh sửa thiệp | Hỷ Studio"},{name:"robots",content:"noindex,nofollow"}]}
export default function StudioEdit(){
 const {record,policies,storyAssets}=useLoaderData<typeof loader>();
 const [saved,setSaved]=useState(record.draft),[rev,setRev]=useState(record.revision),[published,setPublished]=useState(record.published);
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const pathname="/i/"+record.slug;
 async function change(kind:"save"|"publish"|"unpublish",draft:InvitationDraft){
  if(busy)return;setBusy(true);setError("");setNotice("");
  try{
   const result=await post<{revision:number;published:boolean}>("/api/studio/"+record.slug+"/"+kind,{revision:rev,...(kind==="save"?{draft}:{})});
   setRev(result.revision);setPublished(result.published);
   if(kind==="save")setSaved(draft);
   setNotice(kind==="save"?"Đã lưu bản nháp.":kind==="publish"?"Đã xuất bản nội dung đã lưu.":"Đã dừng hiển thị thiệp.");
  }catch(e){setError(e instanceof Error?e.message:"Không thể kết nối.")}
  finally{setBusy(false)}
 }
 return <WeddingEditor policies={policies} storyAssets={storyAssets} projectSlug={record.slug} initial={record.draft} savedDraft={saved} publicPath={published?pathname:undefined} renderControls={draft=>{
  const canonical=parseDraft(draft);const dirty=!canonical||JSON.stringify(canonical)!==JSON.stringify(parseDraft(saved));
  return <div className="lifecycle-controls">
   <div className="lifecycle-heading"><p className="label">LƯU & XUẤT BẢN</p><span className={published?"status published":"status"}>{published?"Đang hiển thị":"Bản nháp"}</span></div>
   <PreflightPanel draft={draft}/><ShareCardPreview draft={draft} caption="Xem trước thẻ chia sẻ Zalo"/><p>{!canonical?"Cần hoàn thiện các mục còn thiếu trước khi lưu.":dirty?"Có thay đổi chưa lưu. Bấm Lưu bản nháp trước khi xuất bản.":published?"Bản nháp đã lưu. Bản công khai chỉ đổi khi bạn bấm xuất bản.":"Bản nháp đã lưu, khách chưa thể xem."}</p>
   <div className="action-row"><button className={dirty?"primary-button":"outline-button"} disabled={busy||!dirty||!canonical} onClick={()=>change("save",draft)}>Lưu bản nháp</button><button className={dirty?"outline-button":"primary-button"} disabled={busy||dirty} onClick={()=>change("publish",draft)}>{published?"Xuất bản bản cập nhật":"Xuất bản thiệp"}</button></div>
   {published&&<div className="share-panel"><span className="label">LINK DÀNH CHO KHÁCH MỜI</span><a href={pathname} target="_blank" rel="noopener noreferrer">{pathname}</a><button className="outline-button" onClick={async()=>{try{await navigator.clipboard.writeText(new URL(pathname,location.origin).href);setNotice("Đã sao chép link.")}catch{setNotice("Hãy mở link và sao chép địa chỉ trên trình duyệt.")}}}>Sao chép link</button><button className="reset" disabled={busy} onClick={()=>{if(confirm("Dừng hiển thị thiệp cho khách?"))void change("unpublish",draft)}}>Dừng xuất bản</button></div>}
   <section className="editor-next-links"><strong>Tiếp theo</strong><p>{published?"Thiệp đã có link. Tải QR hoặc gửi lời mời riêng trong màn chia sẻ và khách mời.":"Sau khi xuất bản, bạn có thể tạo link và QR gửi khách."}</p><div className="action-row"><Link className="outline-button" to={"/studio/"+record.slug+"/share"}>Chia sẻ & QR</Link><Link className="outline-button" to={"/studio/"+record.slug+"/guests"}>Quản lý khách & RSVP</Link></div><p>{record.responseCount} phản hồi đã ghi nhận.</p></section>
   {notice&&<p role="status" className="form-notice">{notice}</p>}{error&&<p role="alert" className="form-error">{error}</p>}
  </div>
 }}/>;
}
