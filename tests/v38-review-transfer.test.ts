// @vitest-environment jsdom
import {describe,expect,it,beforeEach} from "vitest";
import {initialDraft} from "../app/lib/lifecycle";
import {transferDraft,transferredDraft} from "../app/lib/draft-transfer";
import {bridgeDraftToReview} from "../app/lib/review-transfer";
const reviewKey="hy-studio-review-v36-editor-transfer";
beforeEach(()=>sessionStorage.clear());
describe("explicit locked demo transfer",()=>{
 it("copies only the valid draft in this tab into the review namespace",()=>{
  const original=initialDraft();original.template="ban-in";original.wedding.groom="Tên minh hoạ";
  transferDraft(original);
  expect(sessionStorage.getItem(reviewKey)).toBeNull();
  const data=bridgeDraftToReview();
  expect(data.wedding.groom).toBe("Tên minh hoạ");
  expect(JSON.parse(sessionStorage.getItem(reviewKey)!)).toEqual(data);
  expect(transferredDraft()).toEqual(data);
 });
 it("rejects an absent or malformed draft and does not touch the review draft",()=>{
  sessionStorage.setItem(reviewKey,"existing");
  expect(()=>bridgeDraftToReview()).toThrow();expect(sessionStorage.getItem(reviewKey)).toBe("existing");
  const draft=initialDraft();draft.wedding.details!.photos=["A".repeat(22)];transferDraft(draft);
  expect(()=>bridgeDraftToReview()).toThrow();expect(sessionStorage.getItem(reviewKey)).toBe("existing");
 });
});
