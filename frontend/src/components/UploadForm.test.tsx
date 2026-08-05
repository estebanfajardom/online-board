import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UploadForm } from "./UploadForm";

vi.mock("../api", () => ({
  uploadImage: vi.fn()
}));

describe("UploadForm", () => {
  it("muestra errores de validacion basicos", async () => {
    render(<UploadForm onUploaded={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: /enviar al tablero/i }));

    expect(await screen.findByText(/titulo y descripcion son obligatorios/i)).toBeInTheDocument();
  });
});
