// @vitest-environment jsdom
import React from "react";
import {describe,it,expect,afterEach} from "vitest";
import {render,cleanup,screen,fireEvent,within} from "@testing-library/react";
import {MemoryRouter} from "react-router";
import {HomeEditor} from "../app/routes/home";
import {initialDraft,parseDraft} from "../app/lib/lifecycle";
import {parseStoryPhoto,storyPhotoFrames,storyPhotoRefs,storyPhotoSamples} from "../app/lib/story-photo";
import {mediaReferences,publicMediaReferences,publicDetails} from "../app/lib/invitation-media";
import {weddingForGuest,albumArt} from "../app/lib/wedding";
import {liteDraft} from "../app/lib/guest-lite";
import {Invitation} from "../app/components/Invitation";
afterEach(cleanup);
const id="S".repeat(22);
describe("V35 optional milestone frames and photo privacy",()=>{
 it("accepts only local art or a well-shaped media id and bounded caption/frame",()=>{
  expect(parseStoryPhoto(undefined)).toBeUndefined();
  for(const sample of storyPhotoSamples){expect(albumArt.some(a=>a.id===sample)).toBe(true);for(const f of storyPhotoFrames)expect(parseStoryPhoto({kind:"sample",id:sample,frame:f.id,caption:" Chú thích "})?.caption).toBe("Chú thích")}
  expect(parseStoryPhoto({kind:"uploaded",id,frame:"arch",caption:"Kỷ niệm"})).not.toBeNull();
  for(const raw of [null,[],{kind:"sample",id:"https://bad.invalid",frame:"arch",caption:""},{kind:"uploaded",id:"/etc/passwd",frame:"arch",caption:""},{kind:"uploaded",id,frame:"url(https://evil.invalid)",caption:""},{kind:"uploaded",id,frame:"arch",caption:"a".repeat(101)},{kind:"uploaded",id,frame:"arch",caption:"bad\ntext"},{kind:"uploaded",id,frame:"arch",caption:"",css:"x"}])expect(parseStoryPhoto(raw)).toBeNull();
 });
 it("adds story-only refs to save and guest visibility, rejects QR conflicts, scrubs hidden story and lite",()=>{
  const d=initialDraft();d.wedding.details!.photos=[];d.wedding.details!.showAlbum=false;
  d.wedding.details!.loveStory![0].photo={kind:"uploaded",id,frame:"film",caption:"Ảnh riêng"};
  const parsed=parseDraft(d)!;expect(parsed.wedding.details!.loveStory![0].photo).toEqual(d.wedding.details!.loveStory![0].photo);
  expect(storyPhotoRefs(parsed.wedding.details!.loveStory)).toEqual([id]);
  expect(mediaReferences(parsed.wedding.details)).toEqual([id]);expect(publicMediaReferences(parsed.wedding.details)).toEqual([id]);
  parsed.wedding.details!.showStory=false;
  expect(mediaReferences(parsed.wedding.details)).toEqual([id]);expect(publicMediaReferences(parsed.wedding.details)).toEqual([]);
  expect(JSON.stringify(weddingForGuest({...parsed.wedding,details:publicDetails(parsed.wedding.details)}))).not.toContain(id);
  expect(JSON.stringify(liteDraft(parsed))).not.toContain(id);
  d.wedding.details!.gift.qrPhoto=id;expect(parseDraft(d)).toBeNull();
 });
 it("selects independent sample frames, captions, reorders with the milestone, and removes them",()=>{
  const {container}=render(<MemoryRouter><HomeEditor/></MemoryRouter>);
  const card=screen.getByText("Ảnh & khung mốc 1").closest("details")!;
  fireEvent.click(within(card).getByText("Ảnh & khung mốc 1"));
  fireEvent.change(within(card).getByLabelText("Ảnh cho mốc 1"),{target:{value:"sample:couple"}});
  fireEvent.click(within(card).getByRole("button",{name:"Khung vòm"}));
  fireEvent.change(within(card).getByLabelText("Chú thích ảnh 1"),{target:{value:"Ngày đầu đi xa"}});
  let figure=container.querySelector(".love-story-chapter .story-photo")!;
  expect(figure.getAttribute("data-story-frame")).toBe("arch");expect(figure.textContent).toContain("Ngày đầu đi xa");
  fireEvent.click(screen.getByRole("button",{name:"Đưa mốc 1 xuống"}));
  expect(container.querySelectorAll(".love-story-chapter")[1].querySelector(".story-photo")?.textContent).toContain("Ngày đầu đi xa");
  const moved=screen.getByText("Ảnh & khung mốc 2").closest("details")!;
  if(!moved.hasAttribute("open"))fireEvent.click(within(moved).getByText("Ảnh & khung mốc 2"));
  fireEvent.click(within(moved).getByRole("button",{name:"Bỏ ảnh của mốc này"}));
  expect(container.querySelectorAll(".love-story-chapter .story-photo")).toHaveLength(0);
 });
 it("renders a scoped uploaded image in the guest story without exposing external URLs",()=>{
  const d=initialDraft();d.wedding.details!.showAlbum=false;d.wedding.details!.loveStory![0].photo={kind:"uploaded",id,frame:"film",caption:"Ảnh gia đình minh hoạ"};
  const slug="Z".repeat(22),{container}=render(<Invitation wedding={d.wedding} template="do-son" slug={slug}/>);
  const photo=container.querySelector(".love-story-chapter .story-photo img")!;
  expect(photo.getAttribute("src")).toBe("/m/"+slug+"/"+id);expect(photo.getAttribute("loading")).toBe("lazy");
  expect(photo.getAttribute("alt")).toBe("Ảnh gia đình minh hoạ");
 });
});
