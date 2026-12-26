import {StoryPhoto} from "./StoryPhoto";
import {storySymbols, type StorySymbol, type StoryMilestone} from "../lib/love-story";
import "./love-story.css";

/** Simple original line-art motifs, entirely local and decorative. */
export function StoryMark({symbol}:{symbol:StorySymbol}) {
 return <svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round">
 {symbol==="spark"&&<><path d="M24 6c0 11-5 16-16 16 11 0 16 5 16 16 0-11 5-16 16-16-11 0-16-5-16-16Z"/><path d="M36 5v8m-4-4h8M9 34v8m-4-4h8"/></>}
 {symbol==="heart"&&<><path d="M24 38C13 28 6 23 8 15c2-8 12-10 16-2 4-8 14-6 16 2 2 8-5 13-16 23Z"/><path d="M12 18c0-4 2-6 6-6"/></>}
 {symbol==="journey"&&<><path d="m7 35 11-16 7 9 7-12 9 19M5 37h38"/><circle cx="13" cy="10" r="4"/><path d="M31 8h8m-4-4v8"/></>}
 {symbol==="rings"&&<><ellipse cx="18" cy="29" rx="10" ry="10"/><ellipse cx="30" cy="29" rx="10" ry="10"/><path d="m24 4 7 6-7 9-7-9 7-6Zm-7 6h14M38 5v8m-4-4h8"/></>}
 {symbol==="flower"&&<><path d="M24 24c-15-17-23 6-9 8-7 13 14 17 15 1 14 6 23-13 5-15 4-16-15-17-17-3-12-6-17 7-6 12"/><circle cx="24" cy="24" r="4"/><path d="M8 41h32"/></>}
 </svg>;
}

export function LoveStory({story,milestones=[],slug}:{story:string;milestones?:StoryMilestone[];slug?:string}) {
 return <section className="invite-section story-section love-story-section">
  <p className="invite-overline">CHUYỆN CHÚNG MÌNH</p>
  <h2>Một đời thương nhau</h2>
  <div className="love-story-flourish" aria-hidden="true"><i/><span>❧</span><i/></div>
  {story&&<p className="love-story-intro">{story}</p>}
  {!!milestones.length&&<ol className="love-story-journey" aria-label="Hành trình yêu của hai bạn">
   {milestones.map((m,i)=><li key={i} className="love-story-chapter">
    <div className="love-story-medallion"><StoryMark symbol={m.symbol}/></div>
    <div className="love-story-copy"><p className="love-story-period">{m.period}</p><h3>{m.title}</h3>{m.description&&<p className="love-story-description">{m.description}</p>}{m.photo&&<StoryPhoto photo={m.photo} slug={slug}/>}</div>
   </li>)}
  </ol>}
  <div className="love-story-closing" aria-hidden="true"><i/><span>♥</span><i/></div>
 </section>;
}
