import {describe,expect,it} from "vitest";
import {initialDraft} from "../app/lib/lifecycle";
import {preflightIssues} from "../app/lib/preflight";
import {publicShareCard} from "../app/lib/share-card";
describe("Hỷ Check V15",()=>{
 it("flags placeholders without hard blocking existing sample workflow",()=>{
  const issues=preflightIssues(initialDraft());
  expect(issues.every(i=>i.level==="warning")).toBe(true);
  expect(issues.map(i=>i.field)).toContain("ceremony-address-0");
 });
 it("detects real validation problems, ambiguous timeline and unusually long names",()=>{
  const d=initialDraft();d.wedding.groom="Tên Rất Dài Để Thử Bố Cục Của Thiệp Trên Điện Thoại";d.wedding.bride="";d.wedding.ceremonies[1].address="";d.wedding.details!.timeline[1].time="06:00";
  const i=preflightIssues(d);expect(i).toEqual(expect.arrayContaining([expect.objectContaining({field:"bride",level:"error"}),expect.objectContaining({field:"ceremony-address-1",level:"error"}),expect.objectContaining({field:"timeline-time-1",level:"warning"}),expect.objectContaining({field:"groom",level:"warning"})]));
 });
 it("canonical cards use own static art, names and trusted non-token URL; never greeting",()=>{
  const a=initialDraft(),b=initialDraft();b.wedding.bride="Bảo Ngọc";b.template="ban-in";b.wedding.greeting="Riêng tư: khách A, mật mã";
  const ca=publicShareCard(a.wedding,a.template,"https://hy.example/preview?guest=private","A".repeat(22)),cb=publicShareCard(b.wedding,b.template,"https://hy.example/i/b?guest=private","B".repeat(22));
  expect(ca.image).toBe("https://hy.example/art/share/do-son.jpg");expect(cb.image).toBe("https://hy.example/art/share/ban-in.jpg");expect(cb.title).toContain("Bảo Ngọc");expect(cb.url).toBe("https://hy.example/i/"+"B".repeat(22));expect(JSON.stringify(cb)).not.toMatch(/Riêng tư|guest=|mật mã/);
  expect(()=>publicShareCard(b.wedding,b.template,"http://hy.example","B".repeat(22))).toThrow();
 });
});
