import type { AuthUser, BoardState, UploadRecord } from "./types";

const DEFAULT_API_URL = "http://localhost:4000";
const DEFAULT_WS_URL = "http://localhost:4000";
const DEFAULT_SLOT_COUNT = 1;
const DEFAULT_SLOT_DURATION_SECONDS = 40;

export const API_URL = import.meta.env.VITE_API_URL ?? DEFAULT_API_URL;
export const WS_URL = import.meta.env.VITE_WS_URL ?? DEFAULT_WS_URL;
export const SLOT_COUNT = readPositiveNumberEnv(import.meta.env.VITE_SLOT_COUNT, DEFAULT_SLOT_COUNT);
export const SLOT_DURATION_SECONDS = readPositiveNumberEnv(
  import.meta.env.VITE_SLOT_DURATION_SECONDS,
  DEFAULT_SLOT_DURATION_SECONDS
);

type JsonRequestInit = RequestInit & {
  defaultErrorMessage: string;
};

export async function fetchBoardState(): Promise<BoardState> {
  return requestJson<BoardState>(`${API_URL}/api/board/state`, {
    defaultErrorMessage: "No se pudo cargar el tablero."
  });
}

export async function uploadImage(formData: FormData, token?: string) {
  return requestJson(`${API_URL}/api/images`, {
    method: "POST",
    body: formData,
    defaultErrorMessage: "No se pudo subir la imagen.",
    headers: token
      ? {
          Authorization: `Bearer ${token}`
        }
      : undefined
  });
}

export async function reportImage(imageId: string) {
  return requestJson(`${API_URL}/api/images/${imageId}/report`, {
    method: "POST",
    defaultErrorMessage: "No se pudo reportar la imagen."
  });
}

export async function registerUser(input: { nickname: string; email: string; password: string }) {
  return requestJson<{ user: AuthUser }>(`${API_URL}/api/auth/register`, {
    method: "POST",
    defaultErrorMessage: "No se pudo registrar la cuenta.",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(input)
  });
}

export async function loginUser(input: { email: string; password: string }) {
  return requestJson<{ token: string; user: AuthUser }>(`${API_URL}/api/auth/login`, {
    method: "POST",
    defaultErrorMessage: "No se pudo iniciar sesion.",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(input)
  });
}

export async function fetchMyUploads(token: string) {
  return requestJson<{ uploads: UploadRecord[] }>(`${API_URL}/api/me/uploads`, {
    defaultErrorMessage: "No se pudo cargar tu historial.",
    headers: {
      Authorization: `Bearer ${token}`
    }
  });
}

async function requestJson<T>(url: string, { defaultErrorMessage, ...init }: JsonRequestInit): Promise<T> {
  const response = await fetch(url, init);

  if (!response.ok) {
    const errorPayload = await parseJsonSafely(response);
    const message =
      isErrorPayload(errorPayload) && typeof errorPayload.error === "string"
        ? errorPayload.error
        : defaultErrorMessage;
    throw new Error(message);
  }

  const payload = await parseJsonSafely(response);
  if (payload === null) {
    throw new Error(defaultErrorMessage);
  }

  return payload as T;
}

async function parseJsonSafely(response: Response) {
  const contentType = response.headers.get("content-type");
  if (!contentType?.includes("application/json")) {
    return null;
  }

  try {
    return await response.json();
  } catch {
    return null;
  }
}

function isErrorPayload(payload: unknown): payload is { error?: string } {
  return typeof payload === "object" && payload !== null;
}

function readPositiveNumberEnv(rawValue: string | undefined, fallback: number) {
  const parsedValue = Number(rawValue ?? fallback);
  return Number.isFinite(parsedValue) && parsedValue > 0 ? parsedValue : fallback;
}
