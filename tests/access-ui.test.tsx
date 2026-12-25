// @vitest-environment jsdom
import {afterEach,expect,it} from "vitest";
import {cleanup,render,screen} from "@testing-library/react";
import {MemoryRouter} from "react-router";
import {ViewerContext} from "../app/components/ViewerContext";
import {ProductNav} from "../app/components/ProductNav";
import {WorkspaceNav} from "../app/components/WorkspaceNav";
import {ResponseManager} from "../app/components/ResponseManager";
import {type Viewer} from "../app/lib/access";
afterEach(cleanup);
it("only renders the admin config navbar entry for administrators",()=>{
 const renderNav=(viewer:Viewer)=>render(<MemoryRouter><ViewerContext.Provider value={viewer}><ProductNav/><WorkspaceNav/></ViewerContext.Provider></MemoryRouter>);
 for(const kind of ["guest","free","paid"] as const){const {unmount}=renderNav({kind,plan:kind==="paid"?"couple":"free",until:0});expect(screen.queryAllByRole("link",{name:/Cấu hình/})).toHaveLength(0);unmount()}
 renderNav({kind:"admin",plan:"free",until:0});expect(screen.getAllByRole("link",{name:/Cấu hình/})).toHaveLength(2);
});
it("renders all-RSVP export only for active elevated viewers",()=>{
 const renderPanel=(viewer:Viewer)=>render(<MemoryRouter><ViewerContext.Provider value={viewer}><ResponseManager slug={"A".repeat(22)} total={1}/></ViewerContext.Provider></MemoryRouter>);
 const free=renderPanel({kind:"free",plan:"free",until:0});expect(screen.queryByRole("button",{name:"Xuất CSV toàn bộ"})).toBeNull();free.unmount();
 renderPanel({kind:"paid",plan:"couple",until:Date.now()+1000});expect(screen.getByRole("button",{name:"Xuất CSV toàn bộ"})).toBeTruthy();
});
