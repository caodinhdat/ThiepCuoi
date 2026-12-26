// @vitest-environment jsdom
import React from "react";
import {afterEach,it,expect} from "vitest";
import {cleanup,fireEvent,render,screen} from "@testing-library/react";
import {MemoryRouter} from "react-router";
import {HomeEditor} from "../app/routes/home";
import {initialDraft,parseDraft} from "../app/lib/lifecycle";
import {paperPalettes} from "../app/lib/paper-palette";
afterEach(cleanup);
it("paper preset is validated and retained in serializable wedding data",()=>{
 const draft=initialDraft();
 for(const {id} of paperPalettes){draft.wedding.details!.paperPalette=id;expect(parseDraft(draft)?.wedding.details?.paperPalette??"template").toBe(id)}
 for(const bad of ["url(https://outside.invalid/x)","rose;display:none",{}]){expect(parseDraft({...draft,wedding:{...draft.wedding,details:{...draft.wedding.details,paperPalette:bad}}})).toBeNull()}
 delete draft.wedding.details!.paperPalette;expect(parseDraft(draft)).not.toBeNull();
});
it("selects a palette without replacing cover or names and allows reset",()=>{
 const {container}=render(<MemoryRouter><HomeEditor/></MemoryRouter>);
 const source=container.querySelector(".cover-art")?.getAttribute("src");
 fireEvent.change(screen.getByLabelText("Chú rể"),{target:{value:"Nguyễn Đức Minh"}});
 fireEvent.click(screen.getByRole("button",{name:"Tuỳ chọn",exact:true}));
 fireEvent.click(screen.getByRole("radio",{name:"Xanh khói"}));
 expect(container.querySelector(".invitation")?.getAttribute("data-paper-palette")).toBe("blue");
 expect(container.querySelector(".cover-art")?.getAttribute("src")).toBe(source);
 expect(container.querySelector(".couple-names")?.textContent).toContain("Nguyễn Đức Minh");
 fireEvent.click(screen.getByRole("radio",{name:"Màu gốc của mẫu"}));
 expect(container.querySelector(".invitation")?.getAttribute("data-paper-palette")).toBe("template");
});
