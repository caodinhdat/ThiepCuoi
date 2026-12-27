import {useEffect,useId,useRef,useState} from "react";
import {defaultMotionRule,gentleTextMotion,weddingEntranceMotion,motionEffects,motionGroups,textMotionSections,type MotionEffect,type MotionGroup,type MotionKey,type MotionSection,type TextMotion,type TextMotionRule} from "../lib/text-motion";
import type {Wedding} from "../lib/wedding";
import {playTextMotion,reducedTextMotion} from "./text-motion-runtime";
import "./text-motion-v33.css";
export function TextMotionEditor({value,onChange,wedding}:{value?:TextMotion;onChange:(value:TextMotion|undefined)=>void;wedding:Wedding}){
 const id=useId(),[section,setSection]=useState<MotionSection>("cover"),[group,setGroup]=useState<MotionGroup>("title"),[notice,setNotice]=useState("");
 const sample=useRef<HTMLDivElement>(null),playing=useRef<Animation|undefined>(undefined);
 const key:MotionKey=`${section}:${group}`,rule=value?.[key],current=rule??defaultMotionRule;
 const count=Object.keys(value??{}).length;
 const selectSection=(next:MotionSection)=>{setSection(next);if(next==="rsvp")setGroup("title");setNotice("")};
 const stop=()=>{playing.current?.cancel();playing.current=undefined};
 useEffect(()=>{stop();setNotice("");return stop},[key,rule?.effect,rule?.duration,rule?.delay]);
 useEffect(()=>{if(typeof matchMedia!=="function")return;const media=matchMedia("(prefers-reduced-motion: reduce)");const change=()=>{if(media.matches){stop();setNotice("Đã bật giảm chuyển động. Chữ hiển thị ngay.")}};media.addEventListener?.("change",change);return()=>media.removeEventListener?.("change",change)},[]);
 const save=(next:TextMotionRule|undefined)=>{
  const all={...value};if(next)all[key]=next;else delete all[key];onChange(Object.keys(all).length?all:undefined);
 };
 const replay=()=>{
  stop();if(!rule||!sample.current){setNotice("Chưa đặt hiệu ứng cho nhóm chữ này.");return}
  if(reducedTextMotion()){setNotice("Thiết bị đang bật giảm chuyển động. Chữ được hiển thị ngay.");return}
  playing.current=playTextMotion(sample.current,rule);setNotice(playing.current?"Đang xem hiệu ứng đã chọn.":"Trình duyệt hiển thị chữ tĩnh.");
  if(playing.current)playing.current.onfinish=()=>setNotice("Đã phát xong hiệu ứng.");
 };
 const label=textMotionSections.find(([s])=>s===section)?.[1]??"";
 const sampleText=group==="title"?(section==="cover"||section==="opening"?wedding.groom+" & "+wedding.bride:label):section==="welcome"?wedding.greeting:section==="story"?(wedding.story||"Một câu chuyện của riêng hai bạn."):"Một ngày để nhớ, một đời để thương.";
 return <details className="motion-editor">
 <summary><span><strong>✧ Hiệu ứng chữ (Animation)</strong><small>Chọn từng phần như PowerPoint</small></span><span className="motion-count">{count} nhóm</span></summary>
 <div className="motion-editor-body">
 <p className="editor-hint">Chỉnh riêng tiêu đề và nội dung từng phần. Hiệu ứng chạy khi mở phong bì, mở bìa và khi khách cuộn tới từng phần; không thay đổi màu, font hoặc bố cục.</p>
 <div className="motion-presets"><button type="button" className="primary-button" onClick={()=>onChange(weddingEntranceMotion())}>Mẫu nổi bật (mở thiệp & cuộn trang)</button><button type="button" className="outline-button" onClick={()=>onChange(gentleTextMotion())}>Mẫu nhẹ nhàng toàn thiệp</button><button type="button" className="reset" disabled={!count} onClick={()=>onChange(undefined)}>Tắt toàn bộ hiệu ứng</button></div>
 <label htmlFor={id+"-section"}>Phần thiệp</label><select id={id+"-section"} value={section} onChange={e=>selectSection(e.target.value as MotionSection)}>{textMotionSections.map(([s,name])=><option key={s} value={s}>{name}{value?.[`${s}:title`]||value?.[`${s}:body`]?" •":""}</option>)}</select>
 <div className="motion-group" role="group" aria-label="Nhóm chữ">{motionGroups.filter(([g])=>section!=="rsvp"||g==="title").map(([g,name])=><button key={g} type="button" aria-pressed={g===group} onClick={()=>setGroup(g)}>{name}{value?.[`${section}:${g}`]?" ✓":""}</button>)}</div>
 <label htmlFor={id+"-effect"}>Hiệu ứng xuất hiện</label><select id={id+"-effect"} value={rule?.effect??"none"} onChange={e=>save(e.target.value==="none"?undefined:{...current,effect:e.target.value as MotionEffect})}><option value="none">Không hiệu ứng</option>{motionEffects.map(([v,name])=><option key={v} value={v}>{name}</option>)}</select>
 {rule&&<div className="motion-timing">
 <label htmlFor={id+"-duration"}>Thời lượng <strong>{(rule.duration/1000).toFixed(1)} giây</strong></label><input id={id+"-duration"} type="range" min={300} max={1400} step={100} value={rule.duration} onChange={e=>save({...rule,duration:Number(e.target.value)})}/>
 <label htmlFor={id+"-delay"}>Độ trễ <strong>{(rule.delay/1000).toFixed(1)} giây</strong></label><input id={id+"-delay"} type="range" min={0} max={600} step={100} value={rule.delay} onChange={e=>save({...rule,delay:Number(e.target.value)})}/>
 <div className="motion-track" aria-hidden="true"><span className="motion-delay" style={{width:rule.delay/20+"%"}}/><span className="motion-duration" style={{width:rule.duration/20+"%"}}/></div><div className="motion-scale"><span>0s</span><span>1s</span><span>2s</span></div>
 </div>}
 <div className="motion-sample"><small>XEM THỬ · {label}</small><div ref={sample} className={group==="title"?"motion-sample-title":"motion-sample-body"}>{sampleText}</div></div>
 <button type="button" className="primary-button motion-play" disabled={!rule} onClick={replay}>▶ Phát thử hiệu ứng</button><p className="motion-notice" aria-live="polite">{notice}</p>
 <p className="editor-hint">Mở xem trước toàn màn hình để thử trên thiệp thật. Các phần đang ẩn sẽ không xuất hiện cho khách; nút bấm, dữ liệu chuyển khoản và form luôn hiển thị bình thường.</p>
 </div></details>
}
