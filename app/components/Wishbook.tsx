import type {PublicWish} from "../lib/lifecycle";
export function Wishbook({wishes}:{wishes:PublicWish[]}){
 if(!wishes.length)return null;
 return <section className="invite-section story-section wishbook-section" id="wishbook"><p className="invite-overline">LỜI CHÚC TỪ NGƯỜI THÂN</p><h2>Sổ lời chúc</h2><p>Những lời chúc đã được đồng ý công khai và duyệt bởi cặp đôi. Hiển thị tối đa 20 lời chúc gần nhất.</p><div className="family-grid">{wishes.slice(0,20).map((w,i)=><article className="ceremony-card" key={i}><strong>{w.name}</strong><p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{w.wish}</p></article>)}</div></section>
}
