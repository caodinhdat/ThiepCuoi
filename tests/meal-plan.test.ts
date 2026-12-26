import {describe,it,expect} from "vitest";
import {defaultMealAssumptions,mealScenarios,mealSummary,scheduleDifference,scheduleUpdateMessage,weddingSchedule,type MealStats} from "../app/lib/meal-plan";
import {demoWedding} from "../app/lib/wedding";
const stats:MealStats={headcount:17,yes:8,no:4,knownAdults:12,knownChildren:2,unknownAges:3,unanswered:10,notInvited:50,unmatchedYes:1,phone:1};
describe("meal planning",()=>{
 it("uses known headcount with only invited unanswered plus explicit buffer, price and rounded up capacity",()=>{
  const a={...defaultMealAssumptions,seats:6,price:1500000};
  expect(mealScenarios(stats,a)).toEqual([
   {key:"low",percent:30,extra:6,people:23,tables:5,cost:7500000},
   {key:"base",percent:60,extra:12,people:29,tables:6,cost:9000000},
   {key:"high",percent:90,extra:18,people:35,tables:7,cost:10500000}
  ]);
  expect(mealSummary(stats,a)).toContain("Chưa mời (chưa tính): 50");
  expect(mealSummary(stats,a)).toContain("chưa phân độ tuổi");
  expect(mealSummary(stats,{...a,price:0})).toContain("chưa nhập đơn giá");
 });
 it("rejects impossible assumptions including order and out-of-range cost or zero seats",()=>{
  for(const extra of [{seats:0},{base:20},{high:110},{price:10000001},{partySize:6},{buffer:1.5}])expect(mealScenarios(stats,{...defaultMealAssumptions,...extra})).toBeNull();
 });
 it("builds only meaningful schedule changes and uses the exact provided invitation link",()=>{
  const before=weddingSchedule(demoWedding),after=weddingSchedule(demoWedding);expect(scheduleDifference(before,after)).toEqual([]);
  after.ceremonies[0].time="10:30";after.ceremonies[1].address="Thôn cập nhật";
  expect(scheduleDifference(before,after)).toEqual([{label:"Nhà gái · Giờ",before:"09:00",after:"10:30"},{label:"Nhà trai · Địa chỉ",before:before.ceremonies[1].address,after:"Thôn cập nhật"}]);
  const text=scheduleUpdateMessage(before,after,"https://example.test/i/fixture","Khách A");
  expect(text).toContain("09:00 → 10:30");expect(text).toContain("Khách A");expect(text).toContain("https://example.test/i/fixture");
  expect(scheduleUpdateMessage(before,before,"https://example.test/i/fixture")).toBe("");
 });
});
