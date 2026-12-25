import {it,expect,describe} from "vitest";
import {viewerFor,guestViewer,parseAccessChange,parseSettingsSave,canExportAll} from "../app/lib/access";
describe("account access",()=>{
 it("distinguishes visitor, free, paid, expired and admin independently",()=>{
  const row={role:"user" as const,paidPlan:"couple" as const,paidUntil:100};
  expect(viewerFor(null,0)).toEqual(guestViewer);expect(viewerFor(row,99).kind).toBe("paid");expect(viewerFor(row,100).kind).toBe("free");
  expect(viewerFor({...row,paidPlan:"free"},99).kind).toBe("free");expect(viewerFor({...row,role:"admin"},100).kind).toBe("admin");
  expect(canExportAll(viewerFor(row,99))).toBe(true);expect(canExportAll(viewerFor(row,100))).toBe(false);expect(canExportAll(guestViewer)).toBe(false);
 });
 it("rejects role injection, arbitrary terms and invalid prices",()=>{
  const valid={id:"A".repeat(22),plan:"couple",days:30,revision:1};expect(parseAccessChange(valid)).toEqual(valid);
  for(const data of [{...valid,role:"admin"},{...valid,plan:"admin"},{...valid,days:3650},{...valid,id:"bad"},{...valid,revision:0},{...valid,plan:"free",days:30}])expect(parseAccessChange(data)).toBeNull();
  const price={couplePrice:149000,studioPrice:399000,acceptInterest:true,revision:1};expect(parseSettingsSave(price)).toEqual(price);
  for(const x of [{...price,acceptInterest:"false"},{...price,couplePrice:0},{...price,studioPrice:99999999},{...price,quota:999},{...price,revision:0}])expect(parseSettingsSave(x)).toBeNull();
 });
});
