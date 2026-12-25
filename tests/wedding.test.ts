import { describe, expect, it } from "vitest";
import {demoWedding, formatDate, isTemplate, templates} from "../app/lib/wedding";
describe("wedding fixture",()=>{
 it("has independent bride/groom ceremonies",()=>{expect(demoWedding.ceremonies.map(c=>c.side)).toEqual(["Nhà gái","Nhà trai"]);expect(demoWedding.ceremonies[0].time).not.toEqual(demoWedding.ceremonies[1].time)});
 it("formats date without timezone conversion",()=>{expect(formatDate("2027-03-14")).toBe("14.03.2027");expect(formatDate("")).toBe("Chưa chọn ngày")});
 it("restricts template to known variants",()=>{expect(templates.every(t=>isTemplate(t.id))).toBe(true);expect(isTemplate("unknown")).toBe(false);expect(isTemplate(null)).toBe(false)});
});
