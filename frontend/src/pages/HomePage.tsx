import { useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { fetchBoardState, reportImage, SLOT_COUNT, WS_URL } from "../api";
import { useAuth } from "../auth/AuthContext";
import { BoardGrid } from "../components/BoardGrid";
import { UploadForm } from "../components/UploadForm";
import type { BoardState } from "../types";

const emptyBoardState: BoardState = {
  slots: [],
  queueStatus: {
    queued: 0,
    dailyCapacity: 0,
    slotsRemainingToday: 0
  }
};

export function HomePage() {
  const { user } = useAuth();
  const [boardState, setBoardState] = useState<BoardState>(emptyBoardState);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reactionError, setReactionError] = useState<string | null>(null);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const openUploadButtonRef = useRef<HTMLButtonElement | null>(null);
  const modalContainerRef = useRef<HTMLDivElement | null>(null);
  const shouldRestoreFocusRef = useRef(false);

  async function refreshBoard() {
    try {
      const state = await fetchBoardState();
      setBoardState(state);
      setError(null);
    } catch (refreshError) {
      setError(refreshError instanceof Error ? refreshError.message : "No se pudo cargar el tablero.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refreshBoard();

    const nextSocket = io(WS_URL, {
      transports: ["websocket", "polling"]
    });
    nextSocket.on("board:state", (state: BoardState) => {
      setBoardState(state);
      setLoading(false);
      setError(null);
    });
    nextSocket.on("reaction:error", (payload: { message: string }) => {
      setReactionError(payload.message);
    });
    setSocket(nextSocket);

    return () => {
      nextSocket.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!isUploadOpen) {
      return;
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsUploadOpen(false);
      }
    }

    window.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isUploadOpen]);

  useEffect(() => {
    if (isUploadOpen) {
      shouldRestoreFocusRef.current = true;
      modalContainerRef.current?.focus();
      return;
    }

    if (shouldRestoreFocusRef.current) {
      openUploadButtonRef.current?.focus();
      shouldRestoreFocusRef.current = false;
    }
  }, [isUploadOpen]);

  useEffect(() => {
    if (!reactionError) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setReactionError(null);
    }, 3000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [reactionError]);

  const { queued, dailyCapacity, slotsRemainingToday } = boardState.queueStatus;
  const statsLabel = `${queued} en cola / ${dailyCapacity} disponibles hoy (${slotsRemainingToday} libres)`;

  async function handleReport(imageId: string) {
    try {
      await reportImage(imageId);
    } catch (reportError) {
      setError(reportError instanceof Error ? reportError.message : "No se pudo reportar la imagen.");
    }
  }

  function handleReaction(slotId: string, type: "like" | "fire") {
    socket?.emit("reaction:add", { slotId, type });
  }

  function closeUploadModal() {
    setIsUploadOpen(false);
  }

  return (
    <>
      <main className="relative min-h-screen overflow-x-hidden px-[clamp(1rem,2vw,2rem)] pb-28 pt-[clamp(4.5rem,7vw,6rem)] lg:pb-8">
        <header className="pointer-events-none fixed left-0 right-0 top-0 z-20 px-[clamp(1rem,2vw,2rem)] pt-4 lg:right-[var(--desktop-sidebar-width)]">
          <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 rounded-full border border-white/10 bg-black/45 px-4 py-3 text-[0.7rem] uppercase tracking-[0.28em] text-white/65 shadow-[0_14px_40px_rgba(0,0,0,0.35)] backdrop-blur-xl">
            <div className="flex min-w-0 items-center gap-3">
              <span className="h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.9)]" />
              <span className="truncate">Online Board Live</span>
            </div>
            <div className="flex min-w-0 items-center gap-3 text-right">
              <span>{statsLabel}</span>
              <span className="hidden text-white/40 md:inline">•</span>
              <span className="hidden truncate normal-case tracking-normal text-white/50 md:inline">
                {user ? `Guardando como ${user.nickname}` : "Subida anónima o con cuenta"}
              </span>
            </div>
          </div>
        </header>

        <section className="mx-auto max-w-[1600px]">
          {error ? (
            <p className="mb-4 rounded-2xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-200">
              {error}
            </p>
          ) : null}
          {reactionError ? (
            <p className="mb-4 rounded-2xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
              {reactionError}
            </p>
          ) : null}
          {loading ? (
            <div className="flex min-h-[calc(100vh-10rem)] items-center justify-center rounded-[2rem] border border-white/10 bg-white/[0.03] text-white/55 shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
              Cargando tablero...
            </div>
          ) : (
            <BoardGrid
              slotCount={SLOT_COUNT}
              slots={boardState.slots}
              onReact={handleReaction}
              onReport={handleReport}
            />
          )}
        </section>
      </main>

      <button
        ref={openUploadButtonRef}
        type="button"
        aria-label="Abrir modal de upload"
        onClick={() => setIsUploadOpen(true)}
        className="fixed bottom-24 right-6 z-30 flex h-16 w-16 items-center justify-center rounded-full border border-cyan-300/20 bg-cyan-400 text-[2rem] font-light text-slate-950 shadow-[0_20px_50px_rgba(34,211,238,0.35)] transition hover:scale-[1.03] hover:bg-cyan-300 lg:bottom-6 lg:right-[calc(var(--desktop-sidebar-width)+1.5rem)]"
      >
        +
      </button>

      {isUploadOpen ? (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/72 px-4 py-8 backdrop-blur-md lg:right-[var(--desktop-sidebar-width)]"
          onClick={closeUploadModal}
        >
          <div
            ref={modalContainerRef}
            className="w-full max-w-2xl"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Modal de upload"
            tabIndex={-1}
          >
            <UploadForm onUploaded={refreshBoard} onClose={closeUploadModal} />
          </div>
        </div>
      ) : null}
    </>
  );
}
