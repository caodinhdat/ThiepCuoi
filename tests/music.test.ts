import {describe,it,expect} from "vitest";
import {parseDraft,initialDraft} from "../app/lib/lifecycle";
import {musicTracks,isMusicId} from "../app/lib/music";
import {readFileSync} from "node:fs";
describe("invitation soundtrack",()=>{
 it("accepts only built-in track IDs or none",()=>{for(const id of ["none",...musicTracks.map(t=>t.id)]){const d=initialDraft();d.wedding.details!.music=id as any;expect(parseDraft(d)?.wedding.details?.music).toBe(id);expect(isMusicId(id)).toBe(true)}});
 it("defaults legacy saved records to silence",()=>{const d=initialDraft();delete (d.wedding.details as any).music;expect(parseDraft(d)?.wedding.details?.music).toBe("none")});
 it("rejects arbitrary URLs, traversal, unknown IDs and null",()=>{for(const music of ["https://evil.example/music.mp3","../../etc/passwd","data:audio/mp3;base64,xxx","unknown",null,42]){const d=initialDraft();(d.wedding.details as any).music=music;expect(parseDraft(d)).toBeNull()}});
 it("ships small nonempty local mp3 files",()=>{for(const track of musicTracks){const b=readFileSync("public"+track.src);expect(b.length).toBeGreaterThan(10000);expect(b.length).toBeLessThan(500000);expect(b.subarray(0,3).toString()).toBe("ID3")}});
});
