import {useId,useState} from "react";
import {filterMusic,musicMoods,musicTrack,musicTracks,type MusicId,type MusicMood} from "../lib/music";
import {canonicalSongUrl,musicProvider,musicProviders,MUSIC_LINK_MAX,MUSIC_TITLE_MAX,parseSongLink,type MusicProvider,type SongLink} from "../lib/music-link";
import {MusicButton,useMusicPlayer} from "./MusicPlayer";
import "./music-v34.css";

export function MusicLibraryEditor({selected,song,onMusic,onSong,player}:{selected:MusicId;song?:SongLink;onMusic:(id:MusicId)=>void;onSong:(song:SongLink|undefined)=>void;player:ReturnType<typeof useMusicPlayer>}){
 const id=useId(),[query,setQuery]=useState(""),[mood,setMood]=useState<MusicMood>("Tất cả"),[platform,setPlatform]=useState<MusicProvider>("youtube-music"),[songQuery,setSongQuery]=useState(""),[url,setUrl]=useState(song?.url??""),[title,setTitle]=useState(song?.title??""),[notice,setNotice]=useState(""),[error,setError]=useState("");
 const tracks=filterMusic(query,mood),current=musicTrack(selected),parsed=canonicalSongUrl(url),provider=musicProvider(platform);
 const searchOnHome=platform==="zing-mp3"||platform==="nhaccuatui";
 const stored=!!song&&parseSongLink({url,title})?.url===song.url&&title.trim()===song.title;
 function attach(){
  const parsedLink=parseSongLink({url,title:title.trim()||"Bài hát của chúng mình"});
  if(!parsedLink){setError("Hãy dán link bài hát công khai từ nền tảng được hỗ trợ. Không dùng link rút gọn chuyển hướng, file MP3 hoặc mã nhúng.");setNotice("");return}
  onSong(parsedLink);setUrl(parsedLink.url);setTitle(parsedLink.title);setError("");setNotice("Đã gắn bài hát vào bản nháp. Hãy lưu và xuất bản để khách nhìn thấy.");
 }
 function remove(){onSong(undefined);setUrl("");setTitle("");setError("");setNotice("Đã bỏ liên kết bài hát.")}
 return <>
 <section className="music-catalog-panel" aria-label="Kho nhạc nền">
 <div className="music-panel-header"><div><span className="music-eyebrow">PHÁT TRÊN THIỆP</span><h3>Kho nhạc Hỷ Studio</h3></div><span className="music-count">{musicTracks.length} bản gốc</span></div>
 <p className="editor-hint">Nhạc không lời, do Hỷ Studio tạo riêng cho thiệp. Khách tự bật hoặc mở thiệp cùng nhạc, không tự phát khi truy cập.</p>
 <label htmlFor={id+"-search"}>Tìm trong kho nhạc nền</label><input id={id+"-search"} type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Ví dụ: piano, lãng mạn…" maxLength={80}/>
 <div className="music-filter-row" aria-label="Phong cách nhạc nền">{musicMoods.map(m=><button key={m} type="button" aria-pressed={m===mood} onClick={()=>setMood(m)}>{m}</button>)}</div>
 {player.media}
 <div className="music-now-playing"><div><small>NHẠC ĐANG CHỌN</small><strong>{current?.title??"Không nhạc"}</strong>{current&&<span>{current.description}</span>}</div><MusicButton player={player} editor/></div>
 <div className="music-library">
  <label className="music-choice"><input type="radio" name={id+"-music"} checked={selected==="none"} onChange={()=>onMusic("none")}/><span><strong>Không nhạc</strong><small>Không phát nhạc nền ngay trên thiệp.</small></span></label>
  {tracks.map(t=><label className="music-choice" key={t.id}><input type="radio" name={id+"-music"} checked={selected===t.id} onChange={()=>onMusic(t.id)}/><span className="music-track-icon" aria-hidden="true">♫</span><span className="music-track-description"><strong>{t.title}</strong><small>{t.description}</small></span><span className="music-track-duration">0:{String(t.duration).padStart(2,"0")}</span></label>)}
  {!tracks.length&&<p role="status">Không tìm thấy bản phù hợp. Hãy đổi từ khóa hoặc phong cách.</p>}
 </div>
 </section>
 <section className="music-link-panel" aria-label="Bài hát yêu thích từ nền tảng">
 <div className="music-panel-header"><div><span className="music-eyebrow">NGHE TRÊN NỀN TẢNG</span><h3>Bài hát của hai bạn</h3></div><span className="music-count">{song?"Đã gắn":"Tuỳ chọn"}</span></div>
 <p className="editor-hint">Chọn bài hát yêu thích từ kho nhạc của nền tảng. Khi khách bấm vào bài hát, nền tảng chính thức sẽ mở ở tab mới. Không sử dụng bài hát đó làm nhạc nền trực tiếp.</p>
 <label htmlFor={id+"-platform"}>Nền tảng tìm kiếm</label><select id={id+"-platform"} value={platform} onChange={e=>setPlatform(e.target.value as MusicProvider)}>{musicProviders.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}</select>
 {!searchOnHome&&<label htmlFor={id+"-platform-query"}>Tìm tên bài hát hoặc ca sĩ</label>}<div className="music-search-platform">{!searchOnHome&&<input id={id+"-platform-query"} value={songQuery} onChange={e=>setSongQuery(e.target.value)} placeholder="Ví dụ: tên bài hát yêu thích" maxLength={80}/>}<a className="outline-button" target="_blank" rel="noopener noreferrer" href={!searchOnHome&&songQuery.trim()?provider.search(songQuery.trim()):provider.home} onClick={()=>player.pause()}>{platform==="zing-mp3"||platform==="nhaccuatui"?"Mở "+provider.label:"Tìm trên "+provider.label} ↗</a></div>
 <p className="editor-hint">Trên nền tảng, chọn Chia sẻ / Sao chép liên kết rồi dán link bài hát công khai bên dưới. Không cần kết nối tài khoản ở Hỷ Studio.</p>
 <label htmlFor="field-music-link">Link bài hát</label><input id="field-music-link" type="url" inputMode="url" value={url} maxLength={MUSIC_LINK_MAX} placeholder="https://…" autoComplete="off" aria-invalid={!!error} onChange={e=>{setUrl(e.target.value);setError("");setNotice("")}}/>
 {url&&parsed&&<p className="song-link-validated">✓ Nhận diện {musicProvider(parsed.provider).label} · Link đúng định dạng</p>}
 <label htmlFor={id+"-title"}>Tên bài hát hiển thị trên thiệp</label><input id={id+"-title"} value={title} maxLength={MUSIC_TITLE_MAX} onChange={e=>{setTitle(e.target.value);setError("");setNotice("")}} placeholder="Bài hát của chúng mình"/>
 {error&&<p role="alert" className="form-error">{error}</p>}
 <div className="music-link-actions"><button type="button" className="primary-button" onClick={attach} disabled={!url.trim()||stored}>{stored?"Đã gắn bài hát":song?"Cập nhật bài hát":"Gắn bài hát vào thiệp"}</button>{song&&<button type="button" className="outline-button" onClick={remove}>Bỏ liên kết</button>}</div>
 {song&&<div className="song-link-saved"><strong>{song.title}</strong><a target="_blank" rel="noopener noreferrer" href={canonicalSongUrl(song.url)?.url} onClick={()=>player.pause()}>Mở thử bài hát đã gắn ↗</a></div>}
 <p aria-live="polite" className="music-link-status">{notice}</p>
 <p className="editor-hint">Chỉ kiểm tra định dạng URL, không xác minh bài hát còn phát được. Bạn nên mở thử link công khai trước khi xuất bản.</p>
 </section>
 </>
}
