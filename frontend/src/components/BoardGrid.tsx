import { useEffect, useState } from "react";
import type { Slot } from "../types";

type BoardGridProps = {
  slotCount: number;
  slots: Slot[];
  onReact: (slotId: string, type: "like" | "fire") => void;
  onReport: (imageId: string) => Promise<void>;
};

export function BoardGrid({ slotCount, slots, onReact, onReport }: BoardGridProps) {
  const filledSlots = Array.from({ length: slotCount }, (_, index) => slots[index] ?? null);
  const isSingleSlot = slotCount === 1;

  return (
    <section
      className={`grid min-h-[calc(100vh-9rem)] gap-[clamp(0.75rem,1vw,1.2rem)] ${
        isSingleSlot ? "grid-cols-1" : "md:grid-cols-2"
      }`}
      aria-label="Mosaico en vivo"
    >
      {filledSlots.map((slot, index) =>
        slot ? (
          <article
            key={slot.slotId}
            data-testid="board-slot"
            className={`group relative overflow-hidden rounded-[2rem] border border-white/10 bg-[#050608] shadow-[0_30px_80px_rgba(0,0,0,0.45)] ${
              isSingleSlot ? "min-h-[calc(100vh-10rem)]" : "min-h-[clamp(18rem,37vh,28rem)]"
            }`}
          >
            <div className={`grid h-full ${isSingleSlot ? "lg:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)]" : ""}`}>
              <div className="relative min-h-[24rem] overflow-hidden bg-black">
                <img
                  src={slot.imageUrl}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 h-full w-full scale-110 object-cover opacity-25 blur-3xl"
                />
                <div className="absolute inset-0 bg-black/72" />
                <img
                  src={slot.imageUrl}
                  alt={slot.title}
                  className={`absolute inset-0 h-full w-full transition duration-700 group-hover:scale-[1.01] ${
                    isSingleSlot ? "object-contain p-[clamp(1rem,2vw,2rem)]" : "object-contain p-4"
                  }`}
                />
                <div className="absolute left-4 top-4 flex items-center gap-2">
                  {isSingleSlot ? null : (
                    <div className="rounded-full border border-white/10 bg-black/30 px-3 py-1 text-[0.65rem] uppercase tracking-[0.28em] text-white/70 backdrop-blur-md">
                      Slot {index + 1}
                    </div>
                  )}
                  {slot.isPriority ? (
                    <span className="rounded-full border border-amber-300/25 bg-amber-400/20 px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-amber-100">
                      Priority
                    </span>
                  ) : null}
                </div>
              </div>
              <aside
                data-testid="slot-side-panel"
                className="flex flex-col gap-5 border-t border-white/10 bg-[#0c0f15] p-5 text-white lg:border-l lg:border-t-0 lg:p-6"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="text-[clamp(1.2rem,1.6vw,1.8rem)] font-semibold leading-tight text-white">
                      {slot.title}
                    </h3>
                    <div className="shrink-0 text-right text-[0.72rem] uppercase tracking-[0.18em] text-white/55">
                      {slot.concurrentViewers} live
                    </div>
                  </div>
                  <p className="text-sm leading-6 text-white/72 md:text-[0.98rem]">{slot.description}</p>
                </div>

                <div className="rounded-[1.2rem] border border-cyan-400/12 bg-cyan-400/5 px-4 py-3">
                  <p className="text-[0.68rem] uppercase tracking-[0.24em] text-cyan-200/70">Countdown</p>
                  <p className="mt-2 text-lg font-semibold text-cyan-100">
                    <SlotCountdown expiresAt={slot.expiresAt} />
                  </p>
                </div>

                <div className="rounded-[1.2rem] border border-white/10 bg-white/[0.03] px-4 py-3">
                  <p className="text-[0.68rem] uppercase tracking-[0.24em] text-white/45">Audiencia</p>
                  <p className="mt-2 text-sm text-white/80">{slot.concurrentViewers} viendo ahora</p>
                </div>

                <div className="mt-auto flex flex-wrap items-center gap-2">
                  <button
                    aria-label={`Like ${slot.title}`}
                    className="flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-2 text-xs font-medium text-white transition hover:bg-white/15"
                    onClick={() => onReact(slot.slotId, "like")}
                  >
                    <LikeIcon />
                    <span>{slot.reactions.like}</span>
                  </button>
                  <button
                    aria-label={`Fire ${slot.title}`}
                    className="flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-2 text-xs font-medium text-white transition hover:bg-white/15"
                    onClick={() => onReact(slot.slotId, "fire")}
                  >
                    <FireIcon />
                    <span>{slot.reactions.fire}</span>
                  </button>
                  <button
                    aria-label={`Reportar ${slot.title}`}
                    className="flex items-center gap-2 rounded-full border border-red-400/25 bg-red-500/15 px-3 py-2 text-xs font-medium text-red-100 transition hover:bg-red-500/25"
                    onClick={() => void onReport(slot.itemId)}
                  >
                    <ReportIcon />
                    <span>Reportar</span>
                  </button>
                </div>
              </aside>
            </div>
          </article>
        ) : (
          <article
            key={`empty-${index}`}
            data-testid="board-slot"
            className={`relative flex items-center justify-center overflow-hidden rounded-[2rem] border border-dashed border-white/10 bg-[#0f1117] p-6 text-center text-white/45 shadow-[0_30px_80px_rgba(0,0,0,0.45)] ${
              isSingleSlot ? "min-h-[calc(100vh-10rem)]" : "min-h-[clamp(18rem,37vh,28rem)]"
            }`}
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(34,211,238,0.08),_transparent_45%),linear-gradient(180deg,_rgba(255,255,255,0.04),_transparent)]" />
            <div className="relative">
              {isSingleSlot ? null : (
                <p className="text-[0.68rem] uppercase tracking-[0.32em] text-white/30">Slot {index + 1}</p>
              )}
              <p className="mt-3 text-[clamp(1rem,1.5vw,1.25rem)]">Esperando la siguiente imagen para este slot.</p>
            </div>
          </article>
        )
      )}
    </section>
  );
}

