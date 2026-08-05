import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";

const emit = vi.fn();
const socketHandlers = new Map<string, (...args: any[]) => void>();
const on = vi.fn((event: string, handler: (...args: any[]) => void) => {
  socketHandlers.set(event, handler);
});
const disconnect = vi.fn();

vi.mock("socket.io-client", () => ({
  io: vi.fn(() => ({
    on,
    emit,
    disconnect
  }))
}));

const fetchBoardState = vi.fn();
const reportImage = vi.fn();
const uploadImage = vi.fn();

vi.mock("./api", () => ({
  fetchBoardState: (...args: unknown[]) => fetchBoardState(...args),
  reportImage: (...args: unknown[]) => reportImage(...args),
  uploadImage: (...args: unknown[]) => uploadImage(...args)
}));

describe("App upload modal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    socketHandlers.clear();
    fetchBoardState.mockResolvedValue({
      slots: [],
      queueStatus: {
        queued: 3,
        dailyCapacity: 2880,
        slotsRemainingToday: 2877
      }
    });
  });

  it("abre el modal flotante y mantiene la validacion del formulario", async () => {
    render(<App />);

    await waitFor(() => expect(fetchBoardState).toHaveBeenCalled());

    fireEvent.click(screen.getByRole("button", { name: /abrir modal de upload/i }));

    expect(screen.getByRole("dialog", { name: /modal de upload/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /enviar al tablero/i }));

    expect(await screen.findByText(/titulo y descripcion son obligatorios/i)).toBeInTheDocument();
  });

  it("muestra el mensaje cuando llega reaction:error por socket", async () => {
    render(<App />);

    await waitFor(() => expect(fetchBoardState).toHaveBeenCalled());

    const reactionErrorHandler = socketHandlers.get("reaction:error");
    expect(reactionErrorHandler).toBeTypeOf("function");

    reactionErrorHandler?.({ message: "Maximo 2 reacciones por foto." });

    expect(await screen.findByText("Maximo 2 reacciones por foto.")).toBeInTheDocument();
  });
});
