// Direct audio links are not streaming-platform page URLs. No server-side
// fetch, extraction, metadata request, redirect resolution or proxy.
import {musicTracks} from "./music";
import {validSongTitle, MUSIC_LINK_MAX} from "./music-link";
export type BackgroundAudio={url:string;title:string;authorized:true};
const localOrigin="https://thiepcuoi.caodat2210.workers.dev";
const knownPath=(path:string)=>musicTracks.some(t=>t.src===path);
// Restrict to public HTTPS file-shaped paths (no credentials, private tokens,
// signed URLs, IP literals, local names, traversal, query strings or fragments).
export function canonicalBackgroundUrl(raw:unknown):string|null{
 if(typeof raw!=="string"||raw.length>MUSIC_LINK_MAX)return null;
 const value=raw.trim();
 if(knownPath(value))return value;
 if(!/^https:\/\//i.test(value)||/[\s\\%?#\u0000-\u001f\u007f]/.test(value)||/(?:^|\/)\.{1,2}(?:\/|$)/.test(value))return null;
 let u:URL;try{u=new URL(value)}catch{return null}
 if(u.protocol!=="https:"||u.username||u.password||u.port||u.search||u.hash)return null;
 if(u.origin===localOrigin)return knownPath(u.pathname)?u.pathname:null;
 const host=u.hostname;
 if(!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host)||/(?:^|\.)(?:localhost|local|internal|lan|home|test|invalid|onion|example|arpa)$/.test(host))return null;
 // Do not accept or infer audio assets from streaming providers.
 if(/(?:^|\.)(?:youtube\.com|youtu\.be|googlevideo\.com|spotify\.com|scdn\.co|apple\.com|mzstatic\.com|soundcloud\.com|sndcdn\.com|zingmp3\.vn|zmdcdn\.me|nhaccuatui\.com|nct\.vn)$/.test(host))return null;
 if(!/^\/(?:[A-Za-z0-9._~-]+\/)*[A-Za-z0-9._~-]+\.(?:mp3|m4a|ogg|oga|wav)$/i.test(u.pathname))return null;
 return u.href;
}
export function parseBackgroundAudio(raw:unknown):BackgroundAudio|null|undefined{
 if(raw===undefined)return undefined;
 if(!raw||typeof raw!=="object"||Array.isArray(raw))return null;
 const r=raw as Record<string,unknown>;
 if(Object.keys(r).length!==3||r.authorized!==true||!validSongTitle(r.title))return null;
 const url=canonicalBackgroundUrl(r.url);
 return url?{url,title:r.title.trim(),authorized:true}:null;
}
