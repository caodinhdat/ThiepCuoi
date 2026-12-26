import {useEffect,useRef,useState} from "react";
import {musicTrack,type MusicId} from "../lib/music";
import {parseBackgroundAudio,type BackgroundAudio} from "../lib/background-audio";
const AUDIO_EVENT="hy-studio-music-play";
export function useMusicPlayer(id:MusicId,background?:BackgroundAudio){
 const custom=parseBackgroundAudio(background);
 const track=custom?{title:custom.title,src:custom.url}:musicTrack(id);
 const src=track?.src,external=!!src&&src.startsWith("https://"),audio=useRef<HTMLAudioElement>(null),[playing,setPlaying]=useState(false),[error,setError]=useState(false);
 useEffect(()=>{const element=audio.current;setPlaying(false);setError(false);return()=>{if(element&&!element.paused)element.pause()}},[src]);
 useEffect(()=>{const pauseOther=(event:Event)=>{if((event as CustomEvent).detail!==audio.current&&audio.current&&!audio.current.paused)audio.current.pause()};window.addEventListener(AUDIO_EVENT,pauseOther);return()=>window.removeEventListener(AUDIO_EVENT,pauseOther)},[]);
 const play=()=>{
   const element=audio.current;if(!element||!track)return;
   setError(false);
   window.dispatchEvent(new CustomEvent(AUDIO_EVENT,{detail:element}));
   // For external audio, not even a media request is made before explicit play.
   if(external&&element.getAttribute("src")!==src)element.src=track.src;
   try{const result=element.play();result?.catch(()=>{if(audio.current===element&&element.paused){setError(true);setPlaying(false)}})}catch{setError(true)}
 };
 const pause=()=>{if(audio.current&&!audio.current.paused)audio.current.pause()};
 const toggle=()=>audio.current?.paused?play():pause();
 const media=track?<audio key={src} ref={audio} src={external?undefined:src} crossOrigin={external?"anonymous":undefined} preload="none" loop onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)} onError={()=>{setError(true);setPlaying(false)}}/>:null;
 return {track,external,playing,error,play,pause,toggle,media};
}
export function MusicButton({player,editor=false}:{player:ReturnType<typeof useMusicPlayer>;editor?:boolean}){
 if(!player.track)return null;
 return <div className={editor?"music-sample":"invite-music"}>{editor&&<span>{player.track.title}</span>}<button className="music-toggle" type="button" aria-pressed={player.playing} onClick={player.toggle}><span aria-hidden="true">{player.playing?"Ⅱ":"♫"}</span><span>{player.playing?editor?"Dừng nghe":"Tắt nhạc":editor?"Nghe thử":"Bật nhạc"}</span></button>{player.external&&!editor&&!player.playing&&<small>Nhạc từ nguồn bên ngoài</small>}{player.error&&<small role="status">Không phát được nhạc. Bạn vẫn có thể xem thiệp bình thường.</small>}</div>
}
