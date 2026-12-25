// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import Home from "../app/routes/home";
import { Invitation } from "../app/components/Invitation";
import { demoWedding } from "../app/lib/wedding";
afterEach(cleanup);
describe("editor components",()=>{
 it("updates preview and retains data when template changes",()=>{
   const {container}=render(<MemoryRouter><Home/></MemoryRouter>);
   fireEvent.change(screen.getByLabelText("Chú rể"),{target:{value:"An Khang"}});
   expect(container.querySelector(".couple-names")?.textContent).toContain("An Khang");
   fireEvent.click(screen.getByRole("button",{name:/Trắng Mộc/}));
   expect(container.querySelector(".invitation")?.classList.contains("trang-moc")).toBe(true);
   expect(container.querySelector(".couple-names")?.textContent).toContain("An Khang");
   fireEvent.click(screen.getByRole("button",{name:"Đặt lại dữ liệu demo"}));
   expect(container.querySelector(".couple-names")?.textContent).toContain("Minh Quân");
 });
 it("renders both ceremonies and an illustrative album",()=>{
   const {container}=render(<Invitation wedding={demoWedding} template="do-son"/>);
   expect(container.querySelectorAll(".ceremony-card")).toHaveLength(2);
   expect(container.querySelectorAll(".gallery-grid img")).toHaveLength(2);
   expect(screen.getByText("Thiệp demo · Dữ liệu hư cấu")).toBeTruthy();
 });
});