function SlotCountdown({ expiresAt }: { expiresAt: number }) {
  const [secondsRemaining, setSecondsRemaining] = useState(() =>
    Math.max(0, Math.round((expiresAt - Date.now()) / 1000))
  );

  useEffect(() => {
    setSecondsRemaining(Math.max(0, Math.round((expiresAt - Date.now()) / 1000)));

    const intervalId = window.setInterval(() => {
      setSecondsRemaining(Math.max(0, Math.round((expiresAt - Date.now()) / 1000)));
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [expiresAt]);

  return <span>{`Expira en ${secondsRemaining}s`}</span>;
}

function LikeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-none stroke-current" strokeWidth="1.8">
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
    </svg>
  );
}

function FireIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-none stroke-current" strokeWidth="1.8">
      <path d="M12.6 2c.8 3-1.7 4.7-1.7 6.8 0 1.6 1 2.5 2.3 2.5 1.8 0 3.1-1.4 3.1-3.4 2 1.4 3.7 4 3.7 6.8A7 7 0 1 1 6.1 11c0-1.8.8-3.8 2.8-5.8.2 1.6 1 2.8 2.2 2.8 1.1 0 1.9-.9 1.9-2.2 0-1.2-.4-2.2-.4-3.8Z" />
    </svg>
  );
}

function ReportIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-none stroke-current" strokeWidth="1.8">
      <path d="M12 8v5" />
      <path d="M12 17h.01" />
      <path d="m10.3 3.8-8 13.8A1.5 1.5 0 0 0 3.6 20h16.8a1.5 1.5 0 0 0 1.3-2.2l-8-13.8a1.5 1.5 0 0 0-2.6 0Z" />
    </svg>
  );
}
