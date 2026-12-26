import {describe,it,expect} from "vitest";
import {photoCropRect,cropOutputSize,originalCrop} from "../app/lib/image-crop";
describe("V22 photo framing",()=>{
 it("never crops or zooms original/QR, including unusual or forged settings",()=>{
  expect(photoCropRect(120,80,{format:"original",x:0,y:100,zoom:200})).toEqual({x:0,y:0,width:120,height:80});
  expect(photoCropRect(120,80,{...originalCrop,format:"unknown" as any})).toEqual({x:0,y:0,width:120,height:80});
 });
 it("centers portrait crop then allows moving left or right, keeping the crop inside source",()=>{
  const crop={format:"portrait" as const,x:50,y:50,zoom:100};
  expect(photoCropRect(120,90,crop)).toEqual({x:30,y:0,width:60,height:90});
  expect(photoCropRect(120,90,{...crop,x:0})).toEqual({x:0,y:0,width:60,height:90});
  expect(photoCropRect(120,90,{...crop,x:100})).toEqual({x:60,y:0,width:60,height:90});
 });
 it("keeps zoom and position bounded, can move vertically on tall image",()=>{
  const crop={format:"landscape" as const,x:100,y:100,zoom:200};
  expect(photoCropRect(120,180,crop)).toEqual({x:60,y:135,width:60,height:45});
  expect(photoCropRect(120,180,{...crop,x:Infinity,y:-100,zoom:999})).toEqual({x:30,y:0,width:60,height:45});
  const invalid=photoCropRect(120,180,{...crop,x:NaN,y:NaN,zoom:NaN});
  expect(invalid).toEqual({x:0,y:45,width:120,height:90});
 });
 it("preserves aspect as closely as integer canvas permits and never upscales",()=>{
  expect(cropOutputSize(photoCropRect(4000,3000,{format:"square",x:50,y:50,zoom:100}),1600)).toEqual({width:1600,height:1600});
  expect(cropOutputSize(photoCropRect(120,80,originalCrop),1600)).toEqual({width:120,height:80});
  expect(()=>photoCropRect(0,1,originalCrop)).toThrow();
 });
});
