import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { Invitation } from "../components/Invitation";
import { scrollToSection } from "../lib/scroll";
import { demoWedding, templates, type Wedding, type Template } from "../lib/wedding";
import { initialDraft, type InvitationDraft } from "../lib/lifecycle";
import { RsvpForm } from "../components/RsvpForm";
export function meta() { return [{ title: "Hỷ Studio | Thiệp cưới online" }, { name: "description", content: "Tạo thiệp cưới mang dấu ấn riêng." }]; }
const freshWedding = (): Wedding => ({ ...demoWedding, ceremonies: [{ ...demoWedding.ceremonies[0] }, { ...demoWedding.ceremonies[1] }] });
export default function Home(){return <WeddingEditor/>}
export function WeddingEditor({initial=initialDraft(),renderControls,publicPath,offline=false}:{initial?:InvitationDraft;renderControls?:(draft:InvitationDraft)=>ReactNode;publicPath?:string;offline?:boolean}){
  const live=!!renderControls;
  const [wedding,setWedding]=useState<Wedding>(()=>structuredClone(initial.wedding));
  const [template,setTemplate]=useState<Template>(initial.template);
  const [rsvpEnabled,setRsvpEnabled]=useState(initial.rsvpEnabled);
  const change = (field: "bride"|"groom"|"date"|"greeting"|"story", value: string) => setWedding(prev => ({...prev,[field]:value}));
  const updateVenue = (index: number, field: "time"|"date"|"venue"|"address", value: string) => setWedding(prev => {
    const ceremonies = prev.ceremonies.map((c,i)=> i === index ? {...c,[field]:value} : c) as Wedding["ceremonies"];
    return {...prev,ceremonies};
  });
  return (
    <div className="studio">
      <header className="studio-bar"><Link className="wordmark" to="/"><span>囍</span><div>HỶ <b>STUDIO</b><small>THIỆP CƯỚI ONLINE</small></div></Link><div className="studio-nav">{live?<a className="outline-button" href="/studio">← Thiệp của tôi</a>:offline?<span className="outline-button">Demo offline</span>:<a className="outline-button" href="/studio">Thiệp của tôi →</a>}<span className="beta"><i/> {live?"Pilot":"Bản demo 03"}</span></div></header>
      <section id="templates" className="template-catalog" aria-label="Kho mẫu thiệp">
        <div className="catalog-heading"><div><p className="label">BỘ SƯU TẬP THIỆP CƯỚI</p><h1>Chọn một câu chuyện của riêng bạn.</h1><p>6 phong cách với hình nền và bố cục riêng. Chọn mẫu để xem thiệp đầy đủ ở bên dưới.</p></div><span className="catalog-count">06 MẪU</span></div>
        <div className="catalog-grid">{templates.map(t=><button className={`catalog-card ${t.id} ${template===t.id?"selected":""}`} key={t.id} type="button" aria-pressed={template===t.id} onClick={()=>{setTemplate(t.id);document.getElementById("preview")?.scrollIntoView?.({block:"start",behavior:"auto"});}}>
          <div className="catalog-cover"><img src={t.cover} width="1024" height="1536" alt="" loading="lazy"/><div className="catalog-title"><small>THIỆP MỜI CƯỚI</small><strong>Minh Quân<br/><em>&amp;</em> Thanh Mai</strong><small>14.03.2027</small></div>{template===t.id&&<span className="catalog-selected">✓ Đang chọn</span>}</div>
          <span className="catalog-name">{t.name}<small>{t.description}</small></span>
        </button>)}</div>
      </section>
      <main className="workspace">
        <section className="side-panel" id="editor">
          <p className="label">KHÔNG GIAN SÁNG TẠO</p>
          <h1>Ngày vui,<br/>dấu ấn của riêng bạn.</h1>
          <p className="intro">Chọn mẫu ở bộ sưu tập, điền thông tin và xem thiệp thay đổi ngay trên màn hình.</p>
          <div className="current-template"><div><small>MẪU ĐANG CHỌN</small><strong>{templates.find(t=>t.id===template)?.name}</strong></div><a href="#templates" onClick={e=>scrollToSection(e,"templates")}>Đổi mẫu ↑</a></div>
          <h2><span>02</span> Thông tin cặp đôi</h2>
          <div className="field-grid"><label>Chú rể<input maxLength={60} value={wedding.groom} onChange={e=>change("groom",e.target.value)}/></label><label>Cô dâu<input maxLength={60} value={wedding.bride} onChange={e=>change("bride",e.target.value)}/></label></div>
          <label>Ngày cưới<input type="date" value={wedding.date} onChange={e=>change("date",e.target.value)}/></label>
          <label>Lời mời<textarea rows={3} maxLength={300} value={wedding.greeting} onChange={e=>change("greeting",e.target.value)}/></label>
          <label>Câu chuyện<textarea rows={3} maxLength={500} value={wedding.story} onChange={e=>change("story",e.target.value)}/></label>
          <h2><span>03</span> Lịch lễ cưới</h2>
          {wedding.ceremonies.map((c,i)=><fieldset key={c.side}><legend>{c.side}</legend><div className="field-grid"><label>Giờ<input type="time" value={c.time} onChange={e=>updateVenue(i,"time",e.target.value)}/></label><label>Ngày<input type="date" value={c.date} onChange={e=>updateVenue(i,"date",e.target.value)}/></label></div><label>Địa điểm<input value={c.venue} maxLength={100} onChange={e=>updateVenue(i,"venue",e.target.value)}/></label><label>Địa chỉ<input value={c.address} maxLength={200} onChange={e=>updateVenue(i,"address",e.target.value)}/></label></fieldset>)}
          <h2><span>04</span> Phản hồi khách mời</h2>
          <label className="toggle-setting"><input type="checkbox" checked={rsvpEnabled} onChange={e=>setRsvpEnabled(e.target.checked)}/> Nhận xác nhận tham dự và lời chúc</label>
          {renderControls?renderControls({wedding,template,rsvpEnabled}):<><p className="demo-note">Bản mẫu này xử lý thông tin tại chỗ. Thay đổi chưa được lưu hoặc xuất bản lên máy chủ.</p>
          <button className="reset" type="button" onClick={()=>{setWedding(freshWedding());setTemplate("do-son");setRsvpEnabled(true)}}>Đặt lại dữ liệu demo</button></>}
        </section>
        <section id="preview" className="preview-panel" aria-label="Xem thử thiệp">
          <div className="preview-toolbar"><div><p className="label">LIVE PREVIEW</p><h2>{templates.find(t=>t.id===template)?.name}</h2></div>{publicPath?<a href={publicPath} target="_blank" rel="noopener noreferrer" className="open-demo">Mở thiệp đã xuất bản ↗</a>:<Link to={`/demo?template=${template}`} target="_blank" className="open-demo">Mở thiệp mẫu ↗</Link>}</div>
          <div className="phone-shell"><div className="phone-notch"/><div className="phone-screen"><Invitation wedding={wedding} template={template} embedded guestForm={rsvpEnabled?<RsvpForm slug="demo" demo/>:undefined}/></div></div>
          <a className="mobile-edit" href="#editor" onClick={e=>scrollToSection(e,"editor")}>Chỉnh nội dung ↓</a><p className="preview-help">Xem trực tiếp trên màn hình mô phỏng điện thoại · Phản hồi ở preview là mô phỏng.</p>
        </section>
      </main>
      <footer className="studio-footer">Hỷ Studio · {live?"Pilot riêng tư":"Prototype 03 · Chưa kết nối dữ liệu thật"}</footer>
    </div>
  );
}
