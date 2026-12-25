import {describe,it,expect} from "vitest";
import {monthGrid,weddingIcs} from "../app/lib/invite-calendar";
import {demoWedding,sectionKeys} from "../app/lib/wedding";
import {parseDraft,initialDraft} from "../app/lib/lifecycle";
describe("V6 template settings and calendar",()=>{
 it("validates section order and old records without new fields",()=>{const d=initialDraft();const old={...d.wedding.details};delete old.sectionOrder;delete old.opening;delete old.showCalendar;const p=parseDraft({...d,wedding:{...d.wedding,details:old}});expect(p?.wedding.details?.sectionOrder).toEqual(sectionKeys);expect(p?.wedding.details?.showCalendar).toBe(false);d.wedding.details!.sectionOrder=["events","events","story","album","timeline","dress","rsvp"];expect(parseDraft(d)).toBeNull()});
 it("rejects invalid settings and preserves all content",()=>{const d=initialDraft();d.template="lua-son";expect(parseDraft(d)?.template).toBe("lua-son");d.wedding.details!.dressColors=["url(https://evil.invalid)"];expect(parseDraft(d)).toBeNull();d.wedding.details!.dressColors=[];d.wedding.details!.timeline=[{time:"28:00",label:"Lễ"}];expect(parseDraft(d)).toBeNull()});
 it("uses Monday-first calendar and handles leap years",()=>{const m=monthGrid("2027-03-14")!;expect(m.cells[0]).toBe(1);expect(m.cells[13]).toBe(14);expect(monthGrid("2028-02-29")?.day).toBe(29);expect(monthGrid("2027-02-29")).toBeNull()});
 it("ICS uses Vietnam timezone precisely and escapes injected properties",()=>{const c={...demoWedding.ceremonies[0],venue:"Nhà; cưới,\nBEGIN:VEVENT"};const result=weddingIcs(demoWedding,c,"test",0)!;expect(result).toContain("DTSTART:20270314T020000Z");expect(result).toContain("DTEND:20270314T040000Z");expect(result).toContain("Nhà\\; cưới\\,\\nBEGIN:VEVENT");expect(result).not.toContain("LOCATION:Nhà; cưới,\r\nBEGIN:VEVENT")});
})
