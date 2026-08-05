import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BoardGrid } from "./BoardGrid";

describe("BoardGrid", () => {
  it("renderiza la cantidad de casillas pedida", () => {
    render(
      <BoardGrid
        slotCount={4}
        slots={[
          {
            slotId: "slot-1",
            itemId: "item-1",
            title: "Uno",
            description: "Descripcion",
            imageUrl: "http://localhost/image.jpg",
            isPriority: false,
            createdAt: "2026-08-05T00:00:00.000Z",
            reactions: { like: 0, fire: 0 },
            concurrentViewers: 1,
            flagged: false
          }
        ]}
        onReact={() => undefined}
        onReport={async () => undefined}
      />
    );

    expect(screen.getAllByTestId("board-slot")).toHaveLength(4);
  });
});
