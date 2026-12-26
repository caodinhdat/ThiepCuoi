import {describe,it,expect} from "vitest";
import {weddingLinkLabel,prettyInvitationPath,parseInvitationLocator,isInvitationDocumentPath} from "../app/lib/invitation-link";
import {prettyInvitationUrl} from "../app/lib/invitation-share";
import {defaultDetails,type Wedding} from "../app/lib/wedding";
import {guestViewPath} from "../app/lib/guest-lite";
const slug="A".repeat(22),guest="B".repeat(22),w:Wedding={groom:"Đặng Anh",bride:"Nguyễn Bảo",date:"2027-01-01",greeting:"",story:"",ceremonies:[],details:{...defaultDetails(),invitedSide:"groom"}};
describe("V32 readable invitation links",()=>{
 it("normalizes accents and side, bounds the label, and retains both full tokens",()=>{
  expect(weddingLinkLabel(w)).toBe("dang-anh-nguyen-bao-nha-trai");
  expect(weddingLinkLabel({...w,groom:"Á".repeat(120)})).toMatch(/^[a-z-]{1,48}$/);
  expect(prettyInvitationPath(slug,w,guest)).toBe("/i/dang-anh-nguyen-bao-nha-trai~"+slug+"/"+guest);
  expect(prettyInvitationUrl("https://example.test/studio?private=1#draft",slug,w,guest)).toBe("https://example.test"+prettyInvitationPath(slug,w,guest));
 });
 it("accepts legacy, pretty and cosmetic aliases without granting authority",()=>{
  const parse=(raw:string,pathGuest?:string,q="")=>parseInvitationLocator(raw,pathGuest,new URLSearchParams(q));
  expect(parse(slug,undefined,"guest="+guest)).toEqual({slug,guestId:guest});
  expect(parse("old-label~"+slug,guest)).toEqual({slug,guestId:guest,label:"old-label"});
  expect(parse("old-label~"+slug)).toMatchObject({slug,label:"old-label"});
  expect(guestViewPath(slug,guest,true,"old-label")).toBe("/i/old-label~"+slug+"/"+guest+"?view=lite");
 });
 it("rejects ambiguous, malformed and excessive paths",()=>{
  const parse=(raw:string,pathGuest?:string,q="")=>parseInvitationLocator(raw,pathGuest,new URLSearchParams(q));
  for(const [raw,id,q] of [[slug,guest,""],[slug,undefined,"guest="+guest+"&guest="+guest],[slug,undefined,"guest="],["ok~"+slug,guest,"guest="+guest],["ok~"+slug,undefined,"guest="],["ok~"+slug,"bad",""],["~"+slug,undefined,""],["a".repeat(49)+"~"+slug,undefined,""]])expect(parse(raw!,id,q)).toBeNull();
  expect(isInvitationDocumentPath("/i/old-label~"+slug+"/"+guest+".data")).toBe(true);
  for(const path of ["/i/"+slug+"/"+guest,"/i/a%2Db~"+slug,"/i/a~"+slug+"/"+guest+"/","/i/A~"+slug,"/i/a~"+slug+"/bad"])expect(isInvitationDocumentPath(path)).toBe(false);
 });
});
