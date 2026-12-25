import {describe,it,expect} from "vitest";
import {initialDraft,parseDraft} from "../app/lib/lifecycle";
import {editorIssues} from "../app/lib/editor-validation";
describe("guided editor validation",()=>{
 it("accepts complete valid draft",()=>expect(editorIssues(initialDraft())).toEqual([]));
 it("identifies missing names, invalid calendar date and missing venue/addresses",()=>{
  const draft=initialDraft();draft.wedding.groom=" ";draft.wedding.date="2027-02-29";draft.wedding.ceremonies[1].address="";draft.wedding.ceremonies[0].time="25:00";draft.wedding.ceremonies[1].venue="";draft.wedding.details!.timeline[0].label="";
  const issues=editorIssues(draft);
  expect(issues.map(i=>i.field)).toEqual(["groom","date","ceremony-time-0","ceremony-venue-1","ceremony-address-1","timeline-label-0"]);
  expect(issues.map(i=>i.step)).toEqual([1,1,2,2,2,2]);
  expect(parseDraft(draft)).toBeNull();
 });
});
