// @vitest-environment jsdom
import {afterEach,expect,it} from "vitest";
import {cleanup,render,screen,fireEvent,within} from "@testing-library/react";
import {MemoryRouter} from "react-router";
import {StudioPortfolio} from "../app/components/StudioPortfolio";
import {WorkspaceNav} from "../app/components/WorkspaceNav";
import {ViewerContext} from "../app/components/ViewerContext";
import type {Viewer} from "../app/lib/access";
import type {PortfolioProject} from "../app/lib/studio-portfolio";
afterEach(cleanup);
const fixture:PortfolioProject={slug:"A".repeat(22),groom:"Đặng Thiên Anh",bride:"Ngọc Hà",date:"2027-01-20",published:false,status:"new",privateNote:"",publicBrand:"",revision:0};
it("only displays portfolio nav to Studio and admin, not Couple/free/guest",()=>{
 for(const viewer of [{kind:"guest",plan:"free",until:0},{kind:"free",plan:"free",until:0},{kind:"paid",plan:"couple",until:Date.now()+60000},{kind:"paid",plan:"studio",until:Date.now()+60000},{kind:"admin",plan:"free",until:0}] as Viewer[]){
  const result=render(<MemoryRouter><ViewerContext.Provider value={viewer}><WorkspaceNav/></ViewerContext.Provider></MemoryRouter>);
  expect(!!screen.queryByRole("link",{name:"Dự án khách hàng"})).toBe(viewer.kind==="admin"||(viewer.kind==="paid"&&viewer.plan==="studio"));result.unmount()
 }
});
it("filters names without Vietnamese accents, prevents draft delivery and public branding",()=>{
 render(<MemoryRouter><StudioPortfolio initial={[fixture,{...fixture,slug:"B".repeat(22),groom:"Hải Anh",bride:"Mai Lan",published:true,status:"ready"}]}/></MemoryRouter>);
 fireEvent.change(screen.getByLabelText("Tìm cặp đôi"),{target:{value:"dang thien anh"}});
 expect(screen.getByRole("heading",{name:"Đặng Thiên Anh & Ngọc Hà"})).toBeTruthy();expect(screen.queryByRole("heading",{name:"Hải Anh & Mai Lan"})).toBeNull();
 const card=screen.getByRole("article");fireEvent.click(within(card).getByText("Cập nhật tiến độ và ghi chú"));
 const select=within(card).getByLabelText("Trạng thái bàn giao") as HTMLSelectElement;expect(select.querySelector<HTMLOptionElement>('option[value="delivered"]')?.disabled).toBe(true);
 fireEvent.click(within(card).getByText("Thương hiệu trên thiệp khách"));
 fireEvent.change(within(card).getByLabelText("Tên studio công khai"),{target:{value:"Mây Wedding"}});
 expect((within(card).getByRole("button",{name:"Công khai tên studio"}) as HTMLButtonElement).disabled).toBe(true);
 expect(within(card).queryByRole("button",{name:"Sao chép link bàn giao"})).toBeNull();
 fireEvent.change(screen.getByLabelText("Tìm cặp đôi"),{target:{value:""}});
 fireEvent.change(screen.getByLabelText("Tiến độ",{exact:true}),{target:{value:"ready"}});
 expect(screen.getByRole("heading",{name:"Hải Anh & Mai Lan"})).toBeTruthy();
 expect(screen.queryByRole("heading",{name:"Đặng Thiên Anh & Ngọc Hà"})).toBeNull();
});
