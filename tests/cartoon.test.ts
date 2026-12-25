import {describe,it,expect} from "vitest";
import {statSync,readFileSync} from "node:fs";
import {albumArt,defaultDetails} from "../app/lib/wedding";
describe("V7 default painted storybook gallery",()=>{
 it("preserves existing stored IDs but replaces both visual placeholders with original WebP",()=>{
  expect(defaultDetails().album).toEqual(["couple","lotus"]);
  for(const id of defaultDetails().album){
   const art=albumArt.find(x=>x.id===id)!;
   expect(art.src).toMatch(/^\/art\/cartoon\/.+\.webp$/);
   const url=new URL("../public"+art.src,import.meta.url);
   expect(statSync(url).size).toBeLessThan(240*1024);
   expect(readFileSync(url).subarray(8,12).toString("ascii")).toBe("WEBP");
  }
 })
})

import {previewGuestImport} from "../app/lib/lifecycle";
it("accepts two columns pasted directly from Excel as TSV",()=>{
 const preview=previewGuestImport("Tên khách\tNhóm\nNguyễn Văn An\tBạn bè\nTrần Thị Mai\tGia đình",[]);
 expect(preview.errors).toEqual([]);
 expect(preview.guests).toEqual([{name:"Nguyễn Văn An",group:"Bạn bè"},{name:"Trần Thị Mai",group:"Gia đình"}]);
 expect(previewGuestImport("\tGia đình",[]).errors.length).toBeGreaterThan(0);
});
