// @vitest-environment jsdom
import React from "react";
import {afterEach,describe,it,expect} from "vitest";
import {cleanup,fireEvent,render,screen} from "@testing-library/react";
import {MemoryRouter} from "react-router";
import {HomeEditor} from "../app/routes/home";
import {Invitation} from "../app/components/Invitation";
import {initialDraft,parseDraft} from "../app/lib/lifecycle";
import {demoWedding} from "../app/lib/wedding";
import {openingArts} from "../app/lib/opening-art";
afterEach(cleanup);
describe("V32 optional opening art",()=>{
 it("round-trips bounded art values, rejects custom style and preserves old snapshots",()=>{
  const d=initialDraft();expect(parseDraft(d)?.wedding.details?.openingArt).toBeUndefined();
  for(const art of openingArts){d.wedding.details!.openingArt=art.id;expect(parseDraft(d)?.wedding.details?.openingArt).toBe(art.id==="template"?undefined:art.id)}
  for(const invalid of [null,123,"url(https://unknown.invalid)","<svg>"]){expect(parseDraft({...d,wedding:{...d.wedding,details:{...d.wedding.details,openingArt:invalid}}})).toBeNull()}
 });
 it("chooses one family date and greets the guest without playing music by default",()=>{
  const wedding=structuredClone(demoWedding);wedding.ceremonies[0].date="2027-03-12";wedding.ceremonies[1].date="2027-03-14";
  wedding.details!.openingArt="ivory-folds";wedding.details!.invitedSide="bride";
  const {container}=render(<Invitation wedding={wedding} template="do-son" guestName="Bạn An Nhiên"/>);
  const opening=container.querySelector(".opening-stage")!;
  expect(opening.getAttribute("data-opening-art")).toBe("ivory-folds");expect(opening.textContent).toContain("LỜI MỜI NHÀ GÁI");expect(opening.textContent).toContain("12.03.2027");expect(opening.textContent).toContain("Bạn An Nhiên");
  fireEvent.click(screen.getByRole("button",{name:"Mở thiệp",exact:true}));
  expect(container.querySelector(".opening-stage")).toBeNull();
  expect(container.querySelector("audio")?.paused).toBe(true);expect(container.querySelectorAll(".ceremony-card")).toHaveLength(1);
 });
 it("selects art in the editor and shows a preview-only guest name",()=>{
  const {container}=render(<MemoryRouter><HomeEditor/></MemoryRouter>);
  fireEvent.click(screen.getByRole("button",{name:"Tuỳ chọn",exact:true}));
  fireEvent.click(screen.getByRole("radio",{name:"Nhánh Ô-liu",exact:true}));
  fireEvent.change(screen.getByLabelText("Tên khách xem thử (không lưu)"),{target:{value:"Khách minh hoạ"}});
  fireEvent.click(screen.getByRole("button",{name:"Thử mở phong bì"}));
  expect(container.querySelector(".opening-stage")?.getAttribute("data-opening-art")).toBe("olive-paper");
  expect(container.querySelector(".opening-guest")?.textContent).toBe("Khách minh hoạ");
 });
 it("honors direct opening even when custom art remains selected",()=>{
  const wedding=structuredClone(demoWedding);wedding.details!.openingArt="olive-paper";wedding.details!.opening="direct";
  const {container}=render(<Invitation wedding={wedding} template="lua-son"/>);
  expect(container.querySelector(".opening-stage")).toBeNull();expect(container.querySelector(".invitation-content")?.hasAttribute("hidden")).toBe(false);
 });
});
