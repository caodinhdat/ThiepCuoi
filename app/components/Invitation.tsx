import {CoupleNotesSection} from "./CoupleNotes";
import {CollectionCover,isCollectionTemplate} from "./CollectionCover";
import {LoveStory} from "./LoveStory";
import {paperPalette} from "../lib/paper-palette";
import {useEffect,useRef,useState,isValidElement,cloneElement,type ReactElement,type ReactNode} from "react";
import type { Wedding, Template, SectionKey } from "../lib/wedding";
import { formatDate, templates, defaultDetails, dayInVietnam, isModern, dressPalette, weddingForGuest } from "../lib/wedding";
import {Countdown} from "./Countdown";
import {Album} from "./Album";
import {MusicButton,useMusicPlayer} from "./MusicPlayer";
import {GiftSection} from "./GiftSection";
import {WeddingCalendar} from "./WeddingCalendar";
import {photoSrc} from "../lib/client-api";

function Opening({wedding,template,guest,onOpen,music}:{wedding:Wedding;template:Template;guest?:string;onOpen:(withMusic:boolean)=>void;music:boolean}){
 return <section className={`opening-stage ${template}`} aria-label="Phong bì thiệp cưới"><div className="opening-fold" aria-hidden="true"/><div className="opening-paper"><div className="opening-botanical" aria-hidden="true"/><div className="opening-monogram" aria-hidden="true">Hỷ</div><p className="opening-label">Hân hạnh kính mời</p><h1><span>{wedding.groom}</span><em>&amp;</em><span>{wedding.bride}</span></h1><p className="opening-date">{formatDate(wedding.date)}</p><p className="opening-guest">{guest||"Quý khách"}</p><p className="opening-text">Một lời mời trọn vẹn yêu thương</p><button type="button" className="opening-button" onClick={()=>onOpen(music)}>{music?"Mở thiệp & nghe nhạc":"Mở thiệp"}</button>{music&&<button type="button" className="opening-silent" onClick={()=>onOpen(false)}>Mở thiệp không nhạc</button>}</div><span className="opening-footnote">HỶ STUDIO · THIỆP MỜI</span></section>
}
function ModernCover({wedding,template,slug,opened,guest}:{wedding:Wedding;template:Template;slug?:string;opened:boolean;guest?:string}){
 const d=wedding.details??defaultDetails(),t=templates.find(t=>t.id===template)!;
 const custom=d.coverPhoto??(d.showAlbum&&d.photos.length?d.photos[0]:null);const src=(custom&&slug?photoSrc(slug,custom):"")||t.cover;
 const [failed,setFailed]=useState(false);useEffect(()=>setFailed(false),[src]);
 const [y,m,day]=wedding.date.split("-");
 return <header className={`modern-hero modern-cover ${template}`}><p className="modern-eyebrow">LỄ CƯỚI CỦA CHÚNG MÌNH</p><div className="modern-hero-layout"><div className="modern-title-block"><p className="modern-kicker">Save the date</p><h1 className="couple-names" tabIndex={-1}><span>{wedding.groom}</span><em>&amp;</em><span>{wedding.bride}</span></h1><div className="hero-date"><span>{day||"—"}</span><div><strong>{dayInVietnam(wedding.date)||"Ngày cưới"}</strong><small>THÁNG {m||"—"} · {y||"—"}</small></div></div>{guest&&<p className="hero-guest">Thân mời {guest}</p>}</div><div className="modern-photo-frame">{src&&!failed?<img src={src} alt={custom&&slug?"Ảnh cưới của cặp đôi":"Ảnh minh hoạ cặp đôi"} width="900" height="1350" loading={opened?"eager":"lazy"} onError={()=>setFailed(true)}/>:<img src={t.cover} alt="Ảnh minh hoạ cặp đôi" width="900" height="1350"/>}<span aria-hidden="true" className="photo-monogram">Hỷ</span></div></div><p className="modern-caption">Một ngày để nhớ, một đời để thương.</p></header>
}
const navLabels:Record<SectionKey,string>={countdown:"Lịch",story:"Câu chuyện",events:"Địa điểm",album:"Album",timeline:"Lịch trình",dress:"Trang phục",rsvp:"Phản hồi"};
export function Invitation({ wedding:sourceWedding, template, embedded = false, guestForm, wishbook, published = false,slug,guestName,studioBrand,simulateOpening=false,demoMode=false }: { wedding: Wedding; template: Template; embedded?: boolean; guestForm?: ReactNode; wishbook?:ReactNode; published?:boolean;slug?:string;guestName?:string;studioBrand?:string|null;simulateOpening?:boolean;demoMode?:boolean }) {
  const wedding=weddingForGuest(sourceWedding);
  const date = formatDate(wedding.date),details=wedding.details??defaultDetails(),modern=isModern(template);
  const coverSrc=(details.coverPhoto&&slug?photoSrc(slug,details.coverPhoto):"")||templates.find(t=>t.id===template)!.cover;
  const [badCover,setBadCover]=useState(false);useEffect(()=>setBadCover(false),[coverSrc]);
  const player=useMusicPlayer(details.music??"none");
  const gate=simulateOpening||(!embedded&&(details.opening==="card"||(details.opening==="template"&&modern)));
  const [opened,setOpened]=useState(!gate),body=useRef<HTMLDivElement>(null);
  useEffect(()=>setOpened(!gate),[gate,template]);
  useEffect(()=>{if(gate&&!opened&&!embedded)player.pause()},[gate,opened,embedded]);
  const open=(withMusic:boolean)=>{if(withMusic)player.play();setOpened(true);requestAnimationFrame(()=>{body.current?.scrollIntoView?.({block:"start",behavior:"auto"});body.current?.querySelector<HTMLElement>("h1")?.focus({preventScroll:true})})};
  const id=(s:SectionKey)=>s==="events"?(embedded?"preview-ceremonies":"ceremonies"):s==="rsvp"?"rsvp":(embedded?"preview-":"")+"section-"+s;
  const visible:Record<SectionKey,boolean>={countdown:details.showCountdown||details.showCalendar,story:details.showStory&&(!!wedding.story.trim()||!!details.loveStory?.length),events:true,album:details.showAlbum,timeline:details.showTimeline&&details.timeline.length>0,dress:details.showDress&&(details.dressNote.length>0||details.dressColors.length>0),rsvp:!!guestForm};
  const sections:Record<SectionKey,ReactNode>={
    countdown:<div className="date-section">{details.showCountdown&&<Countdown date={wedding.date}/>}{details.showCalendar&&<section className="invite-section calendar-section"><p className="invite-overline">HẸN NGÀY CHUNG ĐÔI</p><h2>Ngày vui đã định</h2><WeddingCalendar wedding={wedding}/></section>}</div>,
    story:<LoveStory story={wedding.story} milestones={details.loveStory}/>,
    events:<section className="invite-section events-section" id={id("events")}><p className="invite-overline">THỜI GIAN &amp; ĐỊA ĐIỂM</p><h2>Hẹn gặp bạn</h2><div className="ceremony-grid">{wedding.ceremonies.map(c=><div className="ceremony-card" key={c.side}><div className="ceremony-title"><span>{c.side}</span><strong>{c.time}</strong></div><p className="ceremony-date">{dayInVietnam(c.date)} · {formatDate(c.date)}</p><h3>{c.venue}</h3><p>{c.address}</p>{details.showMaps?<a className="map-button" href={"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(c.venue+" "+c.address)} target="_blank" rel="noopener noreferrer">Chỉ đường</a>:<span className="map-label">{published?"Địa chỉ do chủ thiệp cung cấp":"Địa điểm minh hoạ"}</span>}</div>)}</div></section>,
    album:<Album ids={details.album} uploaded={details.photos} slug={slug} layout={details.albumLayout??(template==="bao-hy"?"editorial":template==="buu-thiep"?"polaroid":template==="chuyen-minh"?"mosaic":"template")}/>,
    timeline:<section className="invite-section timeline-section"><p className="invite-overline">NGÀY CỦA CHÚNG MÌNH</p><h2>Lịch trình ngày cưới</h2><ol className="wedding-timeline">{details.timeline.map((t,i)=><li key={i}><span className="timeline-time">{t.time}</span><span className="timeline-mark" aria-hidden="true"/><strong>{t.label}</strong></li>)}</ol></section>,
    dress:<section className="invite-section dress-section"><p className="invite-overline">DRESS CODE</p><h2>Trang phục dự tiệc</h2><p>{details.dressNote}</p><div className="dress-swatches">{details.dressColors.map(c=><div key={c}><span style={{background:c}} aria-hidden="true"/><small>{dressPalette.find(x=>x[0]===c)?.[1]}</small></div>)}</div></section>,
    rsvp:isValidElement(guestForm)?cloneElement(guestForm as ReactElement<{active?:boolean}>,{active:!gate||opened}):guestForm
  };
  const sectionOrder=details.sectionOrder??defaultDetails().sectionOrder;
  const quickNav=sectionOrder.filter(s=>visible[s]&&["events","story","album","rsvp","countdown"].includes(s));
  return <div className={`invitation-shell ${template} ${modern?"modern-shell":""}${embedded?" embedded-shell":""}`}>
    {player.media}{gate&&!opened&&<Opening wedding={wedding} template={template} guest={guestName} onOpen={open} music={!!player.track&&!embedded}/>}
    {(!gate||opened)&&<MusicButton player={player}/>}
    <noscript><style>{".opening-stage{display:none!important}.invitation-content[hidden]{display:block!important}"}</style></noscript>
    <div ref={body} className="invitation-content" hidden={gate&&!opened}>
    <article className={`invitation ${template}${embedded?" embedded":""}${modern?" modern-invitation":""}`} aria-label="Thiệp cưới" data-paper-palette={paperPalette(details.paperPalette)}>
      {!modern&&guestName&&<div className="legacy-personal-tag">Trân trọng kính mời <strong>{guestName}</strong></div>}{isCollectionTemplate(template)?<CollectionCover wedding={wedding} template={template} slug={slug} guest={guestName} opened={opened}/>:modern?<ModernCover wedding={wedding} template={template} slug={slug} guest={guestName} opened={opened}/>:<header className={"art-cover"+(details.coverPhoto&&!badCover?" personal-cover":"")}><img className="cover-art" src={badCover?templates.find(t=>t.id===template)!.cover:coverSrc} onError={()=>setBadCover(true)} alt={details.coverPhoto?"Ảnh bìa cặp đôi":""} width="1024" height="1536" fetchPriority="high"/><div className="art-heading"><p className="art-kicker">{template==="ban-in"?"THE WEDDING EDITION":template==="dong-co"?"SAVE THE DATE":"TRÂN TRỌNG KÍNH MỜI"}</p><h1 className="couple-names" tabIndex={-1}><span>{wedding.groom}</span><em>&amp;</em><span>{wedding.bride}</span></h1><p className="cover-date">{date}</p></div></header>}
      <section className="invite-section welcome-section">
        <div className="happiness" aria-hidden="true">{template==="do-son"?"囍":"❦"}</div><p className="invite-overline">LỜI MỜI THÀNH HÔN</p><h2>Ngày vui của chúng mình</h2>{guestName&&<p className="personal-greeting">Trân trọng kính mời {guestName}</p>}<p>{wedding.greeting}</p>
        {(details.groomParents||details.brideParents)&&<div className="family-grid"><div><strong>Gia đình nhà trai</strong><p>{details.groomParents||"—"}</p></div><div><strong>Gia đình nhà gái</strong><p>{details.brideParents||"—"}</p></div></div>}
        <div className="invite-shortcuts" aria-label="Chuyển nhanh">{quickNav.map(s=><button key={s} type="button" aria-label={"Đi đến "+navLabels[s]} onClick={()=>document.getElementById(id(s))?.scrollIntoView?.({block:"start",behavior:"auto"})}>{navLabels[s]}</button>)}{details.gift?.enabled&&<button type="button" onClick={()=>document.getElementById("gift")?.scrollIntoView?.({block:"start",behavior:"auto"})}>Mừng cưới</button>}</div>
      </section>
      <CoupleNotesSection wedding={wedding}/>
      {sectionOrder.map(s=>visible[s]?<div className="invitation-module" key={s} id={s==="events"||s==="rsvp"?undefined:id(s)}>{sections[s]}</div>:null)}
      {wishbook}{details.gift?.enabled&&<GiftSection gift={details.gift} slug={slug} preview={!published||demoMode}/>}
      <footer className="invite-footer"><span aria-hidden="true">囍</span><h2>Hẹn gặp trong ngày vui!</h2><p className="personal-thanks">{details.coupleNotes?.thanks.trim()||"Cảm ơn vì đã là một phần câu chuyện của chúng mình."}</p>{published&&studioBrand&&<p className="studio-brand-credit" style={{overflowWrap:"anywhere"}}>Thiết kế bởi <strong>{studioBrand}</strong></p>}<small>{published?"Tạo với Hỷ Studio":"Thiệp demo · Dữ liệu hư cấu"}</small></footer>
    </article></div></div>
}
