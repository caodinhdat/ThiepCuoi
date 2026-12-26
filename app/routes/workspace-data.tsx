import {useState,useRef,useEffect} from "react";
import {redirect,useLoaderData} from "react-router";
import type {Route} from "./+types/workspace-data";
import {pilotContext} from "../server/context.server";
import {ready,sessionOwner} from "../server/security.server";
import {activeOwner} from "../server/repository.server";
import {ownerDataRecords,readDeletionRequest} from "../server/owner-data.server";
import {WorkspaceFrame} from "../components/WorkspaceNav";
import type {OwnerDataRecord,DeletionRequest} from "../lib/owner-data";
import {post} from "../lib/client-api";
import {formatDate} from "../lib/wedding";
export async function loader({request,context}:Route.LoaderArgs){
 const {env}=context.get(pilotContext);
 if(!ready(request,env))return redirect("/studio");
 const owner=await sessionOwner(request,env);if(!owner||!await activeOwner(env.DB!,owner))return redirect("/studio");
 return {records:await ownerDataRecords(env.DB!,owner),deletion:await readDeletionRequest(env.DB!,owner)};
}
export function meta(){return [{title:"Lưu trữ & dữ liệu | Hỷ Studio"},{name:"robots",content:"noindex,nofollow"}]}
export default function WorkspaceData(){
 const initial=useLoaderData<typeof loader>();
 const [records,setRecords]=useState(initial.records),[deletion,setDeletion]=useState(initial.deletion),[busy,setBusy]=useState(false),[notice,setNotice]=useState(""),[error,setError]=useState("");
 const [chosen,setChosen]=useState< {kind:"archive"|"restore"|"export",record:OwnerDataRecord}|{kind:"request"|"cancel"}|null>(null);
 const panel=useRef<HTMLElement>(null);
 useEffect(()=>{if(chosen)panel.current?.focus()},[chosen]);
 async function confirmAction(){
  if(!chosen||busy)return;setBusy(true);setError("");setNotice("");
  try{
   if("record" in chosen){
    const {kind,record}=chosen,base="/api/data/"+record.slug+"/";
    if(kind==="export"){
     const {data}=await post<{data:unknown}>(base+kind,{confirmed:true});
     const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob);
     const link=document.createElement("a");link.href=url;link.download="hy-studio-du-lieu-thiep.json";link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
     setNotice("Đã chuẩn bị file JSON. Hãy giữ file ở nơi riêng tư.");
    }else{
     const {records:next}=await post<{records:OwnerDataRecord[]}>(base+kind,{revision:record.revision,confirmed:true});setRecords(next);
     setNotice(kind==="archive"?"Đã lưu trữ và dừng hiển thị thiệp.":"Đã khôi phục về bản nháp; chưa xuất bản.");
    }
   }else{
    const {deletion:next}=await post<{deletion:DeletionRequest}>("/api/data/account/"+chosen.kind,{revision:deletion?.revision??0,confirmed:true});setDeletion(next);
    setNotice(chosen.kind==="request"?"Đã ghi nhận yêu cầu. Chưa có dữ liệu nào bị xóa hoặc vô hiệu hóa.":"Đã hủy yêu cầu xóa.");
   }
   setChosen(null);
  }catch(e){setError(e instanceof Error?e.message:"Không thể thực hiện.")}
  finally{setBusy(false)}
 }
 const active=records.filter(r=>!r.archivedAt).length;
 const message=chosen?.kind==="archive"?"Thiệp sẽ ngừng hiển thị với mọi khách; link duyệt cũ hết hiệu lực. Nội dung, khách mời và ảnh vẫn được giữ và vẫn tính vào giới hạn 20 thiệp."
 :chosen?.kind==="restore"?"Thiệp sẽ trở về bản nháp; chưa xuất bản tự động. Nếu bạn xuất bản lại, các đường dẫn khách trước đây có thể hoạt động trở lại."
 :chosen?.kind==="export"?"File JSON gồm văn bản, tên khách và RSVP. Không gồm ảnh, QR, thông tin tài khoản mừng cưới, link cá nhân, mã duyệt hoặc ghi chú studio. Hãy giữ file riêng tư; file không dùng để nhập lại thiệp."
 :chosen?.kind==="request"?"Đăng ký yêu cầu xóa tài khoản để quản trị xác minh và xử lý. Đây chưa phải thao tác xóa hoặc khóa tài khoản. Bạn vẫn có thể tải dữ liệu, tiếp tục sử dụng hoặc hủy yêu cầu."
 :"Hủy yêu cầu xóa đang chờ xử lý. Không thay đổi các thiệp hay dữ liệu.";
 return <WorkspaceFrame title="Lưu trữ & dữ liệu" subtitle="Giữ quyền kiểm soát thông tin của bạn.">
  <section className="management-panel"><p className="label">01 · THIỆP CỦA BẠN</p><h2>Quản lý vòng đời thiệp</h2><p>Lưu trữ thiệp không còn sử dụng, tải dữ liệu văn bản hoặc khôi phục về bản nháp. Không xóa ảnh hay giải phóng chỗ lưu tự động.</p>
  <p><b>{active}</b> đang quản lý · <b>{records.length-active}</b> lưu trữ · {records.length}/20 thiệp</p>
  {!records.length&&<p>Chưa có thiệp để quản lý.</p>}
  <div className="family-cards">{records.map(r=><article key={r.slug} className="family-card"><div><span className={r.published?"status published":"status"}>{r.archivedAt?"Đã lưu trữ":r.published?"Đã xuất bản":"Bản nháp"}</span><h3>{r.groom} &amp; {r.bride}</h3><p>{formatDate(r.date)} · {r.responseCount} phản hồi</p></div><div className="action-row"><button className="outline-button" disabled={busy} onClick={()=>setChosen({kind:r.archivedAt?"restore":"archive",record:r})}>{r.archivedAt?"Khôi phục":"Lưu trữ"}</button><button className="outline-button" disabled={busy} onClick={()=>setChosen({kind:"export",record:r})}>Tải JSON văn bản</button></div></article>)}</div></section>
  <section className="management-panel billing-future"><p className="label">02 · QUYỀN RIÊNG TƯ</p><h2>Yêu cầu xóa tài khoản</h2><p>Yêu cầu quản trị xác minh và xử lý xóa dữ liệu. Chưa tự động xóa tài khoản, ảnh, bản sao hoặc dữ liệu đã chia sẻ với người khác.</p>{deletion?.state==="requested"?<><p className="form-notice" role="status">Đang chờ xác minh. Tài khoản và các thiệp vẫn hoạt động; chưa thực hiện xóa.</p><button className="outline-button" disabled={busy} onClick={()=>setChosen({kind:"cancel"})}>Hủy yêu cầu xóa</button></>:<><p>Trước khi gửi yêu cầu, hãy tải dữ liệu bạn cần giữ và lưu trữ thiệp muốn thu hồi khỏi khách.</p><button className="outline-button" disabled={busy} onClick={()=>setChosen({kind:"request"})}>Gửi yêu cầu xóa tài khoản</button></>}
  </section>
  {chosen&&<section ref={panel} tabIndex={-1} className="management-panel billing-future" aria-labelledby="data-confirm-title"><h2 id="data-confirm-title">Xác nhận {chosen.kind==="archive"?"lưu trữ":chosen.kind==="restore"?"khôi phục":chosen.kind==="export"?"tải dữ liệu":chosen.kind==="request"?"gửi yêu cầu xóa":"hủy yêu cầu"} </h2>{"record" in chosen&&<p><strong>{chosen.record.groom} &amp; {chosen.record.bride}</strong></p>}<p>{message}</p><div className="action-row"><button className="primary-button" disabled={busy} onClick={confirmAction}>{busy?"Đang xử lý…":"Xác nhận"}</button><button className="outline-button" disabled={busy} onClick={()=>setChosen(null)}>Quay lại</button></div></section>}
  {notice&&<p className="form-notice" role="status">{notice}</p>}{error&&<p className="form-error" role="alert">{error}</p>}
 </WorkspaceFrame>
}
