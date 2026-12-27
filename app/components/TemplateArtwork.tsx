import "./collection-v31.css";
import {AtelierCover,atelierTemplate} from "./AtelierCover";
import {type Template,templates,demoWedding} from "../lib/wedding";
export function TemplateArtwork({template,loading="lazy"}:{template:Template;loading?:"lazy"|"eager"}){
 const t=templates.find(t=>t.id===template)!,atelier=atelierTemplate(template);
 if(atelier)return <AtelierCover template={atelier} wedding={demoWedding} mini loading={loading}/>;
 return t.modern?<div className={`template-artwork modern-cover ${t.id}`} aria-label={t.name} role="img"><div className="mini-inner"><span className="mini-kicker">{t.id==="bao-hy"?"Báo Hỷ":t.id==="buu-thiep"?"BƯU THIẾP":t.id==="chuyen-minh"?"CHƯƠNG MỚI":"HỶ STUDIO · THIỆP MỜI"}</span><div className="mini-photo"><img src={t.cover} alt="" width="900" height="1350" loading={loading}/></div><span className="mini-name">Minh Quân <em>&amp;</em> Thanh Mai</span><span className="mini-date">14 · 03 · 2027</span><div className="mini-seal">Hỷ</div></div></div>:<img src={t.cover} alt={t.name} width="1024" height="1536" loading={loading}/>;
}
