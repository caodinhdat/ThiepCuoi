// @vitest-environment jsdom
import React from "react";
import {afterEach,describe,it,expect} from "vitest";
import {cleanup,fireEvent,render,screen} from "@testing-library/react";
import {MemoryRouter} from "react-router";
import {readFileSync} from "node:fs";
import {HomeEditor} from "../app/routes/home";
import {Invitation} from "../app/components/Invitation";
import {initialDraft,parseDraft} from "../app/lib/lifecycle";
import {demoWedding,templates} from "../app/lib/wedding";
import {galleryLayouts} from "../app/lib/gallery-layout";
import {shareCardImage} from "../app/lib/share-card";
afterEach(cleanup);
describe("V31 original collection and personal sections",()=>{
 it("renders three distinct covers with template-specific photo treatment, share art and default album layout",()=>{
  for(const [template,layout] of [["bao-hy","editorial"],["buu-thiep","polaroid"],["chuyen-minh","mosaic"]] as const){
   const {container,unmount}=render(<Invitation wedding={demoWedding} template={template} embedded/>);
   expect(container.querySelector(".premium-hero")?.classList.contains(template)).toBe(true);
   expect(container.querySelector(".couple-names")?.textContent).toContain("Minh Quân");
   expect(container.querySelector(".modern-photo-frame img")?.getAttribute("src")).toBe(templates.find(t=>t.id===template)?.cover);
   expect(container.querySelector(".gallery-section")?.getAttribute("data-album-layout")).toBe(layout);
   expect(readFileSync("public"+shareCardImage(template)).subarray(0,2).toString("hex")).toBe("ffd8");
   unmount();
  }
 });
 it("accepts only bounded choices, keeps original snapshots and optional personal messages",()=>{
  const d=initialDraft();delete d.wedding.details!.loveStory;
  expect(parseDraft(d)?.wedding.details?.albumLayout).toBeUndefined();
  for(const l of galleryLayouts){d.wedding.details!.albumLayout=l.id;expect(parseDraft(d)?.wedding.details?.albumLayout).toBe(l.id==="template"?undefined:l.id)}
  for(const invalid of [null,"custom","#fff","url(https://evil.example)"]){expect(parseDraft({...d,wedding:{...d.wedding,details:{...d.wedding.details,albumLayout:invalid}}})).toBeNull()}
  d.wedding.details!.coupleNotes={groom:"  Cảm ơn em ",bride:"",thanks:"Hẹn gặp nhé."};
  expect(parseDraft(d)?.wedding.details?.coupleNotes).toEqual({groom:"Cảm ơn em",bride:"",thanks:"Hẹn gặp nhé."});
  d.wedding.details!.coupleNotes.groom="x".repeat(221);expect(parseDraft(d)).toBeNull();
 });
 it("edits individual notes and thank you text and keeps changes across template swaps",()=>{
  const {container}=render(<MemoryRouter><HomeEditor/></MemoryRouter>);
  expect(container.querySelector(".couple-notes-section")).toBeNull();
  fireEvent.change(screen.getByLabelText("Lời nhắn của chú rể"),{target:{value:"Thương em rất nhiều."}});
  fireEvent.change(screen.getByLabelText("Lời cảm ơn cuối thiệp"),{target:{value:"Cảm ơn những người thân yêu!"}});
  expect(container.querySelector(".couple-notes-section")?.textContent).toContain("Thương em rất nhiều.");
  expect(container.querySelector(".personal-thanks")?.textContent).toContain("Cảm ơn những người thân yêu!");
  fireEvent.click(screen.getByRole("button",{name:"Mẫu thiệp",exact:true}));
  fireEvent.click(screen.getByRole("button",{name:/Bưu Thiếp/}));
  expect(container.querySelector(".couple-note-card")?.textContent).toContain("Thương em rất nhiều.");
  fireEvent.click(screen.getByRole("button",{name:"Album",exact:true}));
  fireEvent.click(screen.getByRole("radio",{name:"Điện ảnh",exact:true}));
  expect(container.querySelector(".gallery-section")?.getAttribute("data-album-layout")).toBe("cinema");
 });
});
