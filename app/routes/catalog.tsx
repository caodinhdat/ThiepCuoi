import {useState} from "react";
import {Link,useLoaderData} from "react-router";
import type {Route} from "./+types/catalog";
import {pilotContext} from "../server/context.server";
import {requestPolicies} from "../server/template-policy.server";
import {ProductNav,ProductFooter} from "../components/ProductNav";
import {TemplateArtwork} from "../components/TemplateArtwork";
import {useViewer} from "../components/ViewerContext";
import {templates} from "../lib/wedding";
import {defaultPolicies,visiblePolicies,canSelectTemplate,type TemplatePolicy} from "../lib/template-policy";
const groups=[["Tất cả",templates.map(t=>t.id)],["Truyền thống",["do-son"]],["Lãng mạn",["giay-hoa","vuon-hoa","dong-co"]],["Tối giản",["trang-moc","ban-in","suong-mai"]],["Hiện đại",["lua-son","da-tiec","suong-mai"]]] as const;
export function meta(){return [{title:"Kho mẫu thiệp | Hỷ Studio"}]}
export async function loader({request,context}:Route.LoaderArgs){return {policies:await requestPolicies(request,context.get(pilotContext).env)}}
export function CatalogScreen({policies=defaultPolicies()}:{policies?:TemplatePolicy[]}){
 const viewer=useViewer(),[group,setGroup]=useState(0),[query,setQuery]=useState(""),[tier,setTier]=useState("all");
 const visible=visiblePolicies(policies).map(p=>({p,t:templates.find(t=>t.id===p.id)!})).filter(({p,t})=>(tier==="all"||p.tier===tier)&&(groups[group][1] as readonly string[]).includes(t.id)&&[t.name,t.description].join(" ").toLocaleLowerCase("vi").includes(query.trim().toLocaleLowerCase("vi")));
 return <div className="studio"><ProductNav/><main className="product-main"><section className="product-title"><p className="label">KHO MẪU THIỆP</p><h1>Chọn phong cách của bạn</h1><p>Mỗi mẫu có hình nền riêng và nội dung tuỳ chỉnh được. Xem toàn trang trước khi tạo thiệp.</p></section><div className="catalog-filter"><div className="filter-chips">{groups.map(([name],i)=><button type="button" key={name} aria-pressed={i===group} onClick={()=>setGroup(i)}>{name}</button>)}</div><label className="search-field">Tìm mẫu<input placeholder="Tên hoặc phong cách..." value={query} onChange={e=>setQuery(e.target.value)}/></label><label>Quyền mẫu<select value={tier} onChange={e=>setTier(e.target.value)}><option value="all">Tất cả</option><option value="free">Miễn phí</option><option value="paid">Nâng cao</option></select></label></div><p>{visible.length} mẫu phù hợp</p><div className="catalog-page-grid">{visible.map(({p,t})=><article className="template-product" key={t.id}><Link to={"/demo?template="+t.id} className={`catalog-cover ${t.id}`}><TemplateArtwork template={t.id}/></Link><div><span className={"template-tier "+(p.tier==="paid"?"premium":"")}>{p.tier==="paid"?"Nâng cao":"Miễn phí"}</span>{p.featured&&<span className="template-tier featured">Nổi bật</span>}<h2>{t.name}{t.modern&&<span className="new-badge"> MỚI</span>}</h2><p>{t.description}</p><div className="action-row"><Link className="outline-button" to={"/demo?template="+t.id}>Xem thiệp</Link>{canSelectTemplate(p,viewer)?<Link className="primary-button" to={"/studio?template="+t.id}>Dùng mẫu này</Link>:<Link className="primary-button" to={viewer.kind==="free"?"/studio/billing":"/pricing"}>Xem gói nâng cao</Link>}</div><Link to={"/editor?template="+t.id} className="text-link">Chỉnh thử nhanh</Link></div></article>)}</div>{visible.length===0&&<div className="empty-state">Không tìm thấy mẫu phù hợp. <button className="outline-button" onClick={()=>{setQuery("");setGroup(0);setTier("all")}}>Xoá bộ lọc</button></div>}</main><ProductFooter/></div>
}
export default function Catalog(){const {policies}=useLoaderData<typeof loader>();return <CatalogScreen policies={policies}/>}
