export type Ceremony = { side: string; time: string; date: string; venue: string; address: string };
export const albumArt = [{id:"couple",src:"/art/couple.svg",name:"Minh hoạ uyên ương"},{id:"lotus",src:"/art/lotus.svg",name:"Hoa sen & thiệp"},{id:"giay-hoa",src:"/art/covers/giay-hoa.webp",name:"Ảnh film minh hoạ"},{id:"dong-co",src:"/art/covers/dong-co.webp",name:"Cánh đồng minh hoạ"},{id:"ban-in",src:"/art/covers/ban-in.webp",name:"Ảnh đen trắng minh hoạ"}] as const;
export type AlbumId=typeof albumArt[number]["id"];
export type WeddingDetails={groomParents:string;brideParents:string;showStory:boolean;showCountdown:boolean;showMaps:boolean;showAlbum:boolean;album:AlbumId[];photos:string[]};
export const defaultDetails=():WeddingDetails=>({groomParents:"",brideParents:"",showStory:true,showCountdown:true,showMaps:false,showAlbum:true,album:["couple","lotus"],photos:[]});
export type Wedding = { bride: string; groom: string; date: string; greeting: string; story: string; ceremonies: [Ceremony, Ceremony]; details?: WeddingDetails };
export type Template = "do-son" | "trang-moc" | "ban-in" | "giay-hoa" | "vuon-hoa" | "dong-co";
export const templates: { id: Template; name: string; description: string; cover: string; tones: string[] }[] = [
  { id: "do-son", name: "Đỏ Son", description: "Truyền thống · Áo dài đỏ", cover: "/art/covers/do-son.webp", tones: ["#84271f","#DDA244","#FFF2DC"] },
  { id: "giay-hoa", name: "Giấy Hoa", description: "Lãng mạn · Giấy xé & ảnh film", cover: "/art/covers/giay-hoa.webp", tones: ["#694737","#B99D80","#FAEEDB"] },
  { id: "vuon-hoa", name: "Vườn Hoa", description: "Minh họa · Hoa mẫu đơn", cover: "/art/covers/vuon-hoa.webp", tones: ["#5C6847","#DBA79B","#FFF4E6"] },
  { id: "dong-co", name: "Tháng Năm", description: "Điện ảnh · Thiên nhiên", cover: "/art/covers/dong-co.webp", tones: ["#193A31","#C8AD73","#F4EEDC"] },
  { id: "trang-moc", name: "Trắng Mộc", description: "Tối giản · Hoa rum trắng", cover: "/art/covers/trang-moc.webp", tones: ["#526A51","#BFCBB3","#F7F5ED"] },
  { id: "ban-in", name: "Bản In", description: "Tạp chí · Ảnh đen trắng", cover: "/art/covers/ban-in.webp", tones: ["#41362A","#BB956D","#F3E9D8"] },
];
export const demoWedding: Wedding = {
  bride: "Thanh Mai", groom: "Minh Quân", date: "2027-03-14",
  details:defaultDetails(),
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
