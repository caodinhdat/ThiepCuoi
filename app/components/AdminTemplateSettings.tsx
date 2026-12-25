import {useState} from "react";
import {Link} from "react-router";
import {TemplateArtwork} from "./TemplateArtwork";
import {templates} from "../lib/wedding";
import {orderedPolicies,type TemplatePolicy} from "../lib/template-policy";
import {post} from "../lib/client-api";
function TemplateRow({policy,onSaved}:{policy:TemplatePolicy;onSaved:()=>void}){
 const t=templates.find(x=>x.id===policy.id)!;
 const [value,setValue]=useState(policy),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const dirty=JSON.stringify(value)!==JSON.stringify(policy);
 async function save(e:React.FormEvent){
  e.preventDefault();if(busy||!dirty)return;setBusy(true);setError("");
  try{await post("/api/admin/template-save",value);onSaved()}catch(e){setError(e instanceof Error?e.message:"Không lưu được mẫu.")}finally{setBusy(false)}
 }
 return <article className="admin-template"><div><Link to={"/demo?template="+t.id} target="_blank" rel="noopener noreferrer" className="admin-template-art"><TemplateArtwork template={t.id}/></Link><h3>{t.name}</h3><small>{t.description}</small><p><span className="status">{policy.visible?"Đang hiển thị":"Đã ẩn"}</span> <span className="status">{policy.tier==="paid"?"Nâng cao":"Miễn phí"}</span>{policy.featured&&policy.visible&&<span className="status">Nổi bật</span>}</p></div>
 <form onSubmit={save}><label className="admin-check"><input type="checkbox" checked={value.visible} onChange={e=>setValue({...value,visible:e.target.checked})}/> Hiển thị trong kho mẫu</label><label>Quyền tạo thiệp<select value={value.tier} onChange={e=>setValue({...value,tier:e.target.value as TemplatePolicy["tier"]})}><option value="free">Miễn phí</option><option value="paid">Gói nâng cao</option></select></label><label className="admin-check"><input type="checkbox" checked={value.featured} onChange={e=>setValue({...value,featured:e.target.checked})}/> Nổi bật trên trang chủ</label><label>Thứ tự ưu tiên (0–100)<input type="number" min={0} max={100} step={1} required value={value.sortOrder} onChange={e=>setValue({...value,sortOrder:e.target.valueAsNumber})}/></label><button className="primary-button" disabled={busy||!dirty}>{busy?"Đang lưu…":"Lưu mẫu"}</button>{error&&<p className="form-error" role="alert">{error}</p>}</form></article>
}
export function AdminTemplateSettings({policies,onSaved}:{policies:TemplatePolicy[];onSaved:()=>void}){
 const [query,setQuery]=useState("");
 const visible=policies.filter(p=>p.visible),free=visible.filter(p=>p.tier==="free");
 return <section className="management-panel"><div className="section-heading"><div><p className="label">QUẢN TRỊ CATALOG</p><h2>Kho mẫu thiệp</h2><p>{visible.length}/{policies.length} mẫu hiển thị · {free.length} miễn phí · {visible.length-free.length} nâng cao.</p></div><Link to="/templates" className="outline-button">Xem kho mẫu</Link></div><p>Ẩn hoặc chuyển quyền mẫu chỉ áp dụng chọn mẫu mới và đổi mẫu. Không sửa hay ngừng xuất bản thiệp cũ. Luôn phải giữ ít nhất một mẫu miễn phí hiển thị. Nổi bật và thứ tự áp dụng trên pilot, không thay đổi demo công khai.</p><label>Tìm mẫu quản trị<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Tên mẫu..."/></label><div className="admin-template-grid">{orderedPolicies(policies).filter(p=>templates.find(t=>t.id===p.id)!.name.toLocaleLowerCase("vi").includes(query.trim().toLocaleLowerCase("vi"))).map(p=><TemplateRow key={p.id+":"+p.revision} policy={p} onSaved={onSaved}/>)}</div></section>
}
