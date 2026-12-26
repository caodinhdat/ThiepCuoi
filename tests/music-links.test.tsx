// @vitest-environment jsdom
import React from "react";
import {describe,it,expect,afterEach} from "vitest";
import {render,fireEvent,screen,cleanup,within} from "@testing-library/react";
import {MemoryRouter} from "react-router";
import {HomeEditor} from "../app/routes/home";
import {Invitation} from "../app/components/Invitation";
import {canonicalSongUrl,parseSongLink,musicProviders} from "../app/lib/music-link";
import {filterMusic,musicTracks} from "../app/lib/music";
import {initialDraft,parseDraft} from "../app/lib/lifecycle";
import {liteDraft} from "../app/lib/guest-lite";
import {preflightIssues} from "../app/lib/preflight";
afterEach(cleanup);
const fakeVideo="ABCDEFGHIJK",fakeTrack="Z".repeat(22);
describe("V34 music library and safe external links",()=>{
 it("filters the original local library by accent-insensitive title and mood",()=>{
  expect(musicTracks).toHaveLength(6);
  expect(filterMusic("thu gui nhau","Tất cả").map(t=>t.id)).toEqual(["thu-gui-nhau"]);
  expect(filterMusic("","Tươi vui").map(t=>t.id)).toEqual(["ngay-chung-doi"]);
  expect(filterMusic("unavailable","Tất cả")).toHaveLength(0);
 });
 it("canonicalizes direct official public song-page formats; removes tracking",()=>{
  const cases=[
   ["https://youtu.be/"+fakeVideo+"?si=private-tracking#time","youtube","https://www.youtube.com/watch?v="+fakeVideo],
   ["https://music.youtube.com/watch?v="+fakeVideo+"&si=track","youtube-music","https://music.youtube.com/watch?v="+fakeVideo],
   ["https://m.youtube.com/watch?v="+fakeVideo+"&list=playlist","youtube","https://www.youtube.com/watch?v="+fakeVideo],
   ["https://open.spotify.com/intl-vi/track/"+fakeTrack+"?si=tracker","spotify","https://open.spotify.com/track/"+fakeTrack],
   ["https://music.apple.com/vn/album/ban-nhac-demo/12345?i=67890&uo=4","apple-music","https://music.apple.com/vn/album/ban-nhac-demo/12345?i=67890"],
   ["https://music.apple.com/vn/song/ban-nhac-demo/67890?at=x","apple-music","https://music.apple.com/vn/song/ban-nhac-demo/67890"],
   ["https://soundcloud.com/artista-fictional/track-fictional?utm_source=share","soundcloud","https://soundcloud.com/artista-fictional/track-fictional"],
   ["https://zingmp3.vn/bai-hat/ban-nhac-demo/XYZABC12.html?src=x","zing-mp3","https://zingmp3.vn/bai-hat/ban-nhac-demo/XYZABC12.html"],
   ["https://www.nhaccuatui.com/bai-hat/ban-nhac-demo.ABC123XYZ.html?src=x","nhaccuatui","https://www.nhaccuatui.com/bai-hat/ban-nhac-demo.ABC123XYZ.html"],
  ];
  for(const [raw,provider,url] of cases)expect(canonicalSongUrl(raw)).toEqual({provider,url});
  for(const p of musicProviders){const u=new URL(p.search("a&b"));expect(u.protocol).toBe("https:");expect(u.hostname).toBe(new URL(p.home).hostname);expect(()=>p.search("\ud800")).not.toThrow()}
 });
 it("rejects non-song resources, malformed, unsafe and unbounded input",()=>{
  for(const raw of [null,42,"", "http://open.spotify.com/track/"+fakeTrack,"javascript:alert(1)","data:audio/mpeg;base64,a","https://evil.invalid/file.mp3","https://open.spotify.com.evil.invalid/track/"+fakeTrack,"https://open.spotify.com@evil.invalid/track/"+fakeTrack,"https://user:pass@open.spotify.com/track/"+fakeTrack,"https://open.spotify.com:444/track/"+fakeTrack,"https://open.spotify.com/playlist/"+fakeTrack,"https://spotify.link/abc","https://www.youtube.com/redirect?q=https://evil.invalid","https://www.youtube.com/watch?v="+fakeVideo+"&v=ZZZZZZZZZZZ","https://youtu.be/"+fakeVideo+"/extra","https://www.youtube.com/embed/"+fakeVideo,"https://music.apple.com/vn/album/album/12345","https://music.apple.com/vn/album/album/12345?i=1&i=2","https://soundcloud.app.goo.gl/something","https://soundcloud.com/foo/bar/s-private","https://soundcloud.com/search/sounds","https://soundcloud.com/foo/sets","https://zingmp3.vn/album/demo/XYZABC12.html","https://www.nhaccuatui.com/playlist/demo.ABCDEF.html", "https://music.apple.com/vn/song/a%2Fb/12345","https://www.youtube.com/watch?v="+fakeVideo+"&junk="+"a".repeat(500)])expect(canonicalSongUrl(raw)).toBeNull();
  for(const raw of [null,{},[],{url:"https://youtu.be/"+fakeVideo,title:""},{url:"https://youtu.be/"+fakeVideo,title:"x".repeat(101)},{url:"https://youtu.be/"+fakeVideo,title:"a\nb"},{url:"https://youtu.be/"+fakeVideo,title:"Valid",iframe:"<iframe>"}])expect(parseSongLink(raw)).toBeNull();
 });
 it("round-trips canonical link independently of background; lite and old snapshots omit it",()=>{
  const d=initialDraft();expect(parseDraft(d)?.wedding.details?.musicLink).toBeUndefined();
  d.wedding.details!.music="none";d.wedding.details!.musicLink={url:"https://youtu.be/"+fakeVideo+"?si=tracking",title:"  Nhạc thử  "};
  const parsed=parseDraft(d)!;expect(parsed.wedding.details?.musicLink).toEqual({title:"Nhạc thử",url:"https://www.youtube.com/watch?v="+fakeVideo});
  expect(parsed.wedding.details?.music).toBe("none");
  expect(liteDraft(parsed).wedding.details?.musicLink).toBeUndefined();
  expect(preflightIssues(parsed).some(x=>x.field==="music-link"&&x.level==="warning")).toBe(true);
  const invalid={...d,wedding:{...d.wedding,details:{...d.wedding.details,musicLink:{url:"https://evil.invalid/song.mp3",title:"x"}}}};
  expect(parseDraft(invalid)).toBeNull();
 });
 it("shows a separate guest link, no remote audio, no embed and native safe navigation",()=>{
  const d=initialDraft();d.wedding.details!.music="binh-minh";d.wedding.details!.musicLink={title:"<b>Nhạc thử</b>",url:"https://open.spotify.com/track/"+fakeTrack+"?si=old"};
  const {container}=render(<Invitation wedding={d.wedding} template="do-son"/>);
  const link=screen.getByRole("link",{name:/Nghe trên Spotify/});
  expect(link.getAttribute("href")).toBe("https://open.spotify.com/track/"+fakeTrack);
  expect(link.getAttribute("rel")).toContain("noreferrer");expect(link.getAttribute("target")).toBe("_blank");
  expect(container.querySelector(".song-dedication-title")?.textContent).toBe("<b>Nhạc thử</b>");
  expect(container.querySelector(".song-dedication-title b")).toBeNull();
  expect(container.querySelector("iframe")).toBeNull();expect(container.querySelector("audio")?.getAttribute("src")).toBe("/music/binh-minh.mp3");
  expect(container.querySelector("audio")?.preload).toBe("none");
 });
 it("searches, filters, attaches with explicit action and removes the link",()=>{
  render(<MemoryRouter><HomeEditor/></MemoryRouter>);
  fireEvent.click(screen.getByRole("button",{name:"Nhạc nền",exact:true}));
  const catalog=screen.getByRole("region",{name:"Kho nhạc nền"});
  fireEvent.change(within(catalog).getByLabelText("Tìm trong kho nhạc nền"),{target:{value:"anh den vang"}});
  expect(within(catalog).getAllByRole("radio")).toHaveLength(2);
  fireEvent.click(within(catalog).getByRole("radio",{name:/Ánh đèn vàng/}));
  expect(within(catalog).getByText("NHẠC ĐANG CHỌN")).toBeTruthy();
  fireEvent.click(screen.getByText("Liên kết trang bài hát (không phát nhạc nền)",{exact:true}));
  const panel=screen.getByRole("region",{name:"Bài hát yêu thích từ nền tảng"});
  fireEvent.change(within(panel).getByLabelText("Nền tảng tìm kiếm"),{target:{value:"spotify"}});
  fireEvent.change(within(panel).getByLabelText("Tìm tên bài hát hoặc ca sĩ"),{target:{value:"tên bài test"}});
  expect(within(panel).getByRole("link",{name:/Tìm trên Spotify/}).getAttribute("href")).toBe("https://open.spotify.com/search/t%C3%AAn%20b%C3%A0i%20test");
  fireEvent.change(within(panel).getByLabelText("Link bài hát"),{target:{value:"https://evil.invalid/a"}});
  fireEvent.click(within(panel).getByRole("button",{name:"Gắn bài hát vào thiệp"}));
  expect(within(panel).getByRole("alert").textContent).toContain("link bài hát công khai");
  fireEvent.change(within(panel).getByLabelText("Link bài hát"),{target:{value:"https://open.spotify.com/track/"+fakeTrack+"?si=x"}});
  fireEvent.change(within(panel).getByLabelText("Tên bài hát hiển thị trên thiệp"),{target:{value:"Bản nhạc của hai bạn"}});
  expect(screen.queryByRole("link",{name:/Nghe trên Spotify/})).toBeNull();
  fireEvent.click(within(panel).getByRole("button",{name:"Gắn bài hát vào thiệp"}));
  expect(screen.getByRole("link",{name:/Nghe trên Spotify/}).getAttribute("href")).toBe("https://open.spotify.com/track/"+fakeTrack);
  fireEvent.click(within(panel).getByRole("button",{name:"Bỏ liên kết"}));
  expect(screen.queryByRole("link",{name:/Nghe trên Spotify/})).toBeNull();
 });
});
