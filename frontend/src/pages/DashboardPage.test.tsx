import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Routes, Route } from "react-router-dom";
import { DashboardPage } from "./DashboardPage";
import { renderWithProviders } from "../test/renderWithProviders";

const fetchMyUploads = vi.fn();

vi.mock("../api", () => ({
  fetchMyUploads: (...args: unknown[]) => fetchMyUploads(...args)
}));

describe("DashboardPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.setItem(
      "online-board-auth",
      JSON.stringify({
        token: "jwt-demo",
        user: {
          id: "user-1",
          nickname: "parce",
          email: "parce@example.com",
          createdAt: "2026-08-05T00:00:00.000Z"
        }
      })
    );
  });

  it("muestra uploads mockeados del usuario", async () => {
    fetchMyUploads.mockResolvedValue({
      uploads: [
        {
          id: "upload-1",
          title: "Mi promo",
          description: "Descripcion de prueba",
          likes: 4,
          fire: 2,
          totalViews: 11,
          uploadedAt: "2026-08-05T10:00:00.000Z",
          removedAt: "2026-08-05T10:00:40.000Z"
        }
      ]
    });

    renderWithProviders(
      <Routes>
        <Route path="/mi-cuenta" element={<DashboardPage />} />
      </Routes>,
      ["/mi-cuenta"]
    );

    await waitFor(() => expect(fetchMyUploads).toHaveBeenCalledWith("jwt-demo"));
    const row = screen.getByRole("row", { name: /Mi promo/i });
    expect(within(row).getByText("11")).toBeInTheDocument();
  });

  it("sale del loading si se renderiza sin token", async () => {
    window.localStorage.clear();

    renderWithProviders(
      <Routes>
        <Route path="/mi-cuenta" element={<DashboardPage />} />
      </Routes>,
      ["/mi-cuenta"]
    );

    await waitFor(() => expect(screen.queryByText(/cargando historial/i)).not.toBeInTheDocument());
    expect(fetchMyUploads).not.toHaveBeenCalled();
  });
});
