// @vitest-environment jsdom
import React from "react";
import {describe,it,expect,afterEach} from "vitest";
import {cleanup,fireEvent,render,screen,within} from "@testing-library/react";
import {MemoryRouter} from "react-router";
import {canonicalBackgroundUrl,parseBackgroundAudio} from "../app/lib/background-audio";
import {parseDraft,initialDraft} from "../app/lib/lifecycle";
import {liteDraft} from "../app/lib/guest-lite";
import {HomeEditor} from "../app/routes/home";
import {Invitation} from "../app/components/Invitation";
afterEach(cleanup);
const source={url:"https://audio.example.com/wedding/song.mp3",title:"Bản gốc",authorized:true as const};
describe("V37 direct soundtrack",()=>{
 it("validates direct audio source; canonicalizes own catalog link",()=>{
  expect(canonicalBackgroundUrl("https://thiepcuoi.caodat2210.workers.dev/music/binh-minh.mp3")).toBe("/music/binh-minh.mp3");
  expect(parseBackgroundAudio(source)).toEqual(source);
  for(const url of ["http://audio.example.com/a.mp3","https://audio.example.com/a.mp3?secret=x","https://audio.example.com/a.mp3#x","https://audio.example.com/u/../a.mp3","https://audio.example.com/%2E%2E/a.mp3","https://192.168.1.2/a.mp3","https://[::1]/a.mp3","https://localhost/a.mp3","https://foo.internal/a.mp3","https://a:secret@audio.example.com/a.mp3","https://audio.example.com:123/a.mp3","https://open.spotify.com/track/something","https://www.youtube.com/song.mp3","https://stream.googlevideo.com/foo.mp3","https://audio.example.com/a.html","data:audio/mpeg;base64,a","//audio.example.com/a.mp3","/api/music.mp3","https://thiepcuoi.caodat2210.workers.dev/api/foo.mp3"])
   expect(canonicalBackgroundUrl(url),url).toBeNull();
  expect(parseBackgroundAudio({...source,authorized:false})).toBeNull();
  expect(parseBackgroundAudio({...source,unexpected:1})).toBeNull();
 });
 it("persists source in draft with unique selection, excludes from lite",()=>{
  const d=initialDraft();d.wedding.details!.backgroundAudio=source;
  const parsed=parseDraft(d)!;expect(parsed.wedding.details?.backgroundAudio).toEqual(source);expect(parsed.wedding.details?.music).toBe("none");
  expect(liteDraft(parsed).wedding.details?.backgroundAudio).toBeUndefined();
  d.wedding.details!.backgroundAudio={...source,url:"javascript:alert(1)"};expect(parseDraft(d)).toBeNull();
 });
 it("does not make external audio available to browser before user interaction",()=>{
  const d=initialDraft();d.wedding.details!.backgroundAudio=source;
  d.wedding.details!.musicLink={url:"https://www.youtube.com/watch?v=ABCDEFGHIJK",title:"Old link"};
  const {container}=render(<Invitation wedding={d.wedding} template="do-son"/>);
  expect(screen.getByRole("button",{name:"Mở thiệp & nghe nhạc"})).toBeTruthy();
  expect(container.querySelector("audio")?.getAttribute("src")).toBeNull();
  expect(container.querySelector("audio")?.getAttribute("crossorigin")).toBe("anonymous");
  fireEvent.click(screen.getByRole("button",{name:"Mở thiệp không nhạc"}));
  expect(container.querySelector("audio")?.getAttribute("src")).toBeNull();
  expect(container.querySelector(".song-dedication")).toBeNull();
 });
 it("selects sample link as actual background and chooses catalog track instead",()=>{
  render(<MemoryRouter><HomeEditor/></MemoryRouter>);
  fireEvent.click(screen.getByRole("button",{name:/Gắn link bài hát/}));
  const direct=screen.getByRole("region",{name:"Gắn link phát nhạc nền"});
  fireEvent.click(within(direct).getByRole("button",{name:"Dùng link nhạc mẫu của Hỷ Studio"}));
  fireEvent.click(within(direct).getByRole("button",{name:"Dùng làm nhạc nền"}));
  const catalog=screen.getByRole("region",{name:"Kho nhạc nền"});
  expect(catalog.querySelector("audio")?.getAttribute("src")).toBe("/music/binh-minh.mp3");
  expect(within(catalog).getByRole("radio",{name:/Không nhạc/})).not.toHaveProperty("checked",true);
  fireEvent.click(within(catalog).getByRole("radio",{name:/Hẹn ước/}));
  expect(catalog.querySelector("audio")?.getAttribute("src")).toBe("/music/hen-uoc.mp3");
  expect(within(direct).queryByRole("button",{name:"Bỏ nhạc từ link"})).toBeNull();
 });
});
