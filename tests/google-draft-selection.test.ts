import {expect,it} from "vitest";
import {consumeGoogleSelection,rememberGoogleSelection} from "../app/lib/google-draft-selection";
const store=()=>{const m=new Map<string,string>();return {getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v)},removeItem:(k:string)=>{m.delete(k)},m}};
it("preserves approved template and local transfer marker across sign-in and consumes once",()=>{
 const s=store();rememberGoogleSelection(s,"lua-son",true,1000);
 expect([...s.m.values()].join()).not.toMatch(/https:|guest|party/);expect(consumeGoogleSelection(s,2000)).toEqual({template:"lua-son",draft:true});expect(consumeGoogleSelection(s,2000)).toBeNull();
});
it("drops expired, invalid or arbitrary redirect inputs",()=>{
 const s=store();rememberGoogleSelection(s,"lua-son",false,1000);expect(consumeGoogleSelection(s,1_000_000)).toBeNull();
 rememberGoogleSelection(s,"https://evil.test",true,1000);expect(consumeGoogleSelection(s,1000)).toBeNull();
 rememberGoogleSelection(s,"lua-son",false,1000);const k=[...s.m.keys()][0];s.setItem(k,JSON.stringify({template:"../../evil",draft:true,expires:1000+1000}));expect(consumeGoogleSelection(s,1000)).toBeNull();
});
