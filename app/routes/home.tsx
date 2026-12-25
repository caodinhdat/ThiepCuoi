import { useState } from "react";
import { Link } from "react-router";
import { Invitation } from "../components/Invitation";
import { scrollToSection } from "../lib/scroll";
import { demoWedding, templates, type Wedding, type Template } from "../lib/wedding";
export function meta() { return [{ title: "Hỷ Studio | Thiệp cưới online" }, { name: "description", content: "Tạo thiệp cưới mang dấu ấn riêng." }]; }
const freshWedding = (): Wedding => ({ ...demoWedding, ceremonies: [{ ...demoWedding.ceremonies[0] }, { ...demoWedding.ceremonies[1] }] });
export default function Home() {
  const [wedding, setWedding] = useState<Wedding>(() => freshWedding());
  const [template,setTemplate] = useState<Template>("do-son");
  const change = (field: "bride"|"groom"|"date"|"greeting"|"story", value: string) => setWedding(prev => ({...prev,[field]:value}));
  const updateVenue = (index: number, field: "time"|"date"|"venue"|"address", value: string) => setWedding(prev => {
    const ceremonies = prev.ceremonies.map((c,i)=> i === index ? {...c,[field]:value} : c) as Wedding["ceremonies"];
    return {...prev,ceremonies};
  });
  return (
    <div className="studio">
      <header className="studio-bar"><Link className="wordmark" to="/"><span>囍</span><div>HỶ <b>STUDIO</b><small>THIỆP CƯỚI ONLINE</small></div></Link><span className="beta"><i/> Bản demo 02</span></header>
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
          <p className="demo-note">Bản mẫu này xử lý thông tin tại chỗ. Thay đổi chưa được lưu hoặc xuất bản lên máy chủ.</p>
          <button className="reset" type="button" onClick={()=>{setWedding(freshWedding());setTemplate("do-son")}}>Đặt lại dữ liệu demo</button>
        </section>
        <section id="preview" className="preview-panel" aria-label="Xem thử thiệp">
          <div className="preview-toolbar"><div><p className="label">LIVE PREVIEW</p><h2>{templates.find(t=>t.id===template)?.name}</h2></div><Link to={`/demo?template=${template}`} target="_blank" className="open-demo">Mở thiệp mẫu ↗</Link></div>
          <div className="phone-shell"><div className="phone-notch"/><div className="phone-screen"><Invitation wedding={wedding} template={template} embedded/></div></div>
          <a className="mobile-edit" href="#editor" onClick={e=>scrollToSection(e,"editor")}>Chỉnh nội dung ↓</a><p className="preview-help">Xem trực tiếp trên màn hình mô phỏng điện thoại · Link mẫu dùng dữ liệu hư cấu.</p>
        </section>
      </main>
      <footer className="studio-footer">Hỷ Studio · Prototype 02 · Chưa kết nối dữ liệu thật</footer>
    </div>
  );
}
