// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import {HomeEditor as Home} from "../app/routes/home";
import { Invitation } from "../app/components/Invitation";
import { demoWedding, templates } from "../app/lib/wedding";
afterEach(cleanup);
describe("editor components",()=>{
 it("updates preview and retains data when template changes",()=>{
   const {container}=render(<MemoryRouter><Home/></MemoryRouter>);
   fireEvent.change(screen.getByLabelText("Chú rể"),{target:{value:"An Khang"}});
   expect(container.querySelector(".couple-names")?.textContent).toContain("An Khang");
   fireEvent.click(screen.getByRole("button",{name:"Mẫu thiệp",exact:true}));
   fireEvent.click(screen.getByRole("button",{name:/Trắng Mộc/}));
   expect(container.querySelector(".invitation")?.classList.contains("trang-moc")).toBe(true);
   expect(container.querySelector(".couple-names")?.textContent).toContain("An Khang");
   fireEvent.click(screen.getByRole("button",{name:"Đặt lại dữ liệu demo"}));
   expect(container.querySelector(".couple-names")?.textContent).toContain("Minh Quân");
 });
 it("renders thirty visual covers and keeps edited names for each selection",()=>{
   const {container}=render(<MemoryRouter><Home/></MemoryRouter>);
   fireEvent.change(screen.getByLabelText("Chú rể"),{target:{value:"Đức Anh"}});
   fireEvent.click(screen.getByRole("button",{name:"Mẫu thiệp",exact:true}));
   expect(container.querySelectorAll(".catalog-cover")).toHaveLength(30);
   for(const t of templates){
     fireEvent.click(screen.getByRole("button",{name:new RegExp(t.name)}));
     expect(container.querySelector(".invitation")?.classList.contains(t.id)).toBe(true);
     expect(container.querySelector(t.modern==="atelier"?".atelier-hero .atelier-background":t.modern?".modern-photo-frame img":".cover-art")?.getAttribute("src")).toBe(t.cover);
     expect(container.querySelector(".couple-names")?.textContent).toContain("Đức Anh");
     expect(container.querySelectorAll(".ceremony-card")).toHaveLength(2);
   }
 });
 it("preserves Vietnamese family text and toggles modules and album",()=>{
   const {container}=render(<MemoryRouter><Home/></MemoryRouter>);
   fireEvent.change(screen.getByLabelText("Gia đình nhà trai"),{target:{value:"Ông Đặng Văn Đức, bà Nguyễn Thị Quyên"}});
   expect(container.querySelector(".family-grid")?.textContent).toContain("Đặng Văn Đức");
   fireEvent.click(screen.getByRole("button",{name:"Tuỳ chọn",exact:true}));
   fireEvent.click(screen.getByLabelText("Đếm ngược ngày cưới"));expect(container.querySelector(".countdown-section")).toBeNull();
   fireEvent.click(screen.getByRole("button",{name:"Album",exact:true}));
   fireEvent.click(screen.getByRole("button",{name:/Ảnh film minh hoạ/}));
   expect(container.querySelectorAll(".gallery-grid img")).toHaveLength(3);
 });
 it("opens new invitation intentionally and retains accessible content",()=>{
   const {container}=render(<Invitation wedding={demoWedding} template="lua-son"/>);
   expect(container.querySelector(".invitation-content")?.hasAttribute("hidden")).toBe(true);
   fireEvent.click(screen.getByRole("button",{name:"Mở thiệp không nhạc",exact:true}));
   expect(container.querySelector(".invitation-content")?.hasAttribute("hidden")).toBe(false);
   expect(container.querySelector(".wedding-day")?.textContent).toBe("14");
   expect(container.querySelectorAll(".wedding-timeline li")).toHaveLength(4);
 });
 it("stops an incomplete step, shows the exact issue and moves when corrected",()=>{
   render(<MemoryRouter><Home/></MemoryRouter>);
   fireEvent.change(screen.getByLabelText("Chú rể"),{target:{value:""}});
   fireEvent.click(screen.getByRole("button",{name:"Tiếp: Lịch cưới"}));
   expect(screen.getByRole("heading",{name:"Thông tin cặp đôi"})).toBeTruthy();
   expect(screen.getByRole("button",{name:"Nhập tên chú rể (1–60 ký tự)."})).toBeTruthy();
   expect(screen.getByLabelText("Chú rể").getAttribute("aria-invalid")).toBe("true");
   fireEvent.change(screen.getByLabelText("Chú rể"),{target:{value:"Anh Khang"}});
   fireEvent.click(screen.getByRole("button",{name:"Tiếp: Lịch cưới"}));
   expect(screen.getByRole("heading",{name:"Lịch lễ cưới"})).toBeTruthy();
 });
 it("shows unsaved content in full preview and restores the editor",()=>{
   const {container}=render(<MemoryRouter><Home/></MemoryRouter>);
   fireEvent.change(screen.getByLabelText("Chú rể"),{target:{value:"Đức Minh"}});
   fireEvent.click(screen.getByRole("button",{name:"Xem trước toàn màn hình"}));
   expect(container.querySelector("dialog .couple-names")?.textContent).toContain("Đức Minh");
   expect(container.querySelectorAll(".invitation")).toHaveLength(1);
   fireEvent.click(screen.getByRole("button",{name:"Đóng xem trước"}));
   expect(container.querySelector(".full-invitation-preview")).toBeNull();
   expect(container.querySelector(".couple-names")?.textContent).toContain("Đức Minh");
 });
 it("renders both ceremonies and an illustrative album",()=>{
   const {container}=render(<Invitation wedding={demoWedding} template="do-son"/>);
   expect(container.querySelectorAll(".ceremony-card")).toHaveLength(2);
   expect(container.querySelectorAll(".gallery-grid img")).toHaveLength(2);
   expect(screen.getByText("Thiệp demo · Dữ liệu hư cấu")).toBeTruthy();
 });
});
