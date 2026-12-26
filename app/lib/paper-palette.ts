// Fixed, contrast-reviewed editorial swatches. IDs only are stored in snapshots;
// never accept arbitrary CSS, colors, external assets or HTML in user drafts.
export const paperPalettes=[
 {id:"template",label:"Màu gốc của mẫu",paper:"#fff9f0",ink:"#682a38",accent:"#ae7a5c"},
 {id:"rose",label:"Hồng đất",paper:"#fdf2ef",ink:"#783b45",accent:"#985765"},
 {id:"sage",label:"Xanh ô-liu",paper:"#f4f5e9",ink:"#354b3e",accent:"#546b4a"},
 {id:"blue",label:"Xanh khói",paper:"#f0f5f9",ink:"#263f59",accent:"#4d6584"},
 {id:"champagne",label:"Vàng champagne",paper:"#fff7e7",ink:"#654828",accent:"#85643f"},
] as const;
export type PaperPalette=typeof paperPalettes[number]["id"];
export function isPaperPalette(value:unknown):value is PaperPalette{return paperPalettes.some(p=>p.id===value)}
export function paperPalette(value:unknown):PaperPalette{return isPaperPalette(value)?value:"template"}
