import type { Wedding, Template } from "../lib/wedding";
import { formatDate } from "../lib/wedding";
export function Invitation({ wedding, template, embedded = false }: { wedding: Wedding; template: Template; embedded?: boolean }) {
  const date = formatDate(wedding.date);
  return (
    <article className={`invitation ${template}${embedded ? " embedded" : ""}`} aria-label="Thiệp cưới">
      <header className="invite-cover">
        <div className="corner corner-tl"/><div className="corner corner-tr"/><div className="corner corner-bl"/><div className="corner corner-br"/>
        <span className="invite-overline">TRÂN TRỌNG KÍNH MỜI</span>
        <div className="happiness" aria-hidden="true">囍</div>
        <p className="invite-minor">Lễ thành hôn</p>
        <h1 className="couple-names"><span>{wedding.groom}</span><em>&amp;</em><span>{wedding.bride}</span></h1>
        <div className="cover-rule"><span>✦</span></div>
        <p className="cover-date">{date}</p>
        <div className="portrait-arch"><img src="/art/couple.svg" alt="Minh hoạ cô dâu và chú rể" width="240" height="280" /></div>
        <p className="cover-greeting">{wedding.greeting}</p>
        <a className="invite-scroll" href={embedded ? "#preview-ceremonies" : "#ceremonies"}>Xem lịch cưới <span aria-hidden="true">↓</span></a>
      </header>
      <section className="invite-section story-section">
        <p className="invite-overline">01 / CHUYỆN CHÚNG MÌNH</p>
        <h2>Một đời thương nhau</h2>
        <p>{wedding.story}</p>
        <div className="flower-divider" aria-hidden="true">❧</div>
      </section>
      <section className="invite-section events-section" id={embedded ? "preview-ceremonies" : "ceremonies"}>
        <p className="invite-overline">02 / THỜI GIAN &amp; ĐỊA ĐIỂM</p>
        <h2>Hẹn gặp bạn</h2>
        {wedding.ceremonies.map((c) => <div className="ceremony-card" key={c.side}>
          <div className="ceremony-title"><span>{c.side}</span><strong>{c.time}</strong></div>
          <p className="ceremony-date">{formatDate(c.date)}</p>
          <h3>{c.venue}</h3><p>{c.address}</p>
          <span className="map-label">Địa điểm minh hoạ · chưa bật chỉ đường</span>
        </div>)}
      </section>
      <section className="invite-section gallery-section">
        <p className="invite-overline">03 / KHOẢNH KHẮC</p><h2>Ngày mình chung đôi</h2>
        <div className="gallery-grid"><img src="/art/couple.svg" alt="Minh hoạ cặp đôi" width="240" height="280"/><img src="/art/lotus.svg" alt="Minh hoạ hoa sen và thiệp cưới" width="240" height="280"/></div>
        <p className="gallery-caption">Ảnh minh hoạ · Có thể thay bằng album thật ở phiên bản tiếp theo.</p>
      </section>
      <footer className="invite-footer"><span aria-hidden="true">囍</span><h2>Hẹn gặp trong ngày vui!</h2><p>Cảm ơn vì đã là một phần câu chuyện của chúng mình.</p><small>Thiệp demo · Dữ liệu hư cấu</small></footer>
    </article>
  );
}
