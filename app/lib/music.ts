export const musicTracks=[
 {id:"binh-minh",title:"Bình minh",description:"Piano ấm áp · nhẹ nhàng",mood:"Nhẹ nhàng",duration:27,src:"/music/binh-minh.mp3"},
 {id:"hen-uoc",title:"Hẹn ước",description:"Giai điệu dây gảy · lãng mạn",mood:"Lãng mạn",duration:23,src:"/music/hen-uoc.mp3"},
 {id:"thu-gui-nhau",title:"Thư gửi nhau",description:"Piano trầm ấm · tự sự",mood:"Lãng mạn",duration:33,src:"/music/thu-gui-nhau.mp3"},
 {id:"vuon-som",title:"Vườn sớm",description:"Dây gảy và âm nền · trong trẻo",mood:"Nhẹ nhàng",duration:25,src:"/music/vuon-som.mp3"},
 {id:"ngay-chung-doi",title:"Ngày chung đôi",description:"Dây gảy tươi sáng · vui vẻ",mood:"Tươi vui",duration:28,src:"/music/ngay-chung-doi.mp3"},
 {id:"anh-den-vang",title:"Ánh đèn vàng",description:"Piano và âm nền · thanh lịch",mood:"Thanh lịch",duration:32,src:"/music/anh-den-vang.mp3"},
] as const;
export type MusicId="none"|typeof musicTracks[number]["id"];
export function isMusicId(value:unknown):value is MusicId{return value==="none"||musicTracks.some(t=>t.id===value)}
export function musicTrack(value:unknown){return musicTracks.find(t=>t.id===value)}
export const musicMoods=["Tất cả","Nhẹ nhàng","Lãng mạn","Tươi vui","Thanh lịch"] as const;
export type MusicMood=typeof musicMoods[number];
const searchable=(s:string)=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").trim();
export function filterMusic(query:string,mood:MusicMood){const q=searchable(query);return musicTracks.filter(t=>(mood==="Tất cả"||t.mood===mood)&&searchable(t.title+" "+t.description+" "+t.mood).includes(q))}
