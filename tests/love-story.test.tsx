// @vitest-environment jsdom
import React from "react";
import {afterEach,describe,it,expect} from "vitest";
import {cleanup,fireEvent,render,screen,within} from "@testing-library/react";
import {MemoryRouter} from "react-router";
import {HomeEditor} from "../app/routes/home";
import {initialDraft,parseDraft} from "../app/lib/lifecycle";
import {weddingForGuest} from "../app/lib/wedding";
import {demoLoveStory,parseLoveStory,STORY_MAX} from "../app/lib/love-story";
import {editorIssues} from "../app/lib/editor-validation";
import {preflightIssues} from "../app/lib/preflight";
afterEach(cleanup);
describe("love-story optional snapshot fields",()=>{
 it("round-trips the original story and bounded milestones while accepting legacy snapshots",()=>{
  const d=initialDraft(); expect(parseDraft(d)?.wedding.details?.loveStory).toEqual(demoLoveStory);
  delete d.wedding.details!.loveStory;
  expect(parseDraft(d)?.wedding.story).toBe(d.wedding.story);
  expect(parseDraft(d)?.wedding.details?.loveStory).toBeUndefined();
  expect(parseLoveStory([])).toEqual([]);
  expect(preflightIssues(initialDraft()).some(i=>i.field==="love-story-add")).toBe(true);
 });
 it("rejects missing fields, excessive lengths, non-string labels, control characters, invalid symbols and count",()=>{
  const m=demoLoveStory[0];
  for(const bad of [null,{},Array(STORY_MAX+1).fill(m),[{...m,period:" "}],[{...m,period:2020}],[{...m,title:"a".repeat(61)}],[{...m,description:"a".repeat(161)}],[{...m,period:"2021\n"}],[{...m,symbol:"https://other.invalid"}], [{...m,description:null}]]){
   const d=initialDraft();expect(parseDraft({...d,wedding:{...d.wedding,details:{...d.wedding.details,loveStory:bad}}})).toBeNull();
  }
  const d=initialDraft();d.wedding.details!.loveStory=[{...m,title:"  " }];expect(editorIssues(d).some(i=>i.step===1&&i.field==="love-story-title-0")).toBe(true);
 });
 it("normalizes accepted fields and strips arbitrary nested references",()=>{
  expect(parseLoveStory([{...demoLoveStory[0],title:"  Hẹn hò  ",privateUrl:"https://other.invalid"}])).toEqual([{...demoLoveStory[0],title:"Hẹn hò"}]);
 });
 it("does not leak disabled story via guest data and preserves owner draft",()=>{
  const d=initialDraft(); d.wedding.details!.showStory=false;
  const guest=weddingForGuest(d.wedding);
  expect(guest.story).toBe("");expect(guest.details?.loveStory).toEqual([]);
  expect(d.wedding.details?.loveStory).toEqual(demoLoveStory);
 });
});
it("edits and orders milestones in preview; hiding story does not discard editor data",()=>{
 const {container}=render(<MemoryRouter><HomeEditor/></MemoryRouter>);
 const timeline=()=>container.querySelector(".love-story-journey")!;
 expect(within(timeline() as HTMLElement).getAllByRole("listitem")).toHaveLength(3);
 fireEvent.change(screen.getByLabelText("Tiêu đề mốc 1"),{target:{value:"Gặp nhau ở Đà Lạt"}});
 expect(timeline().textContent).toContain("Gặp nhau ở Đà Lạt");
 fireEvent.click(screen.getByRole("button",{name:"Đưa mốc 1 xuống"}));
 expect(within(timeline() as HTMLElement).getAllByRole("listitem")[1].textContent).toContain("Gặp nhau ở Đà Lạt");
 fireEvent.click(screen.getByRole("button",{name:/Thêm mốc tình yêu/}));
 fireEvent.change(screen.getByLabelText("Ngày / mốc thời gian 4"),{target:{value:"2027"}});
 fireEvent.change(screen.getByLabelText("Tiêu đề mốc 4"),{target:{value:"Ngày vui"}});
 fireEvent.change(screen.getByLabelText("Kỷ niệm 4"),{target:{value:"Một lời hẹn ấm áp"}});
 fireEvent.change(screen.getByLabelText("Biểu tượng mốc 4"),{target:{value:"journey"}});
 expect(timeline().textContent).toContain("Ngày vui");
 fireEvent.click(screen.getByRole("button",{name:"Xoá mốc 3"}));
 expect(within(timeline() as HTMLElement).getAllByRole("listitem")).toHaveLength(3);
 fireEvent.click(screen.getByRole("button",{name:"Tuỳ chọn",exact:true}));
 fireEvent.click(screen.getByRole("checkbox",{name:"Câu chuyện tình yêu"}));
 expect(container.querySelector(".love-story-journey")).toBeNull();
 fireEvent.click(screen.getByRole("checkbox",{name:"Câu chuyện tình yêu"}));
 expect(timeline().textContent).toContain("Ngày vui");
});
