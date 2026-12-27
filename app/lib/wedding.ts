import {atelierTemplates,type AtelierId} from "./atelier-templates";
import type {BackgroundAudio} from "./background-audio";
import type {SongLink} from "./music-link";
import {weddingEntranceMotion,type TextMotion} from "./text-motion";
import type {OpeningArt} from "./opening-art";
import type {GalleryLayout} from "./gallery-layout";
import type {CoupleNotes} from "./couple-notes";
import {demoLoveStory,type StoryMilestone} from "./love-story";
import type {PaperPalette} from "./paper-palette";
import {defaultGift,type GiftDetails} from "./invitation-media";
import type {MusicId} from "./music";
export type Ceremony = { side: string; time: string; date: string; venue: string; address: string };
export const albumArt = [{id:"couple",src:"/art/cartoon/adventure-together.webp",name:"Cùng nhau đi khắp thế gian"},{id:"lotus",src:"/art/cartoon/home-together.webp",name:"Ngôi nhà nhỏ của chúng mình"},{id:"giay-hoa",src:"/art/covers/giay-hoa.webp",name:"Ảnh film minh hoạ"},{id:"dong-co",src:"/art/covers/dong-co.webp",name:"Cánh đồng minh hoạ"},{id:"ban-in",src:"/art/covers/ban-in.webp",name:"Ảnh đen trắng minh hoạ"}] as const;
export type AlbumId=typeof albumArt[number]["id"];
export const sectionKeys=["countdown","story","events","album","timeline","dress","rsvp"] as const;
export type SectionKey=typeof sectionKeys[number];
export const dressPalette=[["#f4efe5","Kem"],["#b58e71","Be"],["#783c49","Đỏ rượu"],["#536c5d","Xanh lá"],["#182c42","Xanh đậm"],["#33312f","Đen"]] as const;
export type OpeningStyle="template"|"card"|"direct";
export type InvitedSide="both"|"groom"|"bride";
export type WeddingDetails={backgroundAudio?:BackgroundAudio;musicLink?:SongLink;textMotion?:TextMotion;openingArt?:OpeningArt;albumLayout?:GalleryLayout;coupleNotes?:CoupleNotes;loveStory?:StoryMilestone[];paperPalette?:PaperPalette;invitedSide?:InvitedSide;groomParents:string;brideParents:string;showStory:boolean;showCountdown:boolean;showMaps:boolean;showAlbum:boolean;album:AlbumId[];photos:string[];opening:OpeningStyle;sectionOrder:SectionKey[];showTimeline:boolean;timeline:{time:string;label:string}[];showDress:boolean;dressNote:string;dressColors:string[];showCalendar:boolean;music:MusicId;coverPhoto:string|null;gift:GiftDetails;contactEnabled?:boolean;contactPhone?:string};
export const defaultDetails=():WeddingDetails=>({invitedSide:"both",groomParents:"",brideParents:"",showStory:true,showCountdown:true,showMaps:false,showAlbum:true,album:["couple","lotus"],photos:[],opening:"template",sectionOrder:[...sectionKeys],showTimeline:false,timeline:[],showDress:false,dressNote:"",dressColors:[],showCalendar:false,music:"none",coverPhoto:null,gift:defaultGift(),contactEnabled:false,contactPhone:""});
export type Wedding = { bride: string; groom: string; date: string; greeting: string; story: string; ceremonies: Ceremony[]; details?: WeddingDetails };
export type Template = "do-son" | "trang-moc" | "ban-in" | "giay-hoa" | "vuon-hoa" | "dong-co" | "lua-son" | "suong-mai" | "da-tiec" | "bao-hy" | "buu-thiep" | "chuyen-minh" | AtelierId;
export const templates: { id: Template; name: string; description: string; cover: string; tones: string[]; modern?: "ribbon"|"arch"|"editorial"|"broadsheet"|"postcard"|"storybook"|"atelier"; style?:"Hiện đại"|"Tối giản"|"Lãng mạn" }[] = [
  { id: "lua-son", name: "Lụa Son", description: "Hiện đại · Đỏ rượu & lụa kem", cover: "/art/modern/studio-portrait.webp", tones: ["#672938","#C39570","#FAF3E9"], modern:"ribbon", style:"Hiện đại" },
  { id: "suong-mai", name: "Sương Mai", description: "Tối giản · Mộc xanh & ngà", cover: "/art/modern/studio-portrait.webp", tones: ["#415A4D","#9CA889","#FAF8F1"], modern:"arch", style:"Tối giản" },
  { id: "da-tiec", name: "Dạ Tiệc", description: "Hiện đại · Xanh đêm & ánh đồng", cover: "/art/modern/studio-portrait.webp", tones: ["#172E40","#D3A76B","#F4EEE5"], modern:"editorial", style:"Hiện đại" },
  { id: "do-son", name: "Đỏ Son", description: "Truyền thống · Áo dài đỏ", cover: "/art/covers/do-son.webp", tones: ["#84271f","#DDA244","#FFF2DC"] },
  { id: "giay-hoa", name: "Giấy Hoa", description: "Lãng mạn · Giấy xé & ảnh film", cover: "/art/covers/giay-hoa.webp", tones: ["#694737","#B99D80","#FAEEDB"] },
  { id: "vuon-hoa", name: "Vườn Hoa", description: "Minh họa · Hoa mẫu đơn", cover: "/art/covers/vuon-hoa.webp", tones: ["#5C6847","#DBA79B","#FFF4E6"] },
  { id: "dong-co", name: "Tháng Năm", description: "Điện ảnh · Thiên nhiên", cover: "/art/covers/dong-co.webp", tones: ["#193A31","#C8AD73","#F4EEDC"] },
  { id: "trang-moc", name: "Trắng Mộc", description: "Tối giản · Hoa rum trắng", cover: "/art/covers/trang-moc.webp", tones: ["#526A51","#BFCBB3","#F7F5ED"] },
  { id: "ban-in", name: "Bản In", description: "Tạp chí · Ảnh đen trắng", cover: "/art/covers/ban-in.webp", tones: ["#41362A","#BB956D","#F3E9D8"] },
  { id: "bao-hy", name: "Báo Hỷ", description: "Tạp chí · Bản tin ngày vui", cover: "/art/modern/studio-portrait.webp", tones: ["#3A3532","#94785B","#FAF6ED"], modern:"broadsheet", style:"Hiện đại" },
  { id: "buu-thiep", name: "Bưu Thiếp", description: "Vintage · Bưu thiếp và ảnh lưu niệm", cover: "/art/covers/dong-co.webp", tones: ["#495749","#8E735F","#F9F1E6"], modern:"postcard", style:"Lãng mạn" },
  { id: "chuyen-minh", name: "Chuyện Mình", description: "Minh họa · Cuốn truyện hai người", cover: "/art/cartoon/adventure-together.webp", tones: ["#684331","#BF7754","#FFF3DC"], modern:"storybook", style:"Lãng mạn" },
  ...atelierTemplates.map(t=>({id:t.id,name:t.name,description:t.description,cover:"/art/atelier/"+t.id+".svg",tones:[...t.tones],modern:"atelier" as const})),
];
export const demoWedding: Wedding = {
  bride: "Thanh Mai", groom: "Minh Quân", date: "2027-03-14",
  details:{...defaultDetails(),textMotion:weddingEntranceMotion(),loveStory:demoLoveStory,music:"binh-minh",showCalendar:true,showTimeline:true,timeline:[{time:"08:30",label:"Đón khách"},{time:"09:00",label:"Làm lễ"},{time:"11:00",label:"Dự tiệc"},{time:"12:30",label:"Chụp ảnh kỷ niệm"}],showDress:true,dressNote:"Gợi ý trang phục: thanh lịch, màu nhẹ nhàng. Sự có mặt của bạn là điều đáng quý nhất.",dressColors:["#f4efe5","#b58e71","#783c49"]},
  greeting: "Trân trọng kính mời bạn đến chung vui cùng gia đình trong ngày trọng đại của chúng mình.",
  story: "Một cuộc gặp tình cờ, một tình yêu giản dị. Sau những tháng năm cùng nhau, chúng mình chọn nắm tay và viết tiếp câu chuyện ấy.",
  ceremonies: [
    { side: "Nhà gái", time: "09:00", date: "2027-03-14", venue: "Tư gia nhà gái", address: "Thôn An Bình, xã Minh Hoà (minh hoạ)" },
    { side: "Nhà trai", time: "11:00", date: "2027-03-14", venue: "Tư gia nhà trai", address: "Thôn Bình An, xã Minh Hoà (minh hoạ)" },
  ],
};
export function formatDate(date: string) {
  const [y,m,d] = date.split("-");
  if (!y || !m || !d) return "Chưa chọn ngày";
  return `${d}.${m}.${y}`;
}
export function isTemplate(value: string | null): value is Template {
  return templates.some((item) => item.id === value);
}

export const isModern=(template:Template)=>!!templates.find(t=>t.id===template)?.modern;
export function dayInVietnam(date:string){const d=new Date(date+"T12:00:00+07:00");return Number.isNaN(d.getTime())?"":new Intl.DateTimeFormat("vi-VN",{weekday:"long",timeZone:"Asia/Ho_Chi_Minh"}).format(d)}

export function visibleCeremonies(w:Wedding){const side=w.details?.invitedSide;return side==="groom"?w.ceremonies.filter(c=>c.side==="Nhà trai"):side==="bride"?w.ceremonies.filter(c=>c.side==="Nhà gái"):w.ceremonies}
// Derive guest display from the stored two-ceremony profile. Do not return other-side addresses to guest loaders.
export function weddingForGuest(w:Wedding):Wedding{const ceremonies=visibleCeremonies(w);return {...w,...(w.details?.showStory===false?{story:"",details:{...w.details,loveStory:[]}}:{}),ceremonies,date:w.details?.invitedSide&&w.details.invitedSide!=="both"?ceremonies[0]?.date??w.date:w.date}}
