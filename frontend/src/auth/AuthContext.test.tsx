import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Routes, Route } from "react-router-dom";
import { ProtectedRoute } from "../components/ProtectedRoute";
import { LoginPage } from "../pages/LoginPage";
import { RegisterPage } from "../pages/RegisterPage";
import { renderWithProviders } from "../test/renderWithProviders";

const loginUser = vi.fn();
const registerUser = vi.fn();

vi.mock("../api", () => ({
  SLOT_DURATION_SECONDS: 40,
  loginUser: (...args: unknown[]) => loginUser(...args),
  registerUser: (...args: unknown[]) => registerUser(...args)
}));

afterEach(() => {
  cleanup();
});

function renderAuthRoutes(initialEntries: string[]) {
  return renderWithProviders(
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/mi-cuenta" element={<div>Dashboard mock</div>} />
    </Routes>,
    initialEntries
  );
}

describe("Auth pages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  it("permite registrarse con exito", async () => {
    registerUser.mockResolvedValue({
      user: {
        id: "user-1",
        nickname: "parce",
        email: "parce@example.com",
        createdAt: "2026-08-05T00:00:00.000Z"
      }
    });
    renderAuthRoutes(["/register"]);

    fireEvent.change(screen.getByLabelText(/nickname/i), { target: { value: "parce" } });
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: "parce@example.com" } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: "supersegura" } });
    fireEvent.click(screen.getByRole("button", { name: /crear cuenta/i }));

    await waitFor(() => expect(registerUser).toHaveBeenCalled());
    expect(await screen.findByText("Cuenta creada, ya puedes iniciar sesion.")).toBeInTheDocument();
  });

  it("muestra error de registro cuando falla la API", async () => {
    registerUser.mockRejectedValue(new Error("Email ya registrado."));
    renderAuthRoutes(["/register"]);

    fireEvent.change(screen.getByLabelText(/nickname/i), { target: { value: "parce" } });
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: "parce@example.com" } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: "supersegura" } });
    fireEvent.click(screen.getByRole("button", { name: /crear cuenta/i }));

    expect(await screen.findByText("Email ya registrado.")).toBeInTheDocument();
  });

  it("permite iniciar sesion y persistir la sesion", async () => {
    loginUser.mockResolvedValue({
      token: "jwt-demo",
      user: {
        id: "user-1",
        nickname: "parce",
        email: "parce@example.com",
        createdAt: "2026-08-05T00:00:00.000Z"
      }
    });
    renderAuthRoutes(["/login"]);

    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: "parce@example.com" } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: "supersegura" } });
    fireEvent.click(screen.getByRole("button", { name: /entrar/i }));

    await waitFor(() => expect(screen.getByText("Dashboard mock")).toBeInTheDocument());
    expect(window.localStorage.getItem("online-board-auth")).toContain("jwt-demo");
  });

  it("ignora sesiones guardadas sin token valido", async () => {
    window.localStorage.setItem(
      "online-board-auth",
      JSON.stringify({
        token: "",
        user: {
          id: "user-1",
          nickname: "parce",
          email: "parce@example.com",
          createdAt: "2026-08-05T00:00:00.000Z"
        }
      })
    );

    renderWithProviders(
      <Routes>
        <Route path="/login" element={<div>Login mock</div>} />
        <Route element={<ProtectedRoute />}>
          <Route path="/mi-cuenta" element={<div>Dashboard mock</div>} />
        </Route>
      </Routes>,
      ["/mi-cuenta"]
    );

    expect(await screen.findByText("Login mock")).toBeInTheDocument();
    expect(window.localStorage.getItem("online-board-auth")).toBeNull();
  });

  it("muestra error de login cuando falla la API", async () => {
    loginUser.mockRejectedValue(new Error("Credenciales invalidas."));
    renderAuthRoutes(["/login"]);

    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: "parce@example.com" } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: "mala" } });
    fireEvent.click(screen.getByRole("button", { name: /entrar/i }));

    expect(await screen.findByText("Credenciales invalidas.")).toBeInTheDocument();
  });

  it("degrada sin romperse si localStorage falla", async () => {
    const getItemSpy = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    const setItemSpy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("quota", "QuotaExceededError");
    });
    loginUser.mockResolvedValue({
      token: "jwt-demo",
      user: {
        id: "user-1",
        nickname: "parce",
        email: "parce@example.com",
        createdAt: "2026-08-05T00:00:00.000Z"
      }
    });

    renderAuthRoutes(["/login"]);

    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: "parce@example.com" } });
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: "supersegura" } });
    fireEvent.click(screen.getByRole("button", { name: /entrar/i }));

    await waitFor(() => expect(screen.getByText("Dashboard mock")).toBeInTheDocument());

    getItemSpy.mockRestore();
    setItemSpy.mockRestore();
  });
});
