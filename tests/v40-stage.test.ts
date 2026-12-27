import {describe,expect,it} from "vitest";
import {initialDraft} from "../app/lib/lifecycle";
import {stageFields,stagePhotos,stageScenes} from "../app/lib/wedding-stage";
describe("V40 LED model",()=>{
 it("uses date and title of selected household and only selected public album",()=>{
  const w=initialDraft().wedding;w.details!.invitedSide="bride";w.ceremonies[0].date="2027-05-16";w.details!.gift.accountNumber="123456789";w.details!.contactPhone="0900000000";
  const fields=stageFields(w);expect(fields.date).toBe("2027-05-16");expect(fields.title).toBe("LỄ VU QUY");expect(JSON.stringify(fields)).not.toMatch(/123456789|0900000000/);
  expect(stagePhotos(w,undefined,undefined,false)).toEqual([]);expect(stagePhotos(w,undefined,undefined,true)).toHaveLength(2);
  w.details!.showAlbum=false;expect(stagePhotos(w,undefined,undefined,true)).toEqual([]);
 });
 it("builds a loop with only enabled family and thanks scenes plus selected photos",()=>{
  const fields=stageFields(initialDraft().wedding);fields.groomParents="Gia đình A";fields.brideParents="Gia đình B";
  expect(stageScenes(fields,[{src:"/sample"}],"album",true,true).map(s=>s.kind)).toEqual(["title","family","photo","thanks"]);
  expect(stageScenes(fields,[{src:"/sample"}],"welcome",false,false).map(s=>s.kind)).toEqual(["title"]);
 });
});
