import React,{useEffect,useState} from "react";
import {createRoot} from "react-dom/client";
import {createHashRouter,RouterProvider,Outlet,Link,redirect,useLoaderData,useParams,useLocation,useNavigate,useRevalidator,useRouteError,useSearchParams,type LoaderFunctionArgs} from "react-router";
import Stage from "../routes/stage";
import {WeddingStage} from "../components/WeddingStage";
import Landing from "../routes/landing";
import Catalog from "../routes/catalog";
import Home from "../routes/home";
import Guide from "../routes/guide";
import Pricing from "../routes/pricing";
import Demo from "../routes/demo";
import Studio from "../routes/studio";
import Family from "../routes/family";
import FamilyReview from "../routes/family-review";
import {formatDate,visibleCeremonies,weddingForGuest} from "../lib/wedding";
import StudioEdit from "../routes/studio-edit";
import AdminConfig from "../routes/admin-config";
import AdminOperations from "../routes/admin-operations";
import AdminOrders from "../routes/admin-orders";
import Orders from "../routes/workspace-orders";
import WorkspaceData from "../routes/workspace-data";
import {StudioPortfolio} from "../components/StudioPortfolio";
import {canManagePortfolio} from "../lib/studio-portfolio";
import {WorkspaceFrame} from "../components/WorkspaceNav";
import {WorkspacePanel} from "../components/WorkspacePanel";
import {ViewerContext} from "../components/ViewerContext";
import {Invitation} from "../components/Invitation";
import {LiteInvitation,LiteViewLink} from "../components/LiteInvitation";
import {RsvpForm} from "../components/RsvpForm";
import {Wishbook} from "../components/Wishbook";
import {ScheduleChangeNotice} from "../components/ScheduleChangeNotice";
import {ShareManager} from "../components/ShareManager";
import {GuestPlanner} from "../components/GuestPlanner";
import {ResponseManager} from "../components/ResponseManager";
import {ProjectAlbum} from "../components/ProjectAlbum";
import {parseInvitationLocator} from "../lib/invitation-link";
import {guestViewPath,liteDraft,wantsLite} from "../lib/guest-lite";
import {defaultProfile,MEDIA_PER_OWNER} from "../lib/media";
import {isTemplate} from "../lib/wedding";
import {emptyPlan,parsePlanChoice} from "../lib/plans";
import {visiblePolicies} from "../lib/template-policy";
import {currentGuestPath,getRole,getViewer,guestData,ids,ownedRecords,ownerEntry,ownerRole,readStore,resetReview,reviewDataRecords,reviewPortfolio,reviewFamilyPair,reviewFamilySummaries,roles,setRole,type Role,type ReviewStore} from "./review-store";
import "./review.css";
const policies=()=>readStore().policies;
const ownerGuard=()=>{const owner=ownerRole();if(!owner)throw redirect("/studio");return owner};
const adminGuard=()=>{if(ownerRole()!=="admin")throw new Response("Vai trò hiện tại không có quyền quản trị.",{status:403})};
const entryGuard=(slug:string|undefined,s=readStore())=>{ownerGuard();const entry=slug&&ownerEntry(s,slug);if(!entry||entry.record.archivedAt)throw new Response("Thiệp thử không thuộc vai trò hiện tại hoặc đã lưu trữ.",{status:404});return entry};
const demoLoader=({request}:LoaderFunctionArgs)=>{const q=new URL(request.url).searchParams,s=readStore(),t=q.get("template"),template=isTemplate(t)?t:visiblePolicies(s.policies)[0]!.id,policy=s.policies.find(p=>p.id===template)!;if(!policy.visible&&ownerRole()!=="admin")throw new Response("Mẫu đã ẩn.",{status:404});return {template,policy,lite:wantsLite(q)}};
const studioLoader=()=>{const s=readStore(),owner=ownerRole();return {available:true,loggedIn:!!owner,records:ownedRecords(s),profile:owner?s.profiles[owner]:defaultProfile(),googleAvailable:false,policies:s.policies}};
const editorLoader=({params}:LoaderFunctionArgs)=>{const s=readStore(),entry=entryGuard(params.slug,s);return {record:entry.record,policies:s.policies,storyAssets:entry.assets.filter(a=>a.id!==entry.record.draft.wedding.details?.gift.qrPhoto)}};
const guestLoader=({request,params}:LoaderFunctionArgs)=>{const q=new URL(request.url).searchParams,l=parseInvitationLocator(params.slug,params.guestPath,q);if(!l)throw new Response("Link thiệp thử không hợp lệ.",{status:404});const data=guestData(l.slug,l.guestId);if(!data)throw new Response("Thiệp thử chưa xuất bản, đã thu hồi, hoặc chỉ có trong trình duyệt nơi được tạo.",{status:404});const isLite=wantsLite(q);return {slug:l.slug,label:l.label,guestId:l.guestId,guestName:data.guest?.name,responded:data.responded,wishes:isLite?[]:data.wishes,studioBrand:data.studioBrand,lite:isLite,draft:isLite?liteDraft(data.draft):data.draft}};
function ReviewLayout(){
 const [role,setLocalRole]=useState(getRole()),[dirty,setDirty]=useState(false),[expanded,setExpanded]=useState(true),nav=useNavigate(),location=useLocation(),refresh=useRevalidator();
 useEffect(()=>{const listener=()=>{setLocalRole(getRole())};window.addEventListener("hy-review-role",listener);return()=>window.removeEventListener("hy-review-role",listener)},[]);
 useEffect(()=>{window.scrollTo(0,0)},[location.pathname]);
 useEffect(()=>{const check=()=>setDirty(!!document.querySelector(".save-state.unsaved"));check();const observer=new MutationObserver(check);observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["class"]});return()=>observer.disconnect()},[]);
 const guestPage=location.pathname.startsWith("/i/")||location.pathname.startsWith("/family-review/"),active:Role=guestPage?"guest":role,viewer=getViewer();
 useEffect(()=>setExpanded(!guestPage),[guestPage]);
 function change(next:Role){if(dirty)return;setRole(next);const path=next==="visitor"?"/":next==="guest"?currentGuestPath():next==="admin"?"/admin/config":"/studio"+(location.pathname==="/studio"?location.search:"");
  if(location.pathname+location.search===path){const params=new URLSearchParams(location.search);params.set("reviewRole",next);void nav(location.pathname+"?"+params,{replace:true})}else void nav(path)
 }
 function reset(){if(dirty)return;if(!confirm("Đặt lại toàn bộ thiệp, khách và cấu hình giả lập trên trình duyệt này? Không ảnh hưởng hệ thống thật."))return;resetReview();void nav("/",{replace:true});void refresh.revalidate()}
 return <ViewerContext.Provider value={viewer}><div className="review-shell">
 <header className={"review-control"+(!expanded?" review-compact":"")} aria-label="Bảng chọn vai trò review">{!expanded?<div className="review-compact-row"><span className="review-tag">V40 · REVIEW</span><span>Đang xem: <b>{roles.find(r=>r.id===active)?.label}</b> · Dữ liệu giả lập</span><button className="review-reset" type="button" onClick={()=>setExpanded(true)}>Chọn vai trò</button></div>:<><div className="review-control-heading"><div><span className="review-tag">V40 · KHÔNG GIAN REVIEW</span><h2>Trải nghiệm như người dùng thật</h2><p>Dữ liệu giả lập chỉ lưu trong trình duyệt này. Không nhập thông tin, mật khẩu, QR ngân hàng hoặc ảnh thật.</p></div><div className="review-heading-actions"><button type="button" className="review-reset" onClick={()=>setExpanded(false)}>Thu gọn review</button><button type="button" className="review-reset" disabled={dirty} onClick={reset}>Đặt lại demo</button></div></div>
 <div className="review-role-grid" role="group" aria-label="Vai trò thử nghiệm">{roles.map(r=><button key={r.id} type="button" className="review-role" aria-pressed={active===r.id} disabled={dirty} onClick={()=>change(r.id)}><strong>{r.label}</strong><small>{r.hint}</small></button>)}</div>
 {dirty&&<p className="review-dirty" role="status">Bạn có chỉnh sửa chưa lưu. Lưu/tạo thiệp hoặc đặt lại nội dung chỉnh thử trước khi đổi vai trò.</p>}<div className="review-guide-line"><span><b>Đang xem:</b> {roles.find(r=>r.id===active)?.label}{!guestPage&&role==="free"&&viewer.kind==="paid"?" · vừa được cấp quyền nâng cao":""}</span><details><summary>Hướng dẫn test 5 bước</summary><ol><li>Khách xem dịch vụ: chọn mẫu và bấm Dùng mẫu này.</li><li>Chọn chủ thiệp dùng thử hoặc nâng cao, tạo thiệp mới.</li><li>Trong editor: chỉnh nội dung, Nhạc nền, Tuỳ chọn → Animation, ảnh & khung mốc.</li><li>Lưu nháp → Xuất bản thiệp → Khách mời gửi RSVP → chuyển về đúng chủ thiệp xem phản hồi.</li><li>Quản trị: Cấu hình quyền, giá, kho mẫu; đổi sang chủ thiệp để so sánh.</li></ol><p>Link thiệp, tài khoản và đơn gói đều chỉ giả lập ở cùng trình duyệt; không gửi cho khách thật, không thu phí, không kết nối D1/R2/OAuth.</p></details></div></>}
 </header><div className="review-content"><Outlet/></div></div></ViewerContext.Provider>
}
function ReviewStudio(){const data=useLoaderData<typeof studioLoader>(),nav=useNavigate(),location=useLocation(),refresh=useRevalidator(),[params]=useSearchParams(),template=params.get("template");function login(role:"free"|"paid"){setRole(role);void nav("/studio"+location.search,{replace:true});void refresh.revalidate()}
 return data.loggedIn?<Studio key={getRole()}/>:<div className="studio"><main className="dashboard"><section className="login-panel review-login"><span className="review-tag">ĐĂNG NHẬP GIẢ LẬP</span><h1>Chào mừng đến Hỷ Studio</h1><p>{isTemplate(template)?"Bạn đã chọn mẫu.":"Bắt đầu tạo thiệp của bạn."} Chọn tài khoản minh hoạ để thử đầy đủ chức năng. Không cần mã truy cập hoặc Google.</p><div className="review-login-choices"><button className="primary-button" onClick={()=>login("free")}>Vào với chủ thiệp dùng thử</button><button className="outline-button" onClick={()=>login("paid")}>Vào với chủ thiệp nâng cao</button></div><Link to="/templates" className="text-link">Quay lại kho mẫu</Link></section></main></div>
}
function ReviewGuest(){
 const data=useLoaderData<typeof guestLoader>();const {slug,label,guestId,guestName,responded,wishes,lite,draft,studioBrand}=data;
 const rsvp=draft.rsvpEnabled?<RsvpForm key={guestId??slug} slug={slug} local guestId={guestId} guestName={guestName} responded={responded}/>:undefined;
 if(lite)return <LiteInvitation studioBrand={studioBrand} wedding={draft.wedding} guestName={guestName} fullHref={"#"+guestViewPath(slug,guestId,false,label)} responded={responded} rsvpForm={rsvp} changedAt={draft.scheduleChangedAt}/>;
 return <main className="public-invitation"><ScheduleChangeNotice changedAt={draft.scheduleChangedAt}/><LiteViewLink href={"#"+guestViewPath(slug,guestId,true,label)}/><Invitation studioBrand={studioBrand} wedding={draft.wedding} template={draft.template} slug={slug} guestName={guestName} demoMode published wishbook={<Wishbook wishes={wishes}/>} guestForm={rsvp}/></main>
}
function Project(){const {record,section,assets}=useLoaderData<typeof projectLoader>();const w=record.draft.wedding;
 return <WorkspaceFrame slug={record.slug} title={section==="album"?"Album ảnh cưới":section==="guests"?"Quản lý khách mời":section==="stage"?"Trình chiếu LED":"Xuất bản & chia sẻ thiệp"} subtitle={w.groom+" & "+w.bride}>{section==="album"?<ProjectAlbum key={record.slug} record={record} available initialAssets={assets} isDemo/>:section==="guests"?<div className="management-grid"><section className="management-panel"><GuestPlanner slug={record.slug} published={record.published} publishedWedding={record.publishedDraft?.wedding} isDemo/></section><ResponseManager slug={record.slug} total={record.responseCount}/></div>:section==="stage"?<WeddingStage key={record.slug} wedding={(record.publishedDraft??record.draft).wedding} slug={record.slug} isDemo published={record.published}/>:<ShareManager key={record.slug} record={record} isDemo/>}</WorkspaceFrame>}
