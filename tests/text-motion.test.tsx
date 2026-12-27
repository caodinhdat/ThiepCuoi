// @vitest-environment jsdom
import React from "react";
import {afterEach,describe,expect,it} from "vitest";
import {cleanup,fireEvent,render,screen} from "@testing-library/react";
import {MemoryRouter} from "react-router";
import {HomeEditor} from "../app/routes/home";
import {Invitation} from "../app/components/Invitation";
import {initialDraft,parseDraft} from "../app/lib/lifecycle";
import {gentleTextMotion,motionEffects,motionKeys,parseTextMotion} from "../app/lib/text-motion";
import {motionElements} from "../app/components/text-motion-runtime";
afterEach(cleanup);
describe("V33 animation configuration",()=>{
 it("keeps old drafts static, validates independent bounded rules and canonicalizes them",()=>{
  const d=initialDraft();expect(Object.keys(parseDraft(d)?.wedding.details?.textMotion??{}).length).toBeGreaterThan(0);delete d.wedding.details!.textMotion;expect(parseDraft(d)?.wedding.details?.textMotion).toBeUndefined();
  d.wedding.details!.textMotion={};expect(parseDraft(d)?.wedding.details?.textMotion).toBeUndefined();
  d.wedding.details!.textMotion=gentleTextMotion();
  const parsed=parseDraft(d);expect(parsed?.wedding.details?.textMotion).toEqual(d.wedding.details!.textMotion);
  expect(Object.keys(parsed!.wedding.details!.textMotion!)).toEqual(motionKeys);
  expect(new TextEncoder().encode(JSON.stringify(parsed)).length).toBeLessThan(16384);
  for(const [effect] of motionEffects)expect(parseTextMotion({"cover:title":{effect,duration:1400,delay:600}})).not.toBeNull();
 });
 it("rejects arbitrary styles, nested objects, invalid targets and unbounded or fractional timing",()=>{
  for(const raw of [null,[],123,{"cover:title":{effect:"url(https://invalid.test)",duration:700,delay:0}},{"cover:title":{effect:"fade",duration:10000,delay:0}},{"cover:title":{effect:"fade",duration:350,delay:0}},{"cover:title":{effect:"fade",duration:700,delay:-100}},{"cover:title":{effect:"fade",duration:700,delay:700}},{"cover:title":{effect:"fade",duration:"700",delay:0}},{"cover:title":{effect:"fade",duration:700,delay:0,css:"anything"}},{"rsvp:body":{effect:"fade",duration:700,delay:0}},JSON.parse('{"__proto__":{"effect":"fade","duration":700,"delay":0}}')]){
   const d=initialDraft();expect(parseDraft({...d,wedding:{...d.wedding,details:{...d.wedding.details,textMotion:raw}}})).toBeNull();
  }
 });
 it("edits title and body independently; preset and reset are explicit",()=>{
  render(<MemoryRouter><HomeEditor/></MemoryRouter>);
  fireEvent.click(screen.getByRole("button",{name:"Tuỳ chọn",exact:true}));
  fireEvent.click(screen.getByText("✧ Hiệu ứng chữ (Animation)"));
  fireEvent.click(screen.getByRole("button",{name:"Tắt toàn bộ hiệu ứng"}));
  const effect=screen.getByLabelText("Hiệu ứng xuất hiện");
  fireEvent.change(effect,{target:{value:"left"}});
  expect((effect as HTMLSelectElement).value).toBe("left");
  fireEvent.change(screen.getByLabelText(/Thời lượng/),{target:{value:1200}});
  fireEvent.click(screen.getByRole("button",{name:"Nội dung chữ",exact:true}));
  expect((effect as HTMLSelectElement).value).toBe("none");
  fireEvent.change(effect,{target:{value:"zoom"}});
  fireEvent.click(screen.getByRole("button",{name:/Tiêu đề \/ tên cặp đôi/}));
  expect((effect as HTMLSelectElement).value).toBe("left");expect((screen.getByLabelText(/Thời lượng/) as HTMLInputElement).value).toBe("1200");
  fireEvent.change(screen.getByLabelText("Phần thiệp"),{target:{value:"events"}});
  expect((effect as HTMLSelectElement).value).toBe("none");
  fireEvent.click(screen.getByRole("button",{name:"Mẫu nhẹ nhàng toàn thiệp"}));
  expect((effect as HTMLSelectElement).value).toBe("rise");
  fireEvent.click(screen.getByRole("button",{name:"Tắt toàn bộ hiệu ứng"}));
  expect((effect as HTMLSelectElement).value).toBe("none");
 });
 it("leaves guest forms, map buttons and hidden sections out of motion",()=>{
  const d=initialDraft();d.wedding.details!.showStory=false;d.wedding.details!.showMaps=true;d.wedding.details!.textMotion=gentleTextMotion();
  const {container}=render(<dialog open><Invitation wedding={d.wedding} template="do-son" guestForm={<section className="rsvp-section"><h2>RSVP</h2><form><input/><button>Gửi</button></form></section>}/></dialog>);
  const shell=container.querySelector<HTMLElement>(".invitation-shell")!;
  expect(motionElements(shell,"story:title")).toHaveLength(0);
  expect(motionElements(shell,"cover:title")).toHaveLength(1);
  expect(motionElements(shell,"rsvp:title").map(x=>x.textContent)).toEqual(["RSVP"]);
  expect(motionElements(shell,"events:body").every(x=>!x.matches("a,button,input"))).toBe(true);
  expect(screen.getByRole("button",{name:"Tắt hiệu ứng chữ"})).toBeTruthy();
  fireEvent.click(screen.getByRole("button",{name:"Tắt hiệu ứng chữ"}));expect(screen.getByRole("button",{name:"Bật lại hiệu ứng chữ"})).toBeTruthy();
 });
});
