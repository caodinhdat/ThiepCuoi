import {isTemplate,type Template} from "./wedding";
const key="hy-studio-google-selection-v1",ttl=15*60*1000;
type Selection={template:Template;draft:boolean;expires:number};
type Store=Pick<Storage,"getItem"|"setItem"|"removeItem">;
// Only an allowlisted template key and transfer marker stay in same-tab storage.
// Actual draft remains in the existing local transfer storage; no redirect URL/state contains it.
export function rememberGoogleSelection(store:Store,template:string|null,draft:boolean,now=Date.now()){
 if(!isTemplate(template)){store.removeItem(key);return}
 store.setItem(key,JSON.stringify({template,draft,expires:now+ttl} satisfies Selection));
}
export function consumeGoogleSelection(store:Store,now=Date.now()){
 const value=store.getItem(key);store.removeItem(key);if(!value)return null;
 try{const raw=JSON.parse(value) as Partial<Selection>|null;
  if(!raw||typeof raw.template!=="string"||!isTemplate(raw.template)||typeof raw.draft!=="boolean"||typeof raw.expires!=="number"||raw.expires<=now||raw.expires>now+ttl+5000)return null;
  return {template:raw.template,draft:raw.draft};
 }catch{return null}
}
