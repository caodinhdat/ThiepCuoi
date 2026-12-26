// @vitest-environment jsdom
import {afterEach,it,expect,vi} from "vitest";
import {cleanup,render,screen,fireEvent,waitFor} from "@testing-library/react";
import {SessionControls} from "../app/components/SessionControls";
import {PrivilegeAudit} from "../app/components/PrivilegeAudit";
afterEach(()=>{cleanup();vi.unstubAllGlobals()});
it("confirms all-device logout without sending on cancel; exposes failure without hiding the controls",async()=>{
 const fetcher=vi.fn(async()=>Response.json({error:"Hệ thống tạm bận. Thử lại sau."},{status:503}));vi.stubGlobal("fetch",fetcher);
 render(<SessionControls/>);
 fireEvent.click(screen.getByRole("button",{name:"Đăng xuất tất cả thiết bị"}));
 expect(screen.getByRole("group",{name:"Xác nhận đăng xuất tất cả thiết bị"})).toBeTruthy();
 fireEvent.click(screen.getByRole("button",{name:"Hủy",exact:true}));expect(fetcher).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole("button",{name:"Đăng xuất tất cả thiết bị"}));fireEvent.click(screen.getByRole("button",{name:"Xác nhận đăng xuất tất cả"}));
 await waitFor(()=>expect(screen.getByRole("alert").textContent).toMatch(/tạm bận/));
 expect(fetcher).toHaveBeenCalledWith("/api/auth/logout-all",expect.objectContaining({method:"POST",credentials:"same-origin",body:JSON.stringify({confirmed:true})}));
 expect(screen.getByRole<HTMLButtonElement>("button",{name:"Xác nhận đăng xuất tất cả"}).disabled).toBe(false);
});
it("displays bounded audit context and cap warning without sensitive identifiers in the visual list",()=>{
 render(<PrivilegeAudit audit={{total:1800,rows:[{actorId:"A".repeat(22),targetId:"B".repeat(22),revision:2,oldPlan:"free",newPlan:"couple",oldUntil:0,newUntil:1790000000000,changedAt:1789000000000}]}}/>);
 expect(screen.getByRole("alert").textContent).toMatch(/Gần đầy nhật ký/);
 expect(screen.getByText(/Cặp đôi/)).toBeTruthy();
 expect(screen.getByText(/Admin AAAAAAAA/)).toBeTruthy();
 expect(screen.queryByText(/AAAAAAAAAAAAAAAAAAAAAA/)).toBeNull();
 expect(screen.getByText(/Không tự xóa lịch sử/)).toBeTruthy();
});
