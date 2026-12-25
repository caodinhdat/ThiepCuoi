import {describe,it,expect} from "vitest";
import {estimatePlan,parsePlanChoice,parsePlanSave,emptyPlan} from "../app/lib/plans";
describe("illustrative plan estimator",()=>{
 it("calculates one-time and monthly scenarios with whole packages",()=>{
  expect(estimatePlan({plan:"free",quantity:1}).total).toBe(0);
  expect(estimatePlan({plan:"couple",quantity:2})).toEqual({packages:2,total:298000,period:"một lần"});
  expect(estimatePlan({plan:"studio",quantity:6})).toEqual({packages:2,total:798000,period:"mỗi tháng"});
  expect(estimatePlan({plan:"studio",quantity:20}).total).toBe(1596000);
 });
 it("rejects unbounded, invalid and client-supplied payment fields",()=>{
  for(const value of [null,[],{}, {plan:"premium",quantity:1},{plan:"free",quantity:2},{plan:"couple",quantity:0},{plan:"studio",quantity:21},{plan:"couple",quantity:"1"},{plan:"studio",quantity:2.5}])expect(parsePlanChoice(value)).toBeNull();
  for(const fields of [{revision:-1},{revision:0,price:1},{revision:1,paid:true},{revision:2,owner:"other"},{revision:2147483647}])expect(parsePlanSave({plan:"couple",quantity:1,...fields})).toBeNull();
  expect(parsePlanSave({plan:"studio",quantity:6,revision:0})).toEqual({plan:"studio",quantity:6,revision:0});
  expect(emptyPlan().updatedAt).toBeNull();
 });
});
