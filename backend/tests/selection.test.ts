import { describe, expect, it } from "vitest";
import { selectSlotsForRotation } from "../src/worker/selection.js";
import type { QueueItem } from "../src/types.js";

function buildItem(id: string, isPriority: boolean): QueueItem {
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

  it("rellena con gratis si faltan prioritarias", () => {
    const queue = [buildItem("p1", true), buildItem("f1", false), buildItem("f2", false), buildItem("f3", false)];

    expect(selectSlotsForRotation(queue, 4, 2).map((item) => item.id)).toEqual([
      "p1",
      "f1",
      "f2",
      "f3"
    ]);
  });

  it("omite prioridad nueva si el tablero ya alcanzo su tope", () => {
    const queue = [buildItem("p1", true), buildItem("f1", false)];

    expect(selectSlotsForRotation(queue, 1, 2, 2).map((item) => item.id)).toEqual(["f1"]);
  });
});
