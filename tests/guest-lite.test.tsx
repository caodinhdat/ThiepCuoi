// @vitest-environment jsdom
import {describe,it,expect,afterEach} from "vitest";
import {render,screen,fireEvent,cleanup} from "@testing-library/react";
import {initialDraft,parseDraft} from "../app/lib/lifecycle";
import {publicDetails} from "../app/lib/invitation-media";
import {normalizeGuestContact,publicGuestContact} from "../app/lib/guest-contact";
import {guestViewPath,liteDraft,summaryText,wrapSummary,wantsLite,safeGuestText} from "../app/lib/guest-lite";
import {LiteInvitation} from "../app/components/LiteInvitation";
import {editorIssues} from "../app/lib/editor-validation";
afterEach(cleanup);
describe("V16 guest-friendly summary",()=>{
 it("keeps only a safe public snapshot subset and never embeds a token, private media, bank details or recipient in export",()=>{
  const draft=initialDraft(),details=draft.wedding.details!;
  Object.assign(details,{photos:["X".repeat(22)],coverPhoto:"Y".repeat(22),showMaps:true,contactEnabled:true,contactPhone:"+84 912 345 678",groomParents:"Hidden family",gift:{enabled:true,bank:"Private bank",accountName:"Private name",accountNumber:"1234567890",qrPhoto:null}});
  draft.wedding.story="Private story";
  const safe=liteDraft(draft);
  expect(safe.template).toBe(draft.template);
  expect(safe.wedding.details!.photos).toEqual([]);
  expect(safe.wedding.details!.coverPhoto).toBeNull();
  expect(safe.wedding.details!.gift.enabled).toBe(false);
  expect(safe.wedding.story).toBe("");
  expect(safe.wedding.ceremonies).toEqual(draft.wedding.ceremonies);
  expect(safe.wedding.details!.contactPhone).toBe("+84912345678");
  const text=summaryText(safe.wedding);
  expect(text).toContain("Nhà gái");expect(text).toContain("Nhà trai");expect(text).toContain("09:00");expect(text).toContain("Thôn An Bình");expect(text).toContain("+84912345678");
  expect(text).not.toMatch(/Private|Hidden|[XY]{22}|guest=/);
 });
 it("requires explicit opt-in, validates callable numbers, supports old drafts, erases disabled contacts",()=>{
  const draft=initialDraft();
  delete draft.wedding.details!.contactEnabled;delete draft.wedding.details!.contactPhone;
  expect(parseDraft(draft)?.wedding.details?.contactPhone).toBe("");
  Object.assign(draft.wedding.details!,{contactEnabled:true,contactPhone:"tel:0123;ext=2"});
  expect(parseDraft(draft)).toBeNull();
  expect(editorIssues(draft).some(issue=>issue.field==="contactPhone")).toBe(true);
  expect(normalizeGuestContact("0912 345 678")).toBe("0912345678");
  expect(normalizeGuestContact("024 1234 5678")).toBe("02412345678");
  expect(normalizeGuestContact("https://example.com")).toBeNull();
  Object.assign(draft.wedding.details!,{contactEnabled:false,contactPhone:"0912345678"});
  expect(publicGuestContact(draft.wedding.details)).toBeNull();
  expect(parseDraft(draft)?.wedding.details?.contactPhone).toBe("");
  expect(publicDetails(draft.wedding.details)?.contactPhone).toBe("");
 });
 it("preserves the same personal link when switching and ignores malformed view parameters",()=>{
  const slug="S".repeat(22),guest="G".repeat(22);
  expect(guestViewPath(slug,guest,true)).toBe("/i/"+slug+"?guest="+guest+"&view=lite");
  expect(guestViewPath(slug,guest)).toBe("/i/"+slug+"?guest="+guest);
  expect(wantsLite(new URLSearchParams("guest="+guest+"&view=lite"))).toBe(true);
  expect(wantsLite(new URLSearchParams("view=lite&view=full"))).toBe(false);
 });
 it("shows large-text essentials, no image/music, and only mounts RSVP on demand; downloaded text excludes guest data",()=>{
  const draft=initialDraft();
  draft.wedding.details!.showMaps=true;draft.wedding.details!.contactEnabled=true;draft.wedding.details!.contactPhone="0912345678";
  const {container}=render(<LiteInvitation wedding={draft.wedding} guestName="Private recipient" fullHref="/i/AAA?guest=secret" rsvpForm={<p>RSVP mounted</p>}/>);
  expect(screen.getByRole("heading",{name:"Minh Quân & Thanh Mai"})).toBeTruthy();
  expect(screen.getByText("Private recipient")).toBeTruthy();
  expect(screen.getByRole("link",{name:"Gọi 0912345678"}).getAttribute("href")).toBe("tel:0912345678");
  expect(screen.getByRole("link",{name:/Chỉ đường nhà gái/}).getAttribute("href")).toMatch(/^https:\/\/www.google.com\/maps\/search/);
  expect(container.querySelector("img,audio")).toBeNull();
  expect(screen.queryByText("RSVP mounted")).toBeNull();
  fireEvent.click(screen.getByRole("button",{name:"Xác nhận tham dự"}));
  expect(screen.getByText("RSVP mounted")).toBeTruthy();
  const plain=decodeURIComponent(screen.getByRole("link",{name:"Tải bản chữ"}).getAttribute("href")!);
  expect(plain).toContain("Tư gia nhà gái");expect(plain).not.toMatch(/recipient|secret|guest=/);
  expect(screen.getByRole("link",{name:"Xem thiệp đầy đủ"}).getAttribute("href")).toBe("/i/AAA?guest=secret");
 });
 it("wraps long Vietnamese words without dropping characters",()=>{
  expect(safeGuestText("Địa chỉ \ud800")).toBe("Địa chỉ �");
  expect(wrapSummary("ăn cơm",3,line=>Array.from(line).length)).toEqual(["ăn","cơm"]);
  expect(wrapSummary("Địa chỉ abcdefghij",4,line=>line.length)).toEqual(["Địa","chỉ","abcd","efgh","ij"]);
 });
});
