/** Editorial story cards with bounded text and optional scoped photos. */
import {parseStoryPhoto,type StoryPhoto} from "./story-photo";
export const storySymbols = [{id:"spark",label:"Lần đầu gặp"},{id:"heart",label:"Yêu nhau"},{id:"journey",label:"Hành trình"},{id:"rings",label:"Cầu hôn"},{id:"flower",label:"Ngày chung đôi"}] as const;
export type StorySymbol=typeof storySymbols[number]["id"];
export type StoryMilestone={period:string;title:string;description:string;symbol:StorySymbol;photo?:StoryPhoto};
export const STORY_MAX=5;
export const STORY_LIMITS={period:30,title:60,description:160} as const;
const safeText=(value:unknown,max:number,min=1):value is string=>typeof value==="string"&&value.length<=max&&value.trim().length>=min&&!/[\u0000-\u001f\u007f]/.test(value);
export function isStorySymbol(value:unknown):value is StorySymbol{return storySymbols.some(s=>s.id===value)}
export function validStoryField(key:keyof typeof STORY_LIMITS,value:unknown):boolean{return safeText(value,STORY_LIMITS[key],key==="description"?0:1)}
export function parseLoveStory(raw:unknown):StoryMilestone[]|null {
 if(raw===undefined)return [];
 if(!Array.isArray(raw)||raw.length>STORY_MAX)return null;
 const result:StoryMilestone[]=[];
 for(const item of raw){
  if(!item||typeof item!=="object"||Array.isArray(item))return null;
  const {period,title,description,symbol,photo}=item as Record<string,unknown>;
  const parsedPhoto=parseStoryPhoto(photo);if(parsedPhoto===null)return null;
  if(!safeText(period,STORY_LIMITS.period)||!safeText(title,STORY_LIMITS.title)||!safeText(description,STORY_LIMITS.description,0)||!isStorySymbol(symbol))return null;
  result.push({period:period.trim(),title:title.trim(),description:description.trim(),symbol,...(parsedPhoto?{photo:parsedPhoto}:{})});
 }
 return result;
}
export const demoLoveStory:StoryMilestone[]=[
 {period:"Mùa thu · 2020",title:"Lần đầu gặp gỡ",description:"Một chiều tình cờ, một cuộc trò chuyện tưởng như rất đỗi bình thường.",symbol:"spark"},
 {period:"14.02.2021",title:"Bắt đầu yêu nhau",description:"Từ những buổi cà phê đến những chuyến đi xa, chúng mình học cách đi cùng nhau.",symbol:"heart"},
 {period:"Tháng 9 · 2026",title:"Một lời hẹn trọn đời",description:"Một lời cầu hôn giản dị, nhưng là khoảnh khắc chúng mình chẳng bao giờ quên.",symbol:"rings"}
];
