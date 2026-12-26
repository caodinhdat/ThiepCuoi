// Optional text-only, public invitation content. No raw HTML, URL, CSS or media.
export type CoupleNotes={groom:string;bride:string;thanks:string};
export const blankCoupleNotes=():CoupleNotes=>({groom:"",bride:"",thanks:""});
export const maxCoupleNote=220;
export const validCoupleNote=(value:unknown):value is string=>typeof value==="string"&&value.length<=maxCoupleNote&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(value);
export function parseCoupleNotes(value:unknown):CoupleNotes|null{
 if(value===undefined)return blankCoupleNotes();
 if(!value||typeof value!=="object"||Array.isArray(value))return null;
 const note=value as Record<string,unknown>;
 if(Object.keys(note).some(key=>!["groom","bride","thanks"].includes(key))||!validCoupleNote(note.groom)||!validCoupleNote(note.bride)||!validCoupleNote(note.thanks))return null;
 return {groom:note.groom.trim(),bride:note.bride.trim(),thanks:note.thanks.trim()};
}
export const demoCoupleNotes:CoupleNotes={
 groom:"Điều anh mong nhất là mỗi ngày trở về đều có em cùng kể những chuyện nhỏ.",
 bride:"Em tin hạnh phúc nằm trong những điều bình dị mà hai đứa cùng nhau vun đắp.",
 thanks:"Cảm ơn gia đình, bạn bè đã yêu thương và đồng hành với hai đứa. Hẹn gặp bạn trong ngày vui!"
};
