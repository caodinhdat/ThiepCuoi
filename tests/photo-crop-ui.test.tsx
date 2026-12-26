// @vitest-environment jsdom
import {describe,it,expect,vi,afterEach,beforeEach} from "vitest";
import {render,screen,fireEvent,waitFor,cleanup} from "@testing-library/react";
import {MemoryRouter} from "react-router";
import {ProjectAlbum} from "../app/components/ProjectAlbum";
import {initialDraft,type StudioRecord} from "../app/lib/lifecycle";
import * as clientApi from "../app/lib/client-api";
import * as imageClient from "../app/lib/image-client";

const record:StudioRecord={slug:"S".repeat(22),draft:initialDraft(),revision:1,published:false,responseCount:0,updatedAt:1};
describe("V22 photo consent and explicit local crop",()=>{
 const bitmap={width:120,height:90,close:vi.fn()} as unknown as ImageBitmap;
 const draw=vi.fn(),fill=vi.fn();
 beforeEach(()=>{
  vi.stubGlobal("createImageBitmap",vi.fn(async()=>bitmap));
  vi.spyOn(HTMLCanvasElement.prototype,"getContext").mockImplementation(()=>({drawImage:draw,fillRect:fill,fillStyle:""} as any));
  vi.spyOn(imageClient,"compressBitmap").mockResolvedValue(new Blob(["jpg"],{type:"image/jpeg"}));
  vi.spyOn(clientApi,"uploadPhoto").mockResolvedValue({id:"P".repeat(22),width:60,height:90,bytes:3,createdAt:1});
 });
 afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals();vi.clearAllMocks()});
 function mount(available=true){return render(<MemoryRouter><ProjectAlbum record={record} available={available}/></MemoryRouter>)}
 const file=()=>new File(["photo"],"test.jpg",{type:"image/jpeg"});
 it("keeps disabled media state closed",()=>{mount(false);expect(screen.queryByLabelText("Chọn ảnh tải lên")).toBeNull()});
 it("shows local preview after consent, only uploads the selected crop once explicitly confirmed",async()=>{
  mount();const input=screen.getByLabelText("Chọn ảnh tải lên") as HTMLInputElement;
  expect(input.disabled).toBe(true);fireEvent.click(screen.getByLabelText("Tôi có quyền sử dụng và chia sẻ ảnh này."));expect(input.disabled).toBe(false);
  fireEvent.change(input,{target:{files:[file()]}});
  await waitFor(()=>expect((screen.getByRole("button",{name:"Dùng ảnh này & tải lên"}) as HTMLButtonElement).disabled).toBe(false));
  expect(clientApi.uploadPhoto).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("radio",{name:"Dọc 2:3 (bìa)"}));
  fireEvent.change(screen.getByRole("slider",{name:/Căn trái/}),{target:{value:"100"}});
  expect(draw).toHaveBeenLastCalledWith(bitmap,60,0,60,90,0,0,60,90);
  fireEvent.click(screen.getByRole("button",{name:"Dùng ảnh này & tải lên"}));
  await waitFor(()=>expect(screen.getByText(/Đã tải ảnh/)).toBeDefined());
  expect(imageClient.compressBitmap).toHaveBeenCalledWith(bitmap,{format:"portrait",x:100,y:50,zoom:100});
  expect(clientApi.uploadPhoto).toHaveBeenCalledTimes(1);
  // The upload notice can commit before the unmounted crop editor runs its passive cleanup.
  await waitFor(()=>expect(bitmap.close).toHaveBeenCalled());
 });
 it("cancel or withdraw consent discards local bitmap without upload",async()=>{
  mount();const consent=screen.getByLabelText("Tôi có quyền sử dụng và chia sẻ ảnh này.");fireEvent.click(consent);
  const input=screen.getByLabelText("Chọn ảnh tải lên");
  fireEvent.change(input,{target:{files:[file()]}});
  await waitFor(()=>expect(screen.getByRole("img",{name:"Xem trước ảnh sau khi căn"})).toBeDefined());
  expect(screen.getByRole("radio",{name:"Giữ nguyên / QR"})).toHaveProperty("checked",true);
  fireEvent.click(consent);expect(screen.queryByRole("heading",{name:"Xem & căn ảnh trước khi tải"})).toBeNull();expect(clientApi.uploadPhoto).not.toHaveBeenCalled();expect(bitmap.close).toHaveBeenCalled();
 });
});
