import userEvent from "@testing-library/user-event";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { renderWithProviders } from "./test/renderWithProviders";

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
const fetchMyUploads = vi.fn();
const loginUser = vi.fn();
const registerUser = vi.fn();
const reportImage = vi.fn();
const uploadImage = vi.fn();

vi.mock("./api", () => ({
  SLOT_COUNT: 1,
  SLOT_DURATION_SECONDS: 40,
  WS_URL: "http://localhost:4000",
  fetchBoardState: (...args: unknown[]) => fetchBoardState(...args),
  fetchMyUploads: (...args: unknown[]) => fetchMyUploads(...args),
  loginUser: (...args: unknown[]) => loginUser(...args),
  registerUser: (...args: unknown[]) => registerUser(...args),
  reportImage: (...args: unknown[]) => reportImage(...args),
  uploadImage: (...args: unknown[]) => uploadImage(...args)
}));

afterEach(() => {
  cleanup();
});

describe("App routing", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    socketHandlers.clear();
    window.localStorage.clear();
    fetchBoardState.mockResolvedValue({
      slots: [],
      queueStatus: {
        queued: 3,
        dailyCapacity: 2160,
        slotsRemainingToday: 2157
      }
    });
    fetchMyUploads.mockResolvedValue({ uploads: [] });
  });

  it("navega desde inicio hacia como funciona y login", async () => {
    const user = userEvent.setup();
    renderWithProviders(<App />);

    await waitFor(() => expect(fetchBoardState).toHaveBeenCalled());

    await user.click(screen.getAllByRole("link", { name: /como funciona/i })[0]);
    expect(await screen.findByText(/subes, esperas tu turno y apareces en vivo/i)).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: /iniciar sesion/i }));
    expect(await screen.findByRole("heading", { name: /iniciar sesion/i })).toBeInTheDocument();
  });

  it("abre el modal flotante y mantiene la validacion del formulario", async () => {
    const user = userEvent.setup();
    renderWithProviders(<App />);

    await waitFor(() => expect(fetchBoardState).toHaveBeenCalled());

    const openButton = screen.getAllByRole("button", { name: /abrir modal de upload/i })[0];
    await user.click(openButton);

    const dialog = screen.getByRole("dialog", { name: /modal de upload/i });
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveFocus();

    fireEvent.click(screen.getByRole("button", { name: /enviar al tablero/i }));

    expect(await screen.findByText(/titulo y descripcion son obligatorios/i)).toBeInTheDocument();

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog", { name: /modal de upload/i })).not.toBeInTheDocument());
    expect(openButton).toHaveFocus();
  });

  it("muestra el mensaje cuando llega reaction:error por socket", async () => {
    renderWithProviders(<App />);

    await waitFor(() => expect(fetchBoardState).toHaveBeenCalled());

    const reactionErrorHandler = socketHandlers.get("reaction:error");
    expect(reactionErrorHandler).toBeTypeOf("function");

    reactionErrorHandler?.({ message: "Maximo 2 reacciones por foto." });

    expect(await screen.findByText("Maximo 2 reacciones por foto.")).toBeInTheDocument();
  });
});
