import {paperPalettes,paperPalette,type PaperPalette} from "../lib/paper-palette";
export function PaperPalettePicker({value,onChange}:{value?:PaperPalette;onChange:(next:PaperPalette)=>void}){
 const selected=paperPalette(value);
 return <fieldset className="paper-palette-picker"><legend>Bảng màu nội dung</legend><p className="help">Đổi màu giấy, chữ và điểm nhấn trong nội dung. Giữ nguyên nền ảnh bìa và bố cục mẫu. Xem trước ngay, không cần tạo thiệp mới.</p>
 <div className="paper-palette-grid">{paperPalettes.map(p=><label key={p.id} className={selected===p.id?"palette-choice selected":"palette-choice"}><input type="radio" name="paper-palette" value={p.id} checked={selected===p.id} onChange={()=>onChange(p.id)}/><span className="palette-swatch" data-swatch={p.id} aria-hidden="true"><i/><i/><i/></span><span>{p.label}</span></label>)}</div>
 </fieldset>;
}
