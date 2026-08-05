import { describe, expect, it } from "vitest";
import { selectSlotsForRotation } from "../src/worker/selection.js";
function buildItem(id, isPriority) {
    return {
        id,
        title: id,
        description: id,
        imageUrl: `http://local/${id}.jpg`,
        uploaderIp: "hash",
        isPriority,
        createdAt: "2026-08-05T00:00:00.000Z"
    };
}
describe("selectSlotsForRotation", () => {
    it("respeta el tope de prioridad y rellena con gratis", () => {
        const queue = [
            buildItem("p1", true),
            buildItem("p2", true),
            buildItem("p3", true),
            buildItem("f1", false),
            buildItem("f2", false)
        ];
        expect(selectSlotsForRotation(queue, 4, 2).map((item) => item.id)).toEqual([
            "p1",
            "p2",
            "f1",
            "f2"
        ]);
    });
});
