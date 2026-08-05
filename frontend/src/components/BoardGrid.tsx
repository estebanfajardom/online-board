import type { Slot } from "../types";

type BoardGridProps = {
  slotCount: number;
  slots: Slot[];
  onReact: (slotId: string, type: "like" | "fire") => void;
  onReport: (imageId: string) => Promise<void>;
};

export function BoardGrid({ slotCount, slots, onReact, onReport }: BoardGridProps) {
  const filledSlots = Array.from({ length: slotCount }, (_, index) => slots[index] ?? null);

  return (
    <section className="grid gap-4 md:grid-cols-2" aria-label="Mosaico en vivo">
      {filledSlots.map((slot, index) =>
        slot ? (
          <article
            key={slot.slotId}
            data-testid="board-slot"
            className="overflow-hidden rounded-[2rem] border border-board-100 bg-white/85 shadow-frame backdrop-blur"
          >
            <div className="aspect-video bg-board-100">
              <img src={slot.imageUrl} alt={slot.title} className="h-full w-full object-cover" />
            </div>
            <div className="space-y-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-board-500">Slot {index + 1}</p>
                  <h3 className="text-xl font-semibold text-board-900">{slot.title}</h3>
                </div>
                {slot.isPriority ? (
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                    Priority
                  </span>
                ) : null}
              </div>
              <p className="text-sm leading-6 text-board-700">{slot.description}</p>
              <div className="flex flex-wrap gap-3 text-sm text-board-700">
                <span>{slot.concurrentViewers} viendo ahora</span>
                <span>{slot.reactions.like} likes</span>
                <span>{slot.reactions.fire} fire</span>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  className="rounded-full bg-board-50 px-4 py-2 text-sm font-medium text-board-900"
                  onClick={() => onReact(slot.slotId, "like")}
                >
                  Like
                </button>
                <button
                  className="rounded-full bg-board-50 px-4 py-2 text-sm font-medium text-board-900"
                  onClick={() => onReact(slot.slotId, "fire")}
                >
                  Fire
                </button>
                <button
                  className="rounded-full bg-red-50 px-4 py-2 text-sm font-medium text-red-700"
                  onClick={() => void onReport(slot.itemId)}
                >
                  Reportar
                </button>
              </div>
            </div>
          </article>
        ) : (
          <article
            key={`empty-${index}`}
            data-testid="board-slot"
            className="flex aspect-video items-center justify-center rounded-[2rem] border border-dashed border-board-100 bg-white/60 p-6 text-center text-board-700 shadow-frame"
          >
            Esperando la siguiente imagen para este slot.
          </article>
        )
      )}
    </section>
  );
}
