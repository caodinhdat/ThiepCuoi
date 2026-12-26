import {useEffect,useState} from "react";
import {formatDate,dayInVietnam,templates,defaultDetails,type Template,type Wedding} from "../lib/wedding";
import {photoSrc} from "../lib/client-api";
import "./collection-v31.css";

export const isCollectionTemplate=(t:Template):t is "bao-hy"|"buu-thiep"|"chuyen-minh"=>["bao-hy","buu-thiep","chuyen-minh"].includes(t);
export function CollectionCover({wedding,template,slug,guest,opened}:{wedding:Wedding;template:"bao-hy"|"buu-thiep"|"chuyen-minh";slug?:string;guest?:string;opened:boolean}){
 const t=templates.find(x=>x.id===template)!,d=wedding.details??defaultDetails();
 const custom=d.coverPhoto??(d.showAlbum?d.photos[0]:null),source=custom&&slug?photoSrc(slug,custom):"";
 const [failed,setFailed]=useState(false);useEffect(()=>setFailed(false),[source,t.cover]);
 const isPersonal=!!source&&!failed,src=isPersonal?source:t.cover;
 const photo=<figure className="modern-photo-frame"><img src={src} width="900" height="900" alt={isPersonal?"Ảnh cưới của cặp đôi":"Ảnh minh hoạ cặp đôi"} loading={opened?"eager":"lazy"} onError={()=>{if(isPersonal)setFailed(true)}}/></figure>;
 const names=<h1 className="couple-names" tabIndex={-1}><span>{wedding.groom}</span><em>&amp;</em><span>{wedding.bride}</span></h1>;
 const date=<p className="premium-date">{formatDate(wedding.date)}</p>;
 const guestTag=guest&&<p className="hero-guest">Trân trọng kính mời {guest}</p>;
 if(template==="bao-hy")return <header className="premium-hero modern-cover bao-hy"><div className="news-top"><span>BẢN TIN GIA ĐÌNH</span><span>SỐ ĐẶC BIỆT · {wedding.date.slice(0,4)}</span></div><p className="news-masthead">Báo Hỷ</p><p className="news-subhead">Một ngày vui · Một lời hẹn trăm năm</p><div className="news-layout"><div className="news-story"><p className="news-headline">Chúng mình sắp cưới!</p>{names}{date}<p className="premium-byline">Tin vui từ hai gia đình: một chặng đường mới bắt đầu.</p></div>{photo}<div className="news-caption"><span>HỶ SỰ</span><span>{dayInVietnam(wedding.date)}</span></div></div><div className="news-bottom">{guestTag}<p className="premium-byline">Mời bạn tới chung vui và cùng chúng mình viết tiếp câu chuyện hạnh phúc.</p></div></header>;
 if(template==="buu-thiep")return <header className="premium-hero modern-cover buu-thiep"><div className="postcard-sheet"><div className="postal-top"><div><p className="premium-micro">BƯU THIẾP GỬI THƯƠNG</p><p className="premium-byline">Từ hai người, gửi đến những người thương.</p></div><span className="postal-stamp" aria-hidden="true">❧</span></div>{photo}<div className="postcard-hand"><p className="premium-micro">Lời hẹn dịu dàng</p>{names}{date}{guestTag}<p className="premium-byline">Gặp nhau là duyên. Cùng nhau đi tiếp là lựa chọn của chúng mình.</p></div></div></header>;
 return <header className="premium-hero modern-cover chuyen-minh"><div className="storybook-panel"><p className="storybook-chapter">CHƯƠNG MỚI</p>{photo}<div className="storybook-title"><p className="premium-micro">Câu chuyện của hai đứa</p>{names}<div className="chapter-line" aria-hidden="true">♡</div>{date}{guestTag}<p className="premium-byline">Có nhau, những ngày bình thường cũng hoá thành kỷ niệm đẹp.</p></div></div></header>;
}
