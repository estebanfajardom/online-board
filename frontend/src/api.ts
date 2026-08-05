import type { AuthUser, BoardState, UploadRecord } from "./types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export async function fetchBoardState(): Promise<BoardState> {
  const response = await fetch(`${API_URL}/api/board/state`);

  if (!response.ok) {
    throw new Error("No se pudo cargar el tablero.");
  }

  return response.json();
}

export async function uploadImage(formData: FormData, token?: string) {
  const response = await fetch(`${API_URL}/api/images`, {
    method: "POST",
    body: formData,
    headers: token
      ? {
          Authorization: `Bearer ${token}`
        }
      : undefined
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

export async function registerUser(input: { nickname: string; email: string; password: string }) {
  const response = await fetch(`${API_URL}/api/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(input)
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.error ?? "No se pudo registrar la cuenta.");
  }

  return payload as { user: AuthUser };
}

export async function loginUser(input: { email: string; password: string }) {
  const response = await fetch(`${API_URL}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(input)
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.error ?? "No se pudo iniciar sesion.");
  }

  return payload as { token: string; user: AuthUser };
}

export async function fetchMyUploads(token: string) {
  const response = await fetch(`${API_URL}/api/me/uploads`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.error ?? "No se pudo cargar tu historial.");
  }

  return payload as { uploads: UploadRecord[] };
}
