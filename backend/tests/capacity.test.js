import { describe, expect, it } from "vitest";
import { calculateDailyCapacity, calculateSlotsRemainingToday } from "../src/utils/capacity.js";
describe("capacity utils", () => {
    it("calcula la capacidad diaria con distintos slots", () => {
        expect(calculateDailyCapacity(4, 120)).toBe(2880);
        expect(calculateDailyCapacity(6, 60)).toBe(8640);
    });
    it("calcula slots restantes sin negativos", () => {
        expect(calculateSlotsRemainingToday(100, 40)).toBe(60);
        expect(calculateSlotsRemainingToday(100, 140)).toBe(0);
    });
});
