import {describe,expect,it} from "vitest";
import jsQR from "jsqr";
import {invitationQrPixels,invitationUrl,personalInvitationText,copyShareText} from "../app/lib/invitation-share";
describe("local invitation share and QR",()=>{
 const slug="A".repeat(22),guest="B".repeat(22);
 it("strips unrelated query strings, names and paths; preserves only intended token",()=>{
  const page="https://hy.example/studio/"+slug+"?private=secret#unrelated";
  expect(invitationUrl(page,slug)).toBe("https://hy.example/i/"+slug);
  const url=invitationUrl(page,slug,guest);
  expect(url).toBe("https://hy.example/i/"+slug+"?guest="+guest);
  expect(personalInvitationText("Nguyễn Văn An",url)).toContain("Nguyễn Văn An");
  expect(personalInvitationText("Nguyễn Văn An",url)).toContain(url);
  expect(url).not.toContain("Nguyễn");
  expect(()=>invitationUrl(page,slug,"invalid")).toThrow();
 });
 it.each([false,true])("independently decodes exact generic and personal URLs (demo=%s)",isDemo=>{
  const page="https://hy.example/preview/index.html?secret=leak#/studio/"+slug;
  for(const id of [undefined,guest]){
   const url=invitationUrl(page,slug,id,isDemo);
   if(isDemo)expect(url).toBe("https://hy.example/preview/index.html#/i/"+slug+(id?"?guest="+id:""));
   const {pixels,size}=invitationQrPixels(url);
   expect(pixels[0]).toBe(255);expect(pixels[3]).toBe(255);
   expect(jsQR(pixels,size,size)?.data).toBe(url);
  }
 });
 it("reports clipboard failure for selectable fallback",async()=>{expect(await copyShareText("test")).toBe(false)});
});
