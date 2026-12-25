export const musicTracks=[
 {id:"binh-minh",title:"Bình minh",description:"Piano ấm áp · nhẹ nhàng",src:"/music/binh-minh.mp3"},
 {id:"hen-uoc",title:"Hẹn ước",description:"Giai điệu dây gảy · lãng mạn",src:"/music/hen-uoc.mp3"},
] as const;
export type MusicId="none"|typeof musicTracks[number]["id"];
export function isMusicId(value:unknown):value is MusicId{return value==="none"||musicTracks.some(t=>t.id===value)}
export function musicTrack(value:unknown){return musicTracks.find(t=>t.id===value)}
