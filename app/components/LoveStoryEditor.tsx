import {StoryPhotoPicker} from "./StoryPhotoPicker";
import type {MediaAsset} from "../lib/media";
import {STORY_MAX,STORY_LIMITS,storySymbols,type StoryMilestone,type StorySymbol} from "../lib/love-story";
import {StoryMark} from "./LoveStory";
export function LoveStoryEditor({milestones=[],onChange,invalidField,assets=[],slug}:{milestones?:StoryMilestone[];onChange:(next:StoryMilestone[])=>void;invalidField:(key:string)=>boolean;assets?:MediaAsset[];slug?:string}){
 const change=(i:number,patch:Partial<StoryMilestone>)=>onChange(milestones.map((m,j)=>j===i?{...m,...patch}:m));
 const move=(i:number,to:number)=>{const next=[...milestones];[next[i],next[to]]=[next[to],next[i]];onChange(next)};
 return <div className="story-edit">
  <div className="story-edit-heading"><div><p className="story-edit-eyebrow">DẤU MỐC TÌNH YÊU</p><h3>Hành trình của hai bạn</h3></div><span>{milestones.length}/{STORY_MAX} mốc</span></div>
  <p className="editor-hint">Thêm mốc gặp gỡ, yêu nhau, cầu hôn hay kỷ niệm đáng nhớ. Thông tin chỉ xuất hiện trên thiệp khi bật Câu chuyện tình yêu và xuất bản. Hãy thay dữ liệu minh hoạ trước khi gửi thiệp.</p>
  {milestones.map((m,i)=><fieldset className="story-editor-card" key={i}>
   <legend>Mốc {i+1} · {m.title||"Chưa đặt tên"}</legend>
   <label htmlFor={"field-love-story-period-"+i}>Ngày / mốc thời gian {i+1}<input id={"field-love-story-period-"+i} aria-invalid={invalidField("love-story-period-"+i)} maxLength={STORY_LIMITS.period} value={m.period} placeholder="Tháng 5 · 2022" onChange={e=>change(i,{period:e.target.value})}/></label>
   <label htmlFor={"field-love-story-title-"+i}>Tiêu đề mốc {i+1}<input id={"field-love-story-title-"+i} aria-invalid={invalidField("love-story-title-"+i)} maxLength={STORY_LIMITS.title} value={m.title} placeholder="Lần đầu gặp nhau" onChange={e=>change(i,{title:e.target.value})}/></label>
   <label htmlFor={"field-love-story-description-"+i}>Kỷ niệm {i+1}<input id={"field-love-story-description-"+i} aria-invalid={invalidField("love-story-description-"+i)} maxLength={STORY_LIMITS.description} value={m.description} onChange={e=>change(i,{description:e.target.value})} placeholder="Điều hai bạn muốn lưu giữ"/></label>
   <div className="story-edit-symbol"><span aria-hidden="true"><StoryMark symbol={m.symbol}/></span><label htmlFor={"field-love-story-symbol-"+i}>Biểu tượng mốc {i+1}<select id={"field-love-story-symbol-"+i} value={m.symbol} aria-invalid={invalidField("love-story-symbol-"+i)} onChange={e=>change(i,{symbol:e.target.value as StorySymbol})}>{storySymbols.map(s=><option value={s.id} key={s.id}>{s.label}</option>)}</select></label></div>
   <StoryPhotoPicker index={i} value={m.photo} assets={assets} slug={slug} invalid={invalidField("love-story-photo-"+i)} onChange={photo=>change(i,{photo})}/>
   <div className="story-edit-actions"><button className="outline-button" type="button" aria-label={"Đưa mốc "+(i+1)+" lên"} disabled={i===0} onClick={()=>move(i,i-1)}>↑ Lên</button><button className="outline-button" type="button" aria-label={"Đưa mốc "+(i+1)+" xuống"} disabled={i===milestones.length-1} onClick={()=>move(i,i+1)}>↓ Xuống</button><button className="outline-button story-remove" type="button" aria-label={"Xoá mốc "+(i+1)} onClick={()=>onChange(milestones.filter((_,j)=>j!==i))}>Xoá</button></div>
  </fieldset>)}
  <button type="button" id="field-love-story-add" className="outline-button story-add" disabled={milestones.length>=STORY_MAX} onClick={()=>onChange([...milestones,{period:"",title:"",description:"",symbol:"flower"}])}>+ Thêm mốc tình yêu</button>
 </div>
}
