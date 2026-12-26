import {describe,it,expect} from "vitest";
import {initialDraft,parseDraft} from "../app/lib/lifecycle";
import {copyFamilyDraft,emptyNotes,parseReviewSubmission,reviewView} from "../app/lib/family";
import {weddingForGuest} from "../app/lib/wedding";
import {mediaReferences} from "../app/lib/invitation-media";
describe("family invitations and review validation",()=>{
 it("keeps old drafts compatible and restricts public display to the selected side",()=>{
 const draft=initialDraft();delete draft.wedding.details!.invitedSide;expect(parseDraft(draft)?.wedding.details?.invitedSide).toBe("both");
 draft.wedding.details!.invitedSide="bride";draft.wedding.ceremonies[0].date="2027-04-03";draft.wedding.ceremonies[1].address="PRIVATE SIDE ADDRESS";
 const guest=weddingForGuest(draft.wedding);expect(guest.date).toBe("2027-04-03");expect(guest.ceremonies.map(c=>c.side)).toEqual(["Nhà gái"]);expect(JSON.stringify(guest)).not.toContain("PRIVATE SIDE ADDRESS");expect(draft.wedding.ceremonies).toHaveLength(2);
 });
 it("copies common fields into a new draft without bank, media, or original greeting",()=>{
 const draft=initialDraft();draft.wedding.details!.photos=["A".repeat(22)];draft.wedding.details!.coverPhoto="B".repeat(22);draft.wedding.details!.gift={enabled:true,bank:"Bank",accountName:"Name",accountNumber:"123456789",qrPhoto:"C".repeat(22)};draft.wedding.greeting="Private original greeting";
 const clone=copyFamilyDraft(draft,"groom");expect(parseDraft(clone)).toBeTruthy();expect(clone.wedding.details?.invitedSide).toBe("groom");expect(mediaReferences(clone.wedding.details)).toEqual([]);expect(JSON.stringify(clone)).not.toMatch(/123456789|Private original greeting/);expect(JSON.stringify(reviewView(draft))).not.toMatch(/123456789|AAAAAAAAAAAAAAAAAAAAAA|BBBBBBBBBBBBBBBBBBBBBB/);
 });
 it("validates closed set, size, notes required for changes, no controls",()=>{
 expect(parseReviewSubmission({decision:"approve",notes:emptyNotes()})).not.toBeNull();expect(parseReviewSubmission({decision:"changes",notes:emptyNotes()})).toBeNull();
 expect(parseReviewSubmission({decision:"changes",notes:{...emptyNotes(),greeting:"  Sửa lời mời  "}})?.notes.greeting).toBe("Sửa lời mời");
 for(const notes of [{...emptyNotes(),greeting:"x".repeat(301)},{...emptyNotes(),greeting:"\x00"},{...emptyNotes(),other:"x"}])expect(parseReviewSubmission({decision:"changes",notes})).toBeNull();
 });
});
