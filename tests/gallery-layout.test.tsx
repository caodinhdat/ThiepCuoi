// @vitest-environment jsdom
import {afterEach,describe,expect,it,vi} from "vitest";
import {cleanup,fireEvent,render,screen,within} from "@testing-library/react";
import {Album} from "../app/components/Album";
import {GalleryLayoutPicker} from "../app/components/GalleryLayoutPicker";
import {galleryLayout,galleryLayouts,isGalleryLayout} from "../app/lib/gallery-layout";
import {albumArt} from "../app/lib/wedding";
afterEach(cleanup);
describe("V30 photo gallery layouts",()=>{
  it("only accepts published layout IDs; missing or hostile inputs resolve safely",()=>{
    expect(galleryLayouts).toHaveLength(6);
    for(const item of galleryLayouts){expect(isGalleryLayout(item.id)).toBe(true);expect(galleryLayout(item.id)).toBe(item.id)}
    for(const invalid of [null,undefined,"url(https://evil.test)",'arch" onclick="x',{},0]){
      expect(isGalleryLayout(invalid)).toBe(false);expect(galleryLayout(invalid)).toBe("template");
    }
  });
  it("keeps the original album when opening an older snapshot",()=>{
    const {container}=render(<Album ids={["couple","lotus"]}/>);
    expect(container.querySelector(".storybook-gallery")?.getAttribute("data-gallery-layout")).toBe("template");
    expect(screen.getAllByRole("button",{name:/Phóng to/})).toHaveLength(2);
  });
  it("renders all non-cinema options with the same photo sources and honest alt text",()=>{
    for(const item of galleryLayouts.filter(v=>v.id!=="cinema")){
      const {container,unmount}=render(<Album ids={["couple","giay-hoa","lotus"]} layout={item.id}/>);
      expect(container.querySelector(".gallery-grid")?.getAttribute("data-gallery-layout")).toBe(item.id);
      expect(screen.getAllByRole("img").map(x=>x.getAttribute("src"))).toEqual(["couple","giay-hoa","lotus"].map(id=>albumArt.find(a=>a.id===id)?.src));
      expect(screen.getAllByRole("img").map(x=>x.getAttribute("alt"))).toEqual(["couple","giay-hoa","lotus"].map(id=>albumArt.find(a=>a.id===id)?.name));
      unmount();
    }
  });
  it("keeps manual film navigation distinct from the lightbox and restores focus",()=>{
    const {container}=render(<Album ids={["couple","lotus","ban-in"]} layout="cinema"/>);
    expect(container.querySelector(".album-cinema-count")?.textContent).toContain("01 / 03");
    expect(screen.getAllByRole("img")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button",{name:"Ảnh album tiếp"}));
    expect(container.querySelector(".album-cinema-count")?.textContent).toContain("02 / 03");
    fireEvent.click(screen.getByRole("button",{name:/Xem ảnh album 3:/}));
    expect(container.querySelector(".album-cinema-count")?.textContent).toContain("03 / 03");
    fireEvent.click(screen.getByRole("button",{name:"Ảnh album tiếp"}));
    expect(container.querySelector(".album-cinema-count")?.textContent).toContain("01 / 03");
    const trigger=screen.getByRole("button",{name:/Phóng to Cùng nhau/});
    fireEvent.click(trigger);
    const box=screen.getByRole("dialog",{name:"Xem ảnh cưới"});
    expect(within(box).getByRole("img").getAttribute("alt")).toMatch(/Cùng nhau/);
    fireEvent.keyDown(box,{key:"ArrowRight"});
    expect(within(box).getByRole("img").getAttribute("alt")).toMatch(/Ngôi nhà/);
    fireEvent.keyDown(box,{key:"Escape"});
    expect(container.querySelector("dialog")?.hasAttribute("open")).toBe(false);
    expect(document.activeElement).toBe(trigger);
    expect(container.querySelector(".album-cinema-count")?.textContent).toContain("01 / 03");
  });
  it("handles unchanged one photo and empty albums without fake content",()=>{
    const {rerender}=render(<Album ids={["couple"]} layout="cinema"/>);
    expect((screen.getByRole("button",{name:"Ảnh album trước"}) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button",{name:"Ảnh album tiếp"}) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByRole("button",{name:/Xem ảnh album/})).toBeNull();
    rerender(<Album ids={[]} layout="cinema"/>);
    expect(screen.getByText("Chưa có ảnh.")).toBeTruthy();
    expect(screen.queryByRole("img")).toBeNull();
  });
  it("uses the existing owner media path, and has a readable missing photo state",()=>{
    render(<Album ids={["couple"]} uploaded={["f".repeat(32)]} slug="synthetic" layout="arch"/>);
    const photo=screen.getByRole("img",{name:"Ảnh cưới 1"});
    expect(photo.getAttribute("src")).toBe("/m/synthetic/"+"f".repeat(32));
    fireEvent.error(photo);
    expect(screen.getByRole("img",{name:"Ảnh cưới 1 — ảnh không khả dụng"})).toBeTruthy();
    expect(screen.getByText("Ảnh chưa thể hiển thị")).toBeTruthy();
    expect(screen.getByText("Album ảnh cưới")).toBeTruthy();
  });
  it("offers native named radios and sends only a bounded ID via the picker",()=>{
    const onChange=vi.fn();
    const {rerender}=render(<GalleryLayoutPicker onChange={onChange}/>);
    expect(screen.getAllByRole("radio")).toHaveLength(6);
    expect((screen.getByRole("radio",{name:"Mặc định của mẫu"}) as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByRole("radio",{name:"Khung vòm"}));
    expect(onChange).toHaveBeenCalledWith("arch");
    rerender(<GalleryLayoutPicker value="arch" onChange={onChange}/>);
    expect((screen.getByRole("radio",{name:"Khung vòm"}) as HTMLInputElement).checked).toBe(true);
  });
});
