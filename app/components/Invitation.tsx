import type { Wedding, Template } from "../lib/wedding";
import { formatDate, templates, defaultDetails } from "../lib/wedding";
import { scrollToSection } from "../lib/scroll";
import {Countdown} from "./Countdown";
import {Album} from "./Album";
export function Invitation({ wedding, template, embedded = false, guestForm, published = false,slug }: { wedding: Wedding; template: Template; embedded?: boolean; guestForm?: React.ReactNode; published?:boolean;slug?:string }) {
  const date = formatDate(wedding.date),details=wedding.details??defaultDetails();
  return (
    <article className={`invitation ${template}${embedded ? " embedded" : ""}`} aria-label="Thiệp cưới">
      <header className="art-cover">
        <img className="cover-art" src={templates.find(t=>t.id===template)!.cover} alt="" width="1024" height="1536" fetchPriority="high" />
        <div className="art-heading">
          <p className="art-kicker">{template === "ban-in" ? "THE WEDDING EDITION" : template === "dong-co" ? "SAVE THE DATE" : "TRÂN TRỌNG KÍNH MỜI"}</p>
          <h1 className="couple-names"><span>{wedding.groom}</span><em>&amp;</em><span>{wedding.bride}</span></h1>
          <p className="cover-date">{date}</p>
        </div>
      </header>
      <section className="invite-section welcome-section">
        <div className="happiness" aria-hidden="true">{template === "do-son" ? "囍" : "❧"}</div>
        <p className="invite-overline">LỄ THÀNH HÔN</p>
        <h2>Ngày vui của chúng mình</h2><p>{wedding.greeting}</p>
        {(details.groomParents||details.brideParents)&&<div className="family-grid"><div><strong>Gia đình nhà trai</strong><p>{details.groomParents||"—"}</p></div><div><strong>Gia đình nhà gái</strong><p>{details.brideParents||"—"}</p></div></div>}
        <a className="invite-scroll" href={embedded ? "#preview-ceremonies" : "#ceremonies"} onClick={e=>scrollToSection(e,embedded ? "preview-ceremonies" : "ceremonies")}>Xem lịch cưới ↓</a>
      </section>
      {details.showCountdown&&<Countdown date={wedding.date}/>}
      {details.showStory&&<section className="invite-section story-section">
        <p className="invite-overline">01 / CHUYỆN CHÚNG MÌNH</p>
        <h2>Một đời thương nhau</h2>
        <p>{wedding.story}</p>
        <div className="flower-divider" aria-hidden="true">❧</div>
      </section>}
      <section className="invite-section events-section" id={embedded ? "preview-ceremonies" : "ceremonies"}>
        <p className="invite-overline">02 / THỜI GIAN &amp; ĐỊA ĐIỂM</p>
        <h2>Hẹn gặp bạn</h2>
        {wedding.ceremonies.map((c) => <div className="ceremony-card" key={c.side}>
          <div className="ceremony-title"><span>{c.side}</span><strong>{c.time}</strong></div>
          <p className="ceremony-date">{formatDate(c.date)}</p>
          <h3>{c.venue}</h3><p>{c.address}</p>
          {details.showMaps?<a className="map-button" href={"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(c.venue+" "+c.address)} target="_blank" rel="noopener noreferrer">Xem địa điểm trên bản đồ</a>:<span className="map-label">{published?"Địa chỉ do chủ thiệp cung cấp":"Địa điểm minh hoạ"}</span>}
        </div>)}
      </section>
      {details.showAlbum&&<Album ids={details.album} uploaded={details.photos} slug={slug}/>}
      {guestForm}
      <footer className="invite-footer"><span aria-hidden="true">囍</span><h2>Hẹn gặp trong ngày vui!</h2><p>Cảm ơn vì đã là một phần câu chuyện của chúng mình.</p><small>{published?"Tạo với Hỷ Studio":"Thiệp demo · Dữ liệu hư cấu"}</small></footer>
    </article>
  );
}
