import {useEffect,type RefObject} from "react";
import {motionKeys,parseTextMotion,type MotionKey,type MotionSection,type TextMotion,type TextMotionRule} from "../lib/text-motion";

// Only static, presentational text is animated. Never select form fields, actions,
// QR details, links, countdown digits, live announcements or gallery controls.
const targets:Record<MotionSection,{root:string;title:string;body:string}>={
 opening:{root:".opening-stage",title:".opening-paper h1",body:".opening-label,.entry-art-eyebrow,.opening-date,.opening-guest,.opening-text"},
 cover:{root:"article.invitation > header",title:".couple-names",body:".art-kicker,.cover-date,.modern-eyebrow,.modern-kicker,.hero-date,.hero-guest,.modern-caption,.premium-date,.premium-micro,.premium-byline,.news-masthead,.news-subhead,.news-headline,.storybook-chapter"},
 welcome:{root:".welcome-section",title:"h2",body:".invite-overline,.personal-greeting,:scope > p,.family-grid p,.family-grid strong"},
 song:{root:".song-dedication",title:"h2",body:".invite-overline,.song-dedication-title"},
 couple:{root:".couple-notes-section",title:"h2,h3",body:".invite-overline,.couple-note-label,.couple-note-quote"},
 countdown:{root:".date-section",title:"h2",body:".invite-overline"},
 story:{root:".love-story-section",title:"h2,h3",body:".invite-overline,.love-story-intro,.love-story-period,.love-story-description,.story-photo figcaption"},
 events:{root:".events-section",title:"h2,h3",body:".invite-overline,.ceremony-title,.ceremony-date,.ceremony-card > p"},
 album:{root:".gallery-section",title:"h2",body:".invite-overline,.gallery-caption"},
 timeline:{root:".timeline-section",title:"h2",body:".invite-overline,.timeline-time,.wedding-timeline strong"},
 dress:{root:".dress-section",title:"h2",body:"p,.dress-swatches small"},
 rsvp:{root:".rsvp-section",title:"h2",body:""},
 wishbook:{root:".wishbook-section",title:"h2",body:":scope > p"},
 gift:{root:".gift-section",title:"h2",body:":scope > .invite-overline,:scope > p:not(.gift-warning):not(.gift-disclaimer)"},
 footer:{root:".invite-footer",title:"h2",body:".personal-thanks"}
};
export function reducedTextMotion(){return typeof window==="undefined"||typeof window.matchMedia!=="function"||window.matchMedia("(prefers-reduced-motion: reduce)").matches}
export function playTextMotion(el:HTMLElement,rule:TextMotionRule):Animation|undefined{
 if(reducedTextMotion()||typeof el.animate!=="function")return;
 // Individual translate/scale avoid replacing layout transforms. Text remains
 // partially visible during the entrance, with no hidden pre-scroll state.
 const from:Keyframe={opacity:0.22},to:Keyframe={opacity:1};
 switch(rule.effect){
  case "rise":from.translate="0 28px";to.translate="0 0";break;
  case "left":from.translate="-12px 0";to.translate="0 0";break;
  case "right":from.translate="12px 0";to.translate="0 0";break;
  case "zoom":from.scale="0.94";to.scale="1";break;
  case "reveal":from.clipPath="inset(0 72% 0 0)";to.clipPath="inset(0 0 0 0)";break;
 }
 try{return el.animate([from,to],{duration:rule.duration,delay:rule.delay,easing:"cubic-bezier(.22,.61,.36,1)",fill:"backwards",iterations:1})}catch{return undefined}
}
export function motionElements(root:HTMLElement,key:MotionKey):HTMLElement[]{
 const [section,group]=key.split(":") as [MotionSection,"title"|"body"];
 const spec=targets[section];if(!spec?.[group])return [];
 return Array.from(root.querySelectorAll<HTMLElement>(spec.root)).flatMap(node=>Array.from(node.querySelectorAll<HTMLElement>(spec[group])))
  .filter(el=>!el.closest("button,a,input,select,textarea,.album-lightbox,[role=status],[role=alert],[aria-live],[hidden],[aria-hidden=true]")&&!el.querySelector("button,a,input,select,textarea")&&!!el.textContent?.trim());
}
export function useInvitationTextMotion(root:RefObject<HTMLDivElement|null>,value:TextMotion|undefined,enabled:boolean,structure:string){
 useEffect(()=>{
  const node=root.current,config=parseTextMotion(value);
  if(!enabled||!node||!config||!Object.keys(config).length||typeof IntersectionObserver==="undefined"||typeof window.matchMedia!=="function")return;
  const media=window.matchMedia("(prefers-reduced-motion: reduce)");
  const active=new Set<Animation>();let observer:IntersectionObserver|undefined;
  const cancel=()=>{observer?.disconnect();for(const animation of active)animation.cancel();active.clear()};
  const setup=()=>{
   cancel();if(media.matches)return;
   const rules=new Map<HTMLElement,TextMotionRule>();
   for(const key of motionKeys){const rule=config[key];if(rule)for(const el of motionElements(node,key))rules.set(el,rule)}
   observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
     const el=entry.target as HTMLElement,rule=rules.get(el);
     if(!entry.isIntersecting||!rule)continue;
     observer?.unobserve(el);
     // Enter once per visit. Skip focused text and ensure the guest can read
     // immediately if their system requests reduced motion.
     if(el.contains(document.activeElement)&&el.matches(":focus-visible")&&el.matches("a,button,input,select,textarea"))continue;
     const animation=playTextMotion(el,rule);if(animation){active.add(animation);animation.onfinish=()=>active.delete(animation);animation.oncancel=()=>active.delete(animation)}
    }
   },{threshold:0.12});
   for(const el of rules.keys())observer.observe(el);
  };
  setup();media.addEventListener?.("change",setup);
  // Keyboard focus always wins over any ornamental animation.
  const focus=(event:FocusEvent)=>{if((event.target as HTMLElement)?.matches?.(":focus-visible")){for(const animation of active)animation.cancel();active.clear()}};
  node.addEventListener("focusin",focus);
  return()=>{cancel();media.removeEventListener?.("change",setup);node.removeEventListener("focusin",focus)};
 },[root,value,enabled,structure]);
}
