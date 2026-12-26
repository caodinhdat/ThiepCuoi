// Only official public song-page links, never playable asset URLs or embed code.
// No resolution, fetching, unwrapping of redirectors, or external player SDKs.
const encodeQuery=(s:string)=>encodeURIComponent(Array.from(s).map(c=>c.length===1&&/[\uD800-\uDFFF]/.test(c)?"�":c).join(""));
export const musicProviders=[
 {id:"youtube",label:"YouTube",home:"https://www.youtube.com",search:(q:string)=>"https://www.youtube.com/results?search_query="+encodeQuery(q)},
 {id:"youtube-music",label:"YouTube Music",home:"https://music.youtube.com",search:(q:string)=>"https://music.youtube.com/search?q="+encodeQuery(q)},
 {id:"spotify",label:"Spotify",home:"https://open.spotify.com",search:(q:string)=>"https://open.spotify.com/search/"+encodeQuery(q)},
 {id:"apple-music",label:"Apple Music",home:"https://music.apple.com/vn",search:(q:string)=>"https://music.apple.com/vn/search?term="+encodeQuery(q)},
 {id:"soundcloud",label:"SoundCloud",home:"https://soundcloud.com",search:(q:string)=>"https://soundcloud.com/search/sounds?q="+encodeQuery(q)},
 {id:"zing-mp3",label:"Zing MP3",home:"https://zingmp3.vn",search:(_q:string)=>"https://zingmp3.vn"},
 {id:"nhaccuatui",label:"NhacCuaTui",home:"https://www.nhaccuatui.com",search:(_q:string)=>"https://www.nhaccuatui.com"},
] as const;
export type MusicProvider=typeof musicProviders[number]["id"];
export type SongLink={url:string;title:string};
type CanonicalSong={provider:MusicProvider;url:string};
export const MUSIC_LINK_MAX=500, MUSIC_TITLE_MAX=100;
const videoId=/^[A-Za-z0-9_-]{11}$/;
const spotifyId=/^[A-Za-z0-9]{22}$/;
const numericId=/^\d{1,20}$/;
const slug=/^[A-Za-z0-9_-]{1,150}$/;
function onlyParam(u:URL,name:string){const values=u.searchParams.getAll(name);return values.length===1?values[0]:null}
// Validate percent escapes and forbid encoded path separators, controls and dot segments.
function publicPathPiece(piece:string){
 try{const decoded=decodeURIComponent(piece);return decoded.length<=150&&/^[\p{L}\p{N}\p{M}_.~'!&()+, -]+$/u.test(decoded)&&decoded!=="."&&decoded!==".."}
 catch{return false}
}
export function canonicalSongUrl(raw:unknown):CanonicalSong|null{
 if(typeof raw!=="string"||raw.length>MUSIC_LINK_MAX)return null;
 const value=raw.trim();if(!/^https:\/\//i.test(value)||/[\s\\\u0000-\u001f\u007f]/.test(value))return null;
 let u:URL;try{u=new URL(value)}catch{return null}
 if(u.protocol!=="https:"||u.username||u.password||u.port||u.pathname.includes("//")||/%(?:2f|5c|00|0a|0d)/i.test(u.pathname))return null;
 const host=u.hostname,parts=u.pathname.split("/").filter(Boolean);
 if(["www.youtube.com","youtube.com","m.youtube.com","youtu.be","music.youtube.com"].includes(host)){
  const short=host==="youtu.be",id=short&&parts.length===1?parts[0]:!short&&u.pathname==="/watch"?onlyParam(u,"v"):null;
  if(!id||!videoId.test(id))return null;
  const provider=host==="music.youtube.com"?"youtube-music":"youtube";
  return {provider,url:"https://"+(provider==="youtube-music"?"music.youtube.com":"www.youtube.com")+"/watch?v="+id};
 }
 if(host==="open.spotify.com"){
  const p=parts[0]?.match(/^intl-[a-z]{2}(?:-[a-z]{2})?$/i)?parts.slice(1):parts;
  if(p.length!==2||p[0]!=="track"||!spotifyId.test(p[1]))return null;
  return {provider:"spotify",url:"https://open.spotify.com/track/"+p[1]};
 }
 if(host==="music.apple.com"){
  const [region,kind,name,id]=parts;
  if(parts.length!==4||!/^[a-z]{2}$/i.test(region??"")||!publicPathPiece(name??"")||!numericId.test(id??""))return null;
  const prefix="https://music.apple.com/"+region.toLowerCase()+"/"+kind+"/"+name+"/"+id;
  if(kind==="song")return {provider:"apple-music",url:prefix};
  const track=onlyParam(u,"i");
  return kind==="album"&&track&&numericId.test(track)?{provider:"apple-music",url:prefix+"?i="+track}:null;
 }
 if(host==="soundcloud.com"||host==="www.soundcloud.com"){
  const reserved=["discover","search","you","upload","stream","settings","stations","charts","sets","pages","terms-of-use","premium","go","mobile","jobs","help","api","oauth","connect","download","people"];
  if(parts.length!==2||!parts.every(p=>slug.test(p))||reserved.includes(parts[0].toLowerCase())||parts[1]==="sets")return null;
  return {provider:"soundcloud",url:"https://soundcloud.com/"+parts.join("/")};
 }
 if(host==="zingmp3.vn"||host==="www.zingmp3.vn"){
  if(parts.length!==3||parts[0]!=="bai-hat"||!slug.test(parts[1])||!/^[A-Za-z0-9]{4,20}\.html$/.test(parts[2]))return null;
  return {provider:"zing-mp3",url:"https://zingmp3.vn/"+parts.join("/")};
 }
 if(host==="www.nhaccuatui.com"||host==="nhaccuatui.com"){
  if(parts.length!==2||parts[0]!=="bai-hat"||!/^[A-Za-z0-9_-]{1,150}\.[A-Za-z0-9]{4,40}\.html$/.test(parts[1]))return null;
  return {provider:"nhaccuatui",url:"https://www.nhaccuatui.com/"+parts.join("/")};
 }
 return null;
}
export function validSongTitle(value:unknown):value is string{
 return typeof value==="string"&&value.length<=MUSIC_TITLE_MAX&&value.trim().length>0&&!/[\u0000-\u001f\u007f]/.test(value);
}
export function parseSongLink(raw:unknown):SongLink|null|undefined{
 if(raw===undefined)return undefined;
 if(!raw||typeof raw!=="object"||Array.isArray(raw))return null;
 const r=raw as Record<string,unknown>;
 if(Object.keys(r).length!==2||!validSongTitle(r.title))return null;
 const song=canonicalSongUrl(r.url);
 return song?{url:song.url,title:r.title.trim()}:null;
}
export function musicProvider(value:MusicProvider){return musicProviders.find(p=>p.id===value)!}
