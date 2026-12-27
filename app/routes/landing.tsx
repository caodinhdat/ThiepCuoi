import {Link,useLoaderData} from "react-router";
import {ProductNav,ProductFooter} from "../components/ProductNav";
import {TemplateArtwork} from "../components/TemplateArtwork";
import "../components/template-metadata.css";
import type {Route} from "./+types/landing";
import {pilotContext} from "../server/context.server";
import {requestPolicies} from "../server/template-policy.server";
import {defaultPolicies,heroPolicies,visiblePolicies,catalogDetails,type TemplatePolicy} from "../lib/template-policy";
export function meta(){return [{title:"Hỷ Studio | Tạo thiệp cưới online"}]}
export async function loader({request,context}:Route.LoaderArgs){return {policies:await requestPolicies(request,context.get(pilotContext).env)}}
export function LandingScreen({policies=defaultPolicies()}:{policies?:TemplatePolicy[]}){const visible=visiblePolicies(policies),hero=heroPolicies(policies),first=hero[0],art=hero.length===3?[hero[1],hero[0],hero[2]]:hero;return <div className="studio"><ProductNav/><main className="product-main">
 <section className="product-hero"><div><p className="label">HỶ STUDIO · THIỆP CƯỚI ONLINE</p><h1>Ngày vui của bạn,<br/>kể theo cách của bạn.</h1><p>Gửi tấm thiệp mang dấu ấn riêng, chia sẻ câu chuyện tình yêu, lịch lễ cưới và đón nhận lời chúc từ người thân.</p><div className="action-row"><Link className="primary-button" to="/templates">Chọn mẫu thiệp</Link>{first&&<Link className="outline-button" to={"/demo?template="+first.id}>Xem mẫu {catalogDetails(first.id,first).name}</Link>}</div><Link className="text-link" to="/studio">Vào không gian của tôi</Link><p className="hero-note">{visible.length} phong cách độc đáo · Xem thử trên điện thoại · Tạo và lưu bản nháp</p></div>
 <div className="hero-art v6-hero-art" data-count={art.length}>{art.map((p,i)=><Link key={p.id} aria-label={"Xem mẫu "+catalogDetails(p.id,p).name} to={"/demo?template="+p.id}><TemplateArtwork template={p.id} loading={i<2?"eager":"lazy"}/></Link>)}</div></section>
 <section className="product-section"><div className="section-heading"><div><p className="label">BỘ SƯU TẬP</p><h2>Một mẫu thiệp, một sắc thái</h2></div><Link to="/templates" className="outline-button">Xem toàn bộ mẫu</Link></div><div className="feature-templates">{visible.map(p=>{const t=catalogDetails(p.id,p);return <Link to={"/demo?template="+t.id} key={t.id}><TemplateArtwork template={t.id}/><strong>{t.name}</strong><small>{t.description}{p.tier==="paid"?" · Nâng cao":""}</small></Link>})}</div></section>
 <section className="product-section"><div className="section-heading"><div><p className="label">TỪ TẤM THIỆP ĐẾN NGÀY CƯỚI</p><h2>Đủ công cụ trong một không gian</h2></div></div><div className="feature-grid">{[["Mẫu thiệp","Chọn phong cách và xem toàn bộ thiệp.","/templates"],["Chỉnh sửa trực quan","Tên, gia đình, hai lễ, album minh hoạ và các mục tuỳ chọn.","/editor"],["Quản lý thiệp","Lưu nháp, xuất bản, thu hồi và sao chép liên kết.","/studio"],["Phản hồi khách mời","Xem xác nhận tham dự, lời chúc và xuất danh sách.","/studio"],["Trình chiếu LED","Phông nền sân khấu và slide ảnh cưới, xem toàn màn hình.","/trinh-chieu"]].map(([title,desc,to])=><Link to={to} key={title} className="feature-tile"><h3>{title}</h3><p>{desc}</p><span className="text-link">Khám phá</span></Link>)}</div></section>
 <section className="product-cta"><h2>Sẵn sàng tạo thiệp của riêng mình?</h2><Link to="/templates" className="primary-button">Bắt đầu chọn mẫu</Link></section>
 </main><ProductFooter/></div>}

export default function Landing(){const {policies}=useLoaderData<typeof loader>();return <LandingScreen policies={policies}/>}
