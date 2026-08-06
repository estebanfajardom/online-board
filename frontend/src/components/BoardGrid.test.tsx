import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BoardGrid } from "./BoardGrid";
import type { Slot } from "../types";

afterEach(() => {
  cleanup();
});

function buildSlot(): Slot {
  return {
    slotId: "slot-1",
    itemId: "item-1",
    userId: null,
    title: "Uno",
    description: "Descripcion",
    imageUrl: "http://localhost/image.jpg",
    isPriority: false,
    createdAt: "2026-08-05T00:00:00.000Z",
    expiresAt: Date.now() + 60000,
    reactions: { like: 0, fire: 0 },
    totalViews: 0,
    concurrentViewers: 1,
    flagged: false
  };
}

describe("BoardGrid", () => {
  it("renderiza un slot dominante cuando slotCount es 1", () => {
    render(
      <BoardGrid
        slotCount={1}
        slots={[buildSlot()]}
        onReact={() => undefined}
        onReport={async () => undefined}
      />
    );

    expect(screen.getAllByTestId("board-slot")).toHaveLength(1);
    expect(screen.getByAltText("Uno")).toBeInTheDocument();
    expect(screen.getByTestId("slot-side-panel")).toBeInTheDocument();
  });

  it("sigue renderizando la cantidad de casillas pedida cuando hay varios slots", () => {
    render(
      <BoardGrid
        slotCount={4}
        slots={[buildSlot()]}
        onReact={() => undefined}
        onReport={async () => undefined}
      />
    );

    expect(screen.getAllByTestId("board-slot")).toHaveLength(4);
  });

  it("muestra el countdown y decrece con el tiempo", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-08-05T12:00:00.000Z"));

    render(
      <BoardGrid
        slotCount={1}
        slots={[
          {
            ...buildSlot(),
            expiresAt: Date.now() + 12000
          }
        ]}
        onReact={() => undefined}
        onReport={async () => undefined}
      />
    );

    expect(screen.getByText("Expira en 12s")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(screen.getByText("Expira en 9s")).toBeInTheDocument();
    vi.useRealTimers();
  });

  it("redondea el countdown hacia arriba para no expirar antes de tiempo", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-08-05T12:00:00.000Z"));

    render(
      <BoardGrid
        slotCount={1}
        slots={[
          {
            ...buildSlot(),
            expiresAt: Date.now() + 10500
          }
        ]}
        onReact={() => undefined}
        onReport={async () => undefined}
      />
    );

    expect(screen.getByText("Expira en 11s")).toBeInTheDocument();
    vi.useRealTimers();
  });
});
