import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../auth/AuthContext";
import { UploadForm } from "./UploadForm";

const uploadImage = vi.fn();

vi.mock("../api", () => ({
  uploadImage: (...args: unknown[]) => uploadImage(...args)
}));

afterEach(() => {
  cleanup();
});

describe("UploadForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  it("muestra errores de validacion basicos", async () => {
    render(
      <AuthProvider>
        <UploadForm onUploaded={vi.fn()} />
      </AuthProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: /enviar al tablero/i }));

    expect(await screen.findByText(/titulo y descripcion son obligatorios/i)).toBeInTheDocument();
  });

  it("manda el header de auth cuando hay sesion", async () => {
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
    uploadImage.mockResolvedValue({});

    render(
      <AuthProvider>
        <UploadForm onUploaded={vi.fn()} />
      </AuthProvider>
    );

    fireEvent.change(screen.getAllByLabelText(/titulo/i)[0], { target: { value: "Demo" } });
    fireEvent.change(screen.getAllByLabelText(/descripcion/i)[0], { target: { value: "Desc" } });
    fireEvent.change(screen.getAllByLabelText(/imagen/i)[0], {
      target: {
        files: [new File(["abc"], "demo.jpg", { type: "image/jpeg" })]
      }
    });
    fireEvent.click(screen.getByRole("button", { name: /enviar al tablero/i }));

    await waitFor(() => {
      expect(uploadImage).toHaveBeenCalledWith(expect.any(FormData), "jwt-demo");
    });
  });
});
