import { useEffect, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { fetchBoardState, reportImage } from "./api";
import { BoardGrid } from "./components/BoardGrid";
import { UploadForm } from "./components/UploadForm";
import type { BoardState } from "./types";

const WS_URL = import.meta.env.VITE_WS_URL ?? "http://localhost:4000";
const SLOT_COUNT = Number(import.meta.env.VITE_SLOT_COUNT ?? 4);

const emptyBoardState: BoardState = {
  slots: [],
  queueStatus: {
    queued: 0,
    dailyCapacity: 0,
    slotsRemainingToday: 0
  }
};

export default function App() {
  const [boardState, setBoardState] = useState<BoardState>(emptyBoardState);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
    setSocket(nextSocket);

    return () => {
      nextSocket.disconnect();
    };
  }, []);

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

  return (
    <main className="mx-auto flex min-h-screen max-w-7xl flex-col gap-8 px-4 py-8 md:px-6 lg:flex-row lg:items-start">
      <section className="w-full lg:w-[380px] lg:sticky lg:top-6">
        <div className="mb-4 rounded-[2rem] bg-board-900 p-6 text-white shadow-frame">
          <p className="text-xs uppercase tracking-[0.28em] text-board-100">Online Board MVP</p>
          <h1 className="mt-3 text-4xl font-semibold">Tablero rotativo en vivo</h1>
          <p className="mt-3 text-sm leading-6 text-board-100">
            Subidas anonimas, cola diaria, prioridad opcional de prueba y broadcast en tiempo real.
          </p>
          <p className="mt-6 rounded-full bg-white/10 px-4 py-2 text-sm font-medium">{statsLabel}</p>
        </div>

        <UploadForm onUploaded={refreshBoard} />
      </section>

      <section className="w-full space-y-4">
        <div className="flex items-center justify-between rounded-[2rem] border border-board-100 bg-white/75 px-5 py-4 shadow-frame">
          <div>
            <h2 className="text-2xl font-semibold text-board-900">Mosaico actual</h2>
            <p className="text-sm text-board-700">Los cambios llegan por Socket.IO sin recargar la pagina.</p>
          </div>
          <span className="rounded-full bg-board-50 px-4 py-2 text-sm font-medium text-board-900">
            {SLOT_COUNT} slots
          </span>
        </div>

        {error ? <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
        {loading ? (
          <div className="rounded-[2rem] border border-board-100 bg-white/75 p-8 text-board-700 shadow-frame">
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
  );
}