const projectLoader=({params}:LoaderFunctionArgs)=>{const e=entryGuard(params.slug);if(!["album","guests","share","stage"].includes(params.section??""))throw new Response("Màn này chưa có trong môi trường review giả lập.",{status:404});return {record:e.record,assets:e.assets,section:params.section}};
function Workspace(){const {kind,profile,records,usage,plan,settings,suggested}=useLoaderData<typeof workspaceLoader>();return <><WorkspacePanel kind={kind} profile={profile} records={records} usage={usage} plan={plan} settings={settings} suggested={suggested??undefined} isDemo/>{kind==="billing"&&<div className="review-next"><Link className="primary-button" to={ownerRole()==="admin"?"/admin/orders":"/studio/orders"}>Thử gửi / duyệt yêu cầu gói</Link></div>}</>}
const workspaceLoader=({request}:LoaderFunctionArgs)=>{const owner=ownerGuard(),s=readStore(),kind=new URL(request.url).pathname.split("/").pop() as "account"|"billing"|"albums",records=ownedRecords(s),assets=Object.values(s.entries).filter(e=>e.owner===owner).flatMap(e=>e.assets);return {kind,profile:s.profiles[owner],records,usage:{count:assets.length,bytes:assets.reduce((n,a)=>n+a.bytes,0),attempts:assets.length,maxCount:MEDIA_PER_OWNER,maxAttempts:20},plan:s.choices[owner],settings:s.settings,suggested:parsePlanChoice(Object.fromEntries(new URL(request.url).searchParams))}};
function reviewDataLoader(){const owner=ownerGuard(),s=readStore();return {records:reviewDataRecords(s),deletion:s.deletions?.[owner]??null}}
function reviewPortfolioLoader(){ownerGuard();const s=readStore();if(!canManagePortfolio(getViewer(s)))throw new Response("Cần quyền Studio.",{status:403});return {projects:reviewPortfolio(s)}}
function ReviewPortfolio(){const {projects}=useLoaderData<typeof reviewPortfolioLoader>();return <WorkspaceFrame title="Dự án khách hàng" subtitle="Theo dõi từng hồ sơ thiệp, tiến độ duyệt và bàn giao."><StudioPortfolio initial={projects} isDemo/></WorkspaceFrame>}
function familyLoader({request,params}:LoaderFunctionArgs){
 const s=readStore(),entry=entryGuard(params.slug,s),records=ownedRecords(s);
 const summary=(r:typeof entry.record)=>({slug:r.slug,title:r.draft.wedding.groom+" & "+r.draft.wedding.bride,date:weddingForGuest(r.draft.wedding).date,side:r.draft.wedding.details?.invitedSide??"both",ceremonies:visibleCeremonies(r.draft.wedding),published:r.published,archived:!!r.archivedAt,responseCount:r.responseCount});
 const candidate=new URL(request.url).searchParams.get("candidate")??"";
 return {current:summary(entry.record),revision:entry.record.revision,records:records.map(summary),pair:reviewFamilyPair(s,entry.record.slug),reviews:reviewFamilySummaries(entry),now:Date.now(),candidate:records.some(r=>r.slug===candidate&&r.slug!==entry.record.slug)?candidate:""};
}
function ReviewFamily(){return <Family isDemo/>}
function ReviewFamilyGuest(){const {token}=useParams();return <FamilyReview key={token} isDemo reviewToken={token}/>}
function ReviewUnavailable(){return <div className="workspace-page"><div className="management-panel"><span className="review-tag">CHƯA MÔ PHỎNG MÀN NÀY</span><h1>Luồng cần môi trường pilot thật</h1><p>Bản review tập trung tạo thiệp, album minh hoạ, xuất bản/ngừng xuất bản, khách mời, RSVP, gói và cấu hình admin. Một số màn bổ sung như cộng tác và phiên đăng nhập được thử trong hệ thống local; chưa bật máy chủ thực trên demo.</p><Link className="primary-button" to="/studio">Về trang quản lý</Link></div></div>}
function ReviewError(){const e=useRouteError(),status=(e as {status?:number})?.status;return <div className="workspace-page"><div className="management-panel"><span className="review-tag">{status===403?"GIỚI HẠN QUYỀN": "LINK THỬ KHÔNG KHẢ DỤNG"}</span><h1>{status===403?"Vai trò hiện tại không có quyền":"Không tìm thấy thiệp thử"}</h1><p>{status===403?"Chọn vai trò được cấp quyền phù hợp trên thanh review. Dự án khách hàng cần chủ thiệp nâng cao Studio hoặc quản trị.":"Kiểm tra thiệp đã xuất bản và bạn đang ở cùng trình duyệt đã tạo thiệp. Link demo không chia sẻ dữ liệu qua máy chủ."}</p><Link className="primary-button" to="/studio">Về không gian quản lý</Link><Link className="outline-button" to="/">Trang chủ</Link></div></div>}
function adminConfigLoader(){adminGuard();const s=readStore();return {accounts:Object.values(s.accounts),settings:s.settings,policies:s.policies,deletionRequests:Object.entries(s.deletions??{}).filter(([,d])=>d.state==="requested").map(([role,d])=>({ownerId:ids[role as keyof typeof ids],revision:d.revision,requestedAt:d.requestedAt})),audit:[],media:false,google:false,now:Date.now()}}
function adminOpsLoader(){adminGuard();const s=readStore(),entries=Object.values(s.entries),assets=entries.flatMap(e=>e.assets);return {counts:{creators:3,enabled:3,invitations:entries.length,published:entries.filter(e=>e.record.published).length,photos:assets.length,todayUploads:assets.length,photoBytes:assets.reduce((n,a)=>n+a.bytes,0),dailyOwnerRows:3,responses:entries.reduce((n,e)=>n+e.responses.length,0),pendingMedia:0},now:Date.now(),media:false,google:false,turnstile:false,local:true}}
function adminOrdersLoader({request}:LoaderFunctionArgs){adminGuard();const q=new URL(request.url).searchParams,s=readStore(),filter=q.get("filter")==="all"?"all":"pending",page=Math.max(1,Math.min(30,Number(q.get("page"))||1)),rows=s.orders.filter(o=>filter==="all"||o.status==="pending");return {orders:rows.slice((page-1)*20,page*20),filter,page,hasNext:rows.length>page*20}}
function ordersLoader(){const owner=ownerGuard();if(owner==="admin")throw redirect("/admin/orders");const s=readStore();return {orders:s.orders.filter(o=>o.ownerId===ids[owner]),settings:s.settings,choice:s.choices[owner]??emptyPlan()}}
const child=[
 {index:true,Component:Landing,loader:()=>({policies:policies()})},
 {path:"trinh-chieu",Component:Stage},
 {path:"templates",Component:Catalog,loader:()=>({policies:policies()})},
 {path:"editor",Component:Home,loader:()=>({policies:policies()})},
 {path:"guide",Component:Guide},
 {path:"pricing",Component:Pricing,loader:()=>({settings:readStore().settings})},
 {path:"demo",Component:Demo,loader:demoLoader},
 {path:"studio",Component:ReviewStudio,loader:studioLoader},
 {path:"studio/account",Component:Workspace,loader:workspaceLoader},
 {path:"studio/albums",Component:Workspace,loader:workspaceLoader},
 {path:"studio/billing",Component:Workspace,loader:workspaceLoader},
 {path:"studio/orders",Component:Orders,loader:ordersLoader},
 {path:"studio/data",Component:WorkspaceData,loader:reviewDataLoader},
 {path:"studio/portfolio",Component:ReviewPortfolio,loader:reviewPortfolioLoader},
 {path:"studio/collaboration",Component:ReviewUnavailable,loader:ownerGuard},
 {path:"studio/:slug/family",Component:ReviewFamily,loader:familyLoader},
 {path:"family-review/:token",Component:ReviewFamilyGuest},
 {path:"studio/:slug/collaborators",Component:ReviewUnavailable,loader:ownerGuard},
 {path:"studio/:slug",Component:StudioEdit,loader:editorLoader},
 {path:"studio/:slug/:section",Component:Project,loader:projectLoader},
 {path:"i/:slug/:guestPath?",Component:ReviewGuest,loader:guestLoader},
 {path:"admin/config",Component:AdminConfig,loader:adminConfigLoader},
 {path:"admin/operations",Component:AdminOperations,loader:adminOpsLoader},
 {path:"admin/orders",Component:AdminOrders,loader:adminOrdersLoader},
 {path:"*",Component:ReviewUnavailable}
];
const router=createHashRouter([{path:"/",Component:ReviewLayout,children:child.map(r=>({...r,ErrorBoundary:ReviewError}))}]);
createRoot(document.getElementById("root")!).render(<RouterProvider router={router}/>);
