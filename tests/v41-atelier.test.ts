import {describe,it,expect} from "vitest";
import {existsSync,readFileSync} from "node:fs";
import {atelierTemplates} from "../app/lib/atelier-templates";
import {templates} from "../app/lib/wedding";
import {initialDraft,parseDraft} from "../app/lib/lifecycle";
import {defaultPolicies,catalogMatches,categoryMatches,parseTemplatePolicy} from "../app/lib/template-policy";
import {shareCardImage} from "../app/lib/share-card";
import {createHash} from "node:crypto";
describe("V41 template expansion",()=>{
 it("has 30 unique renderer IDs, 18 original art backgrounds, 10 arrangements and JPEG sharing",()=>{
  expect(templates).toHaveLength(30);expect(new Set(templates.map(t=>t.id)).size).toBe(30);
  expect(new Set(atelierTemplates.map(t=>t.layout)).size).toBe(10);expect(atelierTemplates).toHaveLength(18);
  const hashes=new Set<string>();
  for(const t of atelierTemplates){const cover="public/art/atelier/"+t.id+".svg",jpg="public"+shareCardImage(t.id);expect(existsSync(cover)).toBe(true);expect(existsSync(jpg)).toBe(true);const svg=readFileSync(cover,"utf8");expect(svg).not.toMatch(/<script|<foreignObject|<image\b/);hashes.add(createHash("sha256").update(svg).digest("hex"));expect(readFileSync(jpg).subarray(0,2).toString("hex")).toBe("ffd8");const parsed=parseDraft({...initialDraft(),template:t.id});expect(parsed?.template).toBe(t.id);expect(parsed?.wedding.groom).toBe("Minh Quân")}
  expect(hashes.size).toBe(18);
 });
 it("supports new category and accent-insensitive searches without weakening policy validation",()=>{
  const p=defaultPolicies().find(x=>x.id==="lam-ngoc")!;expect(catalogMatches(p,"lam ngoc")).toBe(true);expect(categoryMatches(p,"luxury")).toBe(true);expect(parseTemplatePolicy({...p,category:"luxury"})).not.toBeNull();expect(parseTemplatePolicy({...p,id:"external"})).toBeNull();
 });
});
