import {Link} from "react-router";
import {albumArt} from "../lib/wedding";
import {storyPhotoFrames,STORY_CAPTION_MAX,type StoryPhoto,type StoryPhotoFrame} from "../lib/story-photo";
import type {MediaAsset} from "../lib/media";
import {StoryPhoto as PhotoPreview} from "./StoryPhoto";
export function StoryPhotoPicker({index,value,assets=[],slug,onChange,invalid}:{index:number;value?:StoryPhoto;assets?:MediaAsset[];slug?:string;onChange:(photo:StoryPhoto|undefined)=>void;invalid:boolean}){
 const selected=value?`${value.kind}:${value.id}`:"none",currentAsset=value?.kind==="uploaded"&&!assets.some(a=>a.id===value.id);
 const select=(next:string)=>{
  if(next==="none"){onChange(undefined);return}
  const [kind,id]=next.split(":");if(kind!=="sample"&&kind!=="uploaded")return;
  onChange({kind,id,frame:value?.frame??"polaroid",caption:value?.caption??""});
 };
 return <details className="story-photo-picker"><summary><strong>Ảnh & khung mốc {index+1}</strong><span>{value?"Đã chọn ảnh":"Tuỳ chọn"}</span></summary><div className="story-photo-picker-body">
 <label htmlFor={"field-love-story-photo-"+index}>Ảnh cho mốc {index+1}</label><select id={"field-love-story-photo-"+index} aria-invalid={invalid} value={selected} onChange={e=>select(e.target.value)}>
 <option value="none">Không dùng ảnh</option><optgroup label="Ảnh minh hoạ">{albumArt.map(a=><option key={a.id} value={"sample:"+a.id}>{a.name}</option>)}</optgroup>
 {!!assets.length&&<optgroup label="Ảnh đã tải của thiệp này">{assets.map((a,i)=><option key={a.id} value={"uploaded:"+a.id}>Ảnh {i+1} · {a.width} × {a.height}</option>)}</optgroup>}
 {currentAsset&&<option value={selected}>Ảnh đã chọn (chưa khả dụng trong thư viện)</option>}</select>
 {slug&&<p className="editor-hint">Muốn thêm ảnh? <Link to={"/studio/"+slug+"/album"}>Mở thư viện ảnh của thiệp</Link> (lưu nháp trước khi rời).</p>}
 {!slug&&<p className="editor-hint">Bản demo dùng ảnh minh hoạ. Ảnh cá nhân chọn từ kho ảnh của thiệp khi tính năng album được bật.</p>}
 {value&&<>
 <div className="story-frame-label">Khung ảnh mốc {index+1}</div><div className="story-frame-options" role="group" aria-label={"Khung ảnh mốc "+(index+1)}>{storyPhotoFrames.map(f=><button key={f.id} type="button" className="story-frame-option" aria-pressed={value.frame===f.id} onClick={()=>onChange({...value,frame:f.id as StoryPhotoFrame})}><span aria-hidden="true" data-frame-swatch={f.id}><i/></span>{f.label}</button>)}</div>
 <label htmlFor={"field-love-story-caption-"+index}>Chú thích ảnh {index+1}<input id={"field-love-story-caption-"+index} maxLength={STORY_CAPTION_MAX} placeholder="Một ngày mà chúng mình nhớ mãi…" value={value.caption} onChange={e=>onChange({...value,caption:e.target.value})}/></label>
 <PhotoPreview photo={value} slug={slug} editor/>
 <button className="reset story-photo-remove" type="button" onClick={()=>onChange(undefined)}>Bỏ ảnh của mốc này</button>
 </>}
 </div></details>
}
