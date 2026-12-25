import {useEffect,useState} from "react";
export function Countdown({date}:{date:string}){
 const target=Date.parse(date+"T00:00:00+07:00");
 const [now,setNow]=useState<number|null>(null);
 useEffect(()=>{setNow(Date.now());const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer)},[]);
 const seconds=now===null||!Number.isFinite(target)?0:Math.max(0,Math.floor((target-now)/1000));
 const parts=[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60];
 return <section className="invite-section countdown-section"><p className="invite-overline">ĐẾM NGƯỢC NGÀY VUI</p><h2>{now!==null&&target<=now?"Ngày chung đôi":"Hẹn ngày chung đôi"}</h2><div className="countdown-grid" aria-label="Thời gian đến ngày cưới">{parts.map((v,i)=><div key={i}><strong>{now===null?"–":String(v).padStart(2,"0")}</strong><span>{["Ngày","Giờ","Phút","Giây"][i]}</span></div>)}</div></section>
}
