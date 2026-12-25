// @vitest-environment jsdom
import {afterEach,expect,it,vi} from "vitest";
import {cleanup,fireEvent,render,screen,waitFor} from "@testing-library/react";
import {MemoryRouter} from "react-router";
import {PlanChooser} from "../app/components/PlanChooser";
import {post} from "../app/lib/client-api";
vi.mock("../app/lib/client-api",()=>({post:vi.fn()}));
afterEach(()=>{cleanup();vi.clearAllMocks()});
it("updates a public estimate without contacting the backend",()=>{
 render(<MemoryRouter><PlanChooser/></MemoryRouter>);
 fireEvent.click(screen.getByRole("radio",{name:/Studio/}));
 fireEvent.change(screen.getByLabelText("Số thiệp dự kiến mỗi tháng"),{target:{value:"6"}});
 expect(screen.getByText("798.000 ₫",{exact:false})).toBeTruthy();
 expect(screen.getByRole("link",{name:"Vào không gian quản lý"}).getAttribute("href")).toBe("/studio/billing?plan=studio&quantity=6");
 expect(post).not.toHaveBeenCalled();
});
it("saves only plan and quantity with revision, and handles a stale update",async()=>{
 vi.mocked(post).mockRejectedValueOnce(new Error("Lựa chọn đã thay đổi. Tải lại trước khi lưu.")).mockResolvedValueOnce({choice:{plan:"couple",quantity:2,revision:1,updatedAt:123}});
 render(<MemoryRouter><PlanChooser owner/></MemoryRouter>);
 fireEvent.click(screen.getByRole("radio",{name:/Cặp đôi/}));
 fireEvent.change(screen.getByLabelText("Số thiệp dự kiến"),{target:{value:"2"}});
 fireEvent.click(screen.getByRole("button",{name:"Lưu nhu cầu"}));
 await waitFor(()=>expect(screen.getByRole("alert").textContent).toContain("Tải lại"));
 fireEvent.click(screen.getByRole("button",{name:"Lưu nhu cầu"}));
 await waitFor(()=>expect(screen.getByRole("status").textContent).toContain("Không có đơn hàng"));
 expect(post).toHaveBeenLastCalledWith("/api/studio/plan-save",{plan:"couple",quantity:2,revision:0});
 expect((screen.getByRole("button",{name:"Lưu nhu cầu"}) as HTMLButtonElement).disabled).toBe(true);
});
