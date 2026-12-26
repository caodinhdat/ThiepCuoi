// @vitest-environment jsdom
import {afterEach,describe,expect,it,vi} from "vitest";
import {compressBitmap,decodePhoto,validatePhotoFile} from "../app/lib/image-client";
import {MEDIA_MAX_BYTES} from "../app/lib/media";
describe("V22 crop encoding and resource disposal",()=>{
 afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals()});
 it("does not decode zero length, wrong MIME, or oversized files",async()=>{
  const create=vi.fn();vi.stubGlobal("createImageBitmap",create);
  await expect(decodePhoto(new File([],"empty.jpg",{type:"image/jpeg"}))).rejects.toThrow();
  await expect(decodePhoto(new File(["html"],"x.html",{type:"text/html"}))).rejects.toThrow();
  expect(()=>validatePhotoFile(new File([new Uint8Array(8*1024*1024+1)],"large.jpg",{type:"image/jpeg"}))).toThrow();
  expect(create).not.toHaveBeenCalled();
 });
 it("closes a too-large decoded bitmap",async()=>{
  const close=vi.fn();vi.stubGlobal("createImageBitmap",vi.fn(async()=>({width:8000,height:6000,close})));
  await expect(decodePhoto(new File(["jpg"],"large.jpg",{type:"image/jpeg"}))).rejects.toThrow("độ phân giải");
  expect(close).toHaveBeenCalledTimes(1);
 });
 it("uses only JPEG, retries bounded quality and lower dimension, clears offscreen canvas",async()=>{
  const bitmap={width:2400,height:1800,close:vi.fn()} as unknown as ImageBitmap;
  const draw=vi.fn();vi.spyOn(HTMLCanvasElement.prototype,"getContext").mockImplementation(()=>({drawImage:draw,fillRect:vi.fn(),fillStyle:""} as any));
  let canvas:HTMLCanvasElement|undefined;const tries:number[][]=[];
  vi.spyOn(HTMLCanvasElement.prototype,"toBlob").mockImplementation(function(this:HTMLCanvasElement,cb,type,quality){
   canvas=this;expect(type).toBe("image/jpeg");tries.push([this.width,this.height,quality!]);
   cb(new Blob([new Uint8Array(tries.length<4?MEDIA_MAX_BYTES+1:MEDIA_MAX_BYTES)],{type}));
  });
  const output=await compressBitmap(bitmap,{format:"square",x:100,y:0,zoom:100});
  expect(output.size).toBe(MEDIA_MAX_BYTES);expect(tries).toEqual([[1600,1600,.84],[1600,1600,.68],[1600,1600,.5],[1200,1200,.84]]);
  expect(draw).toHaveBeenLastCalledWith(bitmap,600,0,1800,1800,0,0,1200,1200);expect(canvas?.width).toBe(0);expect(canvas?.height).toBe(0);
 });
});
