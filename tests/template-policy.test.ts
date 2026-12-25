import {describe,it,expect} from "vitest";
import {defaultPolicies,parseTemplatePolicy,visiblePolicies,heroPolicies,canSelectTemplate,firstAllowedTemplate} from "../app/lib/template-policy";
import {guestViewer,type Viewer} from "../app/lib/access";
const free:Viewer={kind:"free",plan:"free",until:0},paid:Viewer={kind:"paid",plan:"couple",until:123};
describe("template catalog policy",()=>{
 it("matches nine known default templates and preserves pilot eligibility",()=>{
  const p=defaultPolicies();expect(p).toHaveLength(9);expect(p.every(x=>parseTemplatePolicy(x)!==null)).toBe(true);
  expect(p.every(x=>canSelectTemplate(x,free))).toBe(true);
  expect(heroPolicies(p).map(x=>x.id)).toEqual(["lua-son","suong-mai","da-tiec"]);
 });
 it("hides and orders templates, gates paid choices and falls back",()=>{
  const p=defaultPolicies().map(x=>x.id==="lua-son"?{...x,tier:"paid" as const}:x.id==="suong-mai"?{...x,visible:false}:x.id==="ban-in"?{...x,featured:true,sortOrder:0}:x);
  const premium=p.find(x=>x.id==="lua-son")!;
  expect(canSelectTemplate(premium,guestViewer)).toBe(false);expect(canSelectTemplate(premium,free)).toBe(false);expect(canSelectTemplate(premium,paid)).toBe(true);
  expect(visiblePolicies(p).some(x=>x.id==="suong-mai")).toBe(false);
  expect(heroPolicies(p).map(x=>x.id)).toEqual(["ban-in","lua-son","da-tiec"]);
  expect(firstAllowedTemplate(p,free)).toBe("ban-in");
 });
 it("rejects unknown IDs, extra fields, invalid enums and stale revision bounds",()=>{
  const p=defaultPolicies()[0];for(const bad of [{...p,id:"unknown"},{...p,tier:"admin"},{...p,visible:1},{...p,sortOrder:-1},{...p,sortOrder:101},{...p,revision:0},{...p,role:"admin"},{...p,sortOrder:NaN}])expect(parseTemplatePolicy(bad)).toBeNull();
 });
});
