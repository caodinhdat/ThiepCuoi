import {useEffect,useRef,useState} from "react";
import {musicTrack,type MusicId} from "../lib/music";
const AUDIO_EVENT="hy-studio-music-play";
export function useMusicPlayer(id:MusicId){
 const track=musicTrack(id),audio=useRef<HTMLAudioElement>(null),[playing,setPlaying]=useState(false),[error,setError]=useState(false);
 useEffect(()=>{const element=audio.current;setPlaying(false);setError(false);return()=>{if(element&&!element.paused)element.pause()}},[id]);
 useEffect(()=>{const pauseOther=(event:Event)=>{if((event as CustomEvent).detail!==audio.current&&audio.current&&!audio.current.paused)audio.current.pause()};window.addEventListener(AUDIO_EVENT,pauseOther);return()=>window.removeEventListener(AUDIO_EVENT,pauseOther)},[]);
 const play=()=>{
   const element=audio.current;if(!element||!track)return;
   setError(false);
   window.dispatchEvent(new CustomEvent(AUDIO_EVENT,{detail:element}));
   try{const result=element.play();result?.catch(()=>{if(audio.current===element&&element.paused){setError(true);setPlaying(false)}})}catch{setError(true)}
 };
 const pause=()=>{if(audio.current&&!audio.current.paused)audio.current.pause()};
 const toggle=()=>audio.current?.paused?play():pause();
 const media=track?<audio key={id} ref={audio} src={track.src} preload="none" loop onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)} onError={()=>{setError(true);setPlaying(false)}}/>:null;
 return {track,playing,error,play,pause,toggle,media};
}
export function MusicButton({player,editor=false}:{player:ReturnType<typeof useMusicPlayer>;editor?:boolean}){
 if(!player.track)return null;
 return <div className={editor?"music-sample":"invite-music"}>{editor&&<span>{player.track.title}</span>}<button className="music-toggle" type="button" aria-pressed={player.playing} onClick={player.toggle}><span aria-hidden="true">{player.playing?"Ⅱ":"♫"}</span><span>{player.playing?editor?"Dừng nghe":"Tắt nhạc":editor?"Nghe thử":"Bật nhạc"}</span></button>{player.error&&<small role="status">Không phát được nhạc. Hãy thử lại.</small>}</div>
}
