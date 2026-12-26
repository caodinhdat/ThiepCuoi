import {canonicalSongUrl,musicProvider,parseSongLink,type SongLink} from "../lib/music-link";
import "./music-v34.css";
export function SongLinkSection({song,onOpen}:{song?:SongLink;onOpen:()=>void}){
 const link=parseSongLink(song),canonical=link&&canonicalSongUrl(link.url);
 if(!link||!canonical)return null;
 return <section className="invite-section song-dedication" aria-label="Bài hát của chúng mình">
 <span className="song-dedication-icon" aria-hidden="true">♫</span>
 <p className="invite-overline">MỘT GIAI ĐIỆU · MỘT KỶ NIỆM</p><h2>Bài hát của chúng mình</h2>
 <p className="song-dedication-title">{link.title}</p>
 <a className="song-dedication-link" href={canonical.url} target="_blank" rel="noopener noreferrer" onClick={onOpen}>Nghe trên {musicProvider(canonical.provider).label} <span aria-hidden="true">↗</span></a>
 <small>Mở nền tảng nghe nhạc trong tab mới.</small>
 </section>
}
