import {verifyTurnstile} from "../app/server/security.server";
import {describe,it,expect} from "vitest";
import {readFileSync} from "node:fs";
import {safeGuestJpeg,stripGuestJpegMetadata,parseMemorySettings} from "../app/lib/memory";
describe("guest memory media",()=>{
 it("accepts only bounded baseline JPEG with no metadata segments or trailing content",()=>{
  const jpeg=readFileSync(new URL("./fixtures/synthetic.jpg",import.meta.url));
  expect(safeGuestJpeg(jpeg)).toBe(true);
  const metadata=Buffer.from([0xff,0xe2,0,5,65,66,67]);
  const withMetadata=Buffer.concat([jpeg.subarray(0,2),metadata,jpeg.subarray(2)]);
  expect(safeGuestJpeg(withMetadata)).toBe(false);expect(safeGuestJpeg(stripGuestJpegMetadata(withMetadata)!)).toBe(true);
  expect(safeGuestJpeg(Buffer.concat([jpeg.subarray(0,-2),metadata,jpeg.subarray(-2)]))).toBe(false);
  expect(safeGuestJpeg(Buffer.concat([jpeg,Buffer.from([0xff,0xd9])]))).toBe(false);
  expect(safeGuestJpeg(new Uint8Array(307201))).toBe(false);
 });
 it("requires revision and rejects uploads when memory off",()=>{
  expect(parseMemorySettings({enabled:true,allowUpload:true,revision:0,inviteRevision:3})).toEqual({enabled:true,allowUpload:true,revision:0,inviteRevision:3});
  expect(parseMemorySettings({enabled:false,allowUpload:true,revision:0,inviteRevision:3})).toBeNull();
  expect(parseMemorySettings({enabled:true,allowUpload:false,revision:-1,inviteRevision:3})).toBeNull();
  expect(parseMemorySettings({enabled:true,allowUpload:false,revision:0})).toBeNull();
 })
});

it("does not accept an RSVP verification token for memory photo upload",async()=>{
 const slug="a".repeat(22),req=new Request("https://example.test/api/memory/"+slug+"/upload"),env={TURNSTILE_SECRET:"fixture-secret"};
 const stub=async()=>Response.json({success:true,hostname:"example.test",action:"rsvp",cdata:slug});
 expect(await verifyTurnstile(req,env,"fixture-token",slug,stub as typeof fetch,"memory_upload")).toBe(false);
 const memory=async()=>Response.json({success:true,hostname:"example.test",action:"memory_upload",cdata:slug});
 expect(await verifyTurnstile(req,env,"fixture-token",slug,memory as typeof fetch,"memory_upload")).toBe(true);
 expect(await verifyTurnstile(req,env,"fixture-token","b".repeat(22),memory as typeof fetch,"memory_upload")).toBe(false);
});
