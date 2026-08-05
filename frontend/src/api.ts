import type { BoardState } from "./types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export async function fetchBoardState(): Promise<BoardState> {
  const response = await fetch(`${API_URL}/api/board/state`);

  if (!response.ok) {
    throw new Error("No se pudo cargar el tablero.");
  }

  return response.json();
}

export async function uploadImage(formData: FormData) {
  const response = await fetch(`${API_URL}/api/images`, {
    method: "POST",
    body: formData
  });

  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.error ?? "No se pudo subir la imagen.");
  }

  return payload;
}

export async function reportImage(imageId: string) {
  const response = await fetch(`${API_URL}/api/images/${imageId}/report`, {
    method: "POST"
  });

  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.error ?? "No se pudo reportar la imagen.");
  }

  return payload;
}
