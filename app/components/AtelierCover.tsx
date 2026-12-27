import {useEffect,useState,type CSSProperties} from "react";
import {atelierTemplate,type AtelierTemplate} from "../lib/atelier-templates";
import {formatDate,defaultDetails,type Wedding} from "../lib/wedding";
import {photoSrc} from "../lib/client-api";
import "./atelier-v41.css";
export function atelierVars(t:AtelierTemplate):CSSProperties{return {"--v6-ink":t.tones[0],"--v6-accent":t.tones[1],"--v6-paper":t.tones[2],"--v6-stage":t.stage,"--atelier-art":'url("/art/atelier/'+t.id+'.svg")'} as CSSProperties}
export function AtelierCover({wedding,template,slug,guest,opened=true,mini=false,loading="lazy"}:{wedding:Wedding;template:AtelierTemplate;slug?:string;guest?:string;opened?:boolean;mini?:boolean;loading?:"lazy"|"eager"}){
 const d=wedding.details??defaultDetails(),custom=d.coverPhoto??(d.showAlbum?d.photos[0]:null),source=!mini&&custom&&slug?photoSrc(slug,custom):"";
 const [failed,setFailed]=useState(false);useEffect(()=>setFailed(false),[source,template.id]);
 const personal=!!source&&!failed,src=personal?source:template.sample;
 const Root=mini?"div":"header",Title=mini?"div":"h1",data=mini?{role:"img","aria-label":template.name}:undefined;
 return <Root {...data} className={`atelier-cover atelier-${template.layout} atelier-${template.id} ${mini?"template-artwork atelier-mini":"atelier-hero premium-hero modern-cover"}`} style={atelierVars(template)}>
  <img className="atelier-background" src={"/art/atelier/"+template.id+".svg"} alt="" width="900" height="1200" loading={mini?loading:opened?"eager":"lazy"}/>
  <div className="atelier-content"><p className="premium-micro atelier-kicker">THIỆP MỜI · HỶ STUDIO</p>
   <div className="atelier-medal" aria-hidden="true">{template.mark}</div>
   {src&&<figure className={mini?"atelier-photo":"atelier-photo modern-photo-frame"}><img data-sample={personal?undefined:"true"} src={src} alt={mini?"":personal?"Ảnh cưới của cặp đôi":"Ảnh minh hoạ cặp đôi"} width="900" height="900" loading={mini?loading:opened?"eager":"lazy"} onError={()=>{if(personal)setFailed(true)}}/></figure>}
   <div className="atelier-names"><p className="premium-micro atelier-caption">{template.caption}</p><Title className={mini?"atelier-mini-name":"couple-names"} {...(!mini?{tabIndex:-1}:{})}><span>{wedding.groom}</span><em>&amp;</em><span>{wedding.bride}</span></Title><p className="premium-date atelier-date">{formatDate(wedding.date)}</p>{guest&&!mini&&<p className="hero-guest">Trân trọng kính mời {guest}</p>}</div>
  </div>
 </Root>
}
export {atelierTemplate};
