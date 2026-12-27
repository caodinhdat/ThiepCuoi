import {describe,expect,it} from "vitest";
import {initialDraft} from "../app/lib/lifecycle";
import {posterModel,wrapPosterText} from "../app/lib/invitation-poster";
import {personalInvitationText} from "../app/lib/invitation-share";
describe("V39 print-ready image and invitation messages",()=>{
 it("uses the published household date and excludes the other household and private data",()=>{
  const d=initialDraft();d.wedding.details!.invitedSide="bride";d.wedding.ceremonies[0].date="2027-04-02";d.wedding.details!.gift={enabled:true,bank:"Bank",accountName:"Test",accountNumber:"123456789",qrPhoto:null};
  const model=posterModel(d,"friendly");expect(model.date).toBe("02.04.2027");expect(model.side).toBe("Nhà gái");expect(model.events).toHaveLength(1);expect(model.events[0].time).toBe("09:00");expect(model.salutation).toBe("Thân mời");expect(JSON.stringify(model)).not.toContain("123456789");expect(JSON.stringify(model)).not.toContain("Tư gia nhà trai");
 });
 it("wraps long Vietnamese content without clipping or deleting letters",()=>{
  const text="Nguyễn Đặng Quốc Khánh "+"Đ".repeat(55)+" xã Minh Hoà";
  const result=wrapPosterText(text,12,s=>Array.from(s).length);expect(result.every(s=>s.length<=12)).toBe(true);expect(result.join("").replace(/\s/gu,"")).toBe(text.replace(/\s/gu,""));
 });
 it("preserves default invitation text and allows a deliberate salutation",()=>{
  expect(personalInvitationText("Cô Mai","https://example.test")).toMatch(/^Trân trọng kính mời Cô Mai/);
  expect(personalInvitationText("Bạn An","https://example.test","friendly")).toMatch(/^Thân mời Bạn An/);
 });
});
