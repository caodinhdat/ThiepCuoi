import {describe,it,expect} from "vitest";
import {readFileSync} from "node:fs";
import {jpegDimensions,parseProfile,MEDIA_MAX_BYTES} from "../app/lib/media";
import {parseDraft,initialDraft} from "../app/lib/lifecycle";
describe("V5 media input and private profile",()=>{
 const jpeg=new Uint8Array(readFileSync(new URL("./fixtures/synthetic.jpg",import.meta.url)));
 it("accepts a bounded JPEG with dimensions; rejects oversized/truncated/wrong formats",()=>{
  expect(jpegDimensions(jpeg)).toEqual({width:120,height:80});
  expect(jpegDimensions(jpeg.slice(0,-2))).toBeNull();
  expect(jpegDimensions(new Uint8Array(MEDIA_MAX_BYTES+1))).toBeNull();
  expect(jpegDimensions(new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'/>"))).toBeNull();
 });
 it("rejects EXIF metadata segments, unsupported dimensions and duplicate references",()=>{
  const modified=new Uint8Array(jpeg.length+6);modified.set(jpeg.slice(0,2));modified.set([255,225,0,4,0,0],2);modified.set(jpeg.slice(2),8);expect(jpegDimensions(modified)).toBeNull();
  const wide=jpeg.slice();for(let i=0;i<wide.length-8;i++){if(wide[i]===255&&wide[i+1]===192){wide[i+7]=0x10;wide[i+8]=0;break}}expect(jpegDimensions(wide)).toBeNull();
  const draft=initialDraft();draft.wedding.details!.photos=["A".repeat(22),"A".repeat(22)];expect(parseDraft(draft)).toBeNull();draft.wedding.details!.photos=["/evil.svg"];expect(parseDraft(draft)).toBeNull();
 });
 it("validates profile and defaults old drafts to zero photos",()=>{
  expect(parseProfile({displayName:" Đặng Thị ",workspaceName:" Studio Mộc ",workspaceType:"studio"})).toEqual({displayName:"Đặng Thị",workspaceName:"Studio Mộc",workspaceType:"studio"});
  expect(parseProfile({displayName:"",workspaceName:"",workspaceType:"studio"})).toBeNull();
  expect(parseProfile({displayName:"",workspaceName:"X",workspaceType:["studio"]})).toBeNull();
  const draft=initialDraft();const details={...draft.wedding.details};delete details.photos;expect(parseDraft({...draft,wedding:{...draft.wedding,details}})?.wedding.details?.photos).toEqual([]);
 });
})
