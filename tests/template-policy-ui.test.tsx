// @vitest-environment jsdom
import {afterEach,it,expect} from "vitest";
import {cleanup,render,screen,within,fireEvent} from "@testing-library/react";
import {MemoryRouter} from "react-router";
import {CatalogScreen} from "../app/routes/catalog";
import {LandingScreen} from "../app/routes/landing";
import {ViewerContext} from "../app/components/ViewerContext";
import {defaultPolicies} from "../app/lib/template-policy";
const policies=defaultPolicies().map(p=>p.id==="lua-son"?{...p,tier:"paid" as const}:p.id==="da-tiec"?{...p,visible:false}:p);
afterEach(cleanup);
it("shows premium preview without creation to free user and filters hidden templates",()=>{
 const {container}=render(<MemoryRouter><ViewerContext.Provider value={{kind:"free",plan:"free",until:0}}><CatalogScreen policies={policies}/></ViewerContext.Provider></MemoryRouter>);
 const card=Array.from(container.querySelectorAll("article")).find(x=>x.textContent?.includes("Lụa Son"))!;
 expect(within(card).getByRole("link",{name:"Xem gói nâng cao"})).toBeTruthy();
 expect(within(card).queryByRole("link",{name:"Dùng mẫu này"})).toBeNull();
 expect(screen.queryByRole("heading",{name:/Dạ Tiệc/})).toBeNull();
 fireEvent.change(screen.getByLabelText("Quyền mẫu"),{target:{value:"paid"}});expect(container.querySelectorAll("article")).toHaveLength(1);
});
it("lets eligible accounts select premium and landing excludes hidden templates",()=>{
 const {container,unmount}=render(<MemoryRouter><ViewerContext.Provider value={{kind:"paid",plan:"studio",until:999}}><CatalogScreen policies={policies}/></ViewerContext.Provider></MemoryRouter>);
 const card=Array.from(container.querySelectorAll("article")).find(x=>x.textContent?.includes("Lụa Son"))!;expect(within(card).getByRole("link",{name:"Dùng mẫu này"})).toBeTruthy();unmount();
 const landing=render(<MemoryRouter><LandingScreen policies={policies}/></MemoryRouter>);expect(landing.container.querySelectorAll('a[href="/demo?template=da-tiec"]')).toHaveLength(0);
});
