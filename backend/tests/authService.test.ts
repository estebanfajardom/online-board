import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthService } from "../src/auth/authService.js";
import { AUTH_CONFLICT_MESSAGE, AuthConflictError, AuthInvalidCredentialsError } from "../src/auth/errors.js";

const { mockEnv } = vi.hoisted(() => ({
  mockEnv: {
    JWT_SECRET: "test-secret",
    JWT_EXPIRES_IN: "7d"
  }
}));

vi.mock("../src/config/env.js", () => ({
  env: mockEnv
}));

function buildRepository(overrides: Record<string, unknown> = {}) {
  const repository = {
    findConflict: vi.fn().mockResolvedValue(null),
    createUser: vi.fn(async (input: { nickname: string; email: string; passwordHash: string }) => ({
      id: "user-1",
      nickname: input.nickname,
      email: input.email,
      passwordHash: input.passwordHash,
      createdAt: new Date("2026-08-05T00:00:00.000Z")
    })),
    findByEmail: vi.fn().mockResolvedValue(null),
    ...overrides
  };

  return repository as typeof repository & {
    findConflict: ReturnType<typeof vi.fn>;
    createUser: ReturnType<typeof vi.fn>;
    findByEmail: ReturnType<typeof vi.fn>;
  };
}

describe("AuthService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("registra normalizando nickname/email y guardando password hasheada", async () => {
    const repository = buildRepository();
    const service = new AuthService(repository as any);

    const user = await service.register({
      nickname: " Parce ",
      email: "PARCE@EXAMPLE.COM ",
      password: "supersegura"
    });

    expect(repository.findConflict).toHaveBeenCalledWith({
      nickname: "parce",
      email: "parce@example.com"
    });
    const createInput = repository.createUser.mock.calls[0][0];
    expect(createInput.nickname).toBe("parce");
    expect(createInput.email).toBe("parce@example.com");
    expect(createInput.passwordHash).not.toBe("supersegura");
    expect(await bcrypt.compare("supersegura", createInput.passwordHash)).toBe(true);
    expect(user).toEqual({
      id: "user-1",
      nickname: "parce",
      email: "parce@example.com",
      createdAt: new Date("2026-08-05T00:00:00.000Z")
    });
  });

  it("convierte una constraint P2002 en conflicto generico", async () => {
    const repository = buildRepository({
      createUser: vi.fn().mockRejectedValue(Object.assign(new Error("Unique failed"), { code: "P2002" }))
    });
    const service = new AuthService(repository as any);

    await expect(
      service.register({
        nickname: "parce",
        email: "parce@example.com",
        password: "supersegura"
      })
    ).rejects.toMatchObject({
      name: "AuthConflictError",
      message: AUTH_CONFLICT_MESSAGE
    });
  });

  it("devuelve conflicto generico si nickname o email ya existen", async () => {
    const repository = buildRepository({
      findConflict: vi.fn().mockResolvedValue({ nickname: "parce", email: "parce@example.com" })
    });
    const service = new AuthService(repository as any);

    await expect(
      service.register({
        nickname: "PARCE",
        email: "PARCE@example.com",
        password: "supersegura"
      })
    ).rejects.toBeInstanceOf(AuthConflictError);
    await expect(
      service.register({
        nickname: "PARCE",
        email: "PARCE@example.com",
        password: "supersegura"
      })
    ).rejects.toThrow(AUTH_CONFLICT_MESSAGE);
  });

  it("rechaza login con password incorrecta usando bcrypt real", async () => {
    const repository = buildRepository({
      findByEmail: vi.fn().mockResolvedValue({
        id: "user-1",
        nickname: "parce",
        email: "parce@example.com",
        passwordHash: await bcrypt.hash("correcta", 10),
        createdAt: new Date("2026-08-05T00:00:00.000Z")
      })
    });
    const service = new AuthService(repository as any);

    await expect(service.login({ email: "PARCE@example.com ", password: "mala" })).rejects.toBeInstanceOf(
      AuthInvalidCredentialsError
    );
    expect(repository.findByEmail).toHaveBeenCalledWith("parce@example.com");
  });

  it("ejecuta bcrypt.compare tanto para usuario inexistente como para password incorrecta", async () => {
    const compareSpy = vi.spyOn(bcrypt, "compare");
    const serviceWithoutUser = new AuthService(
      buildRepository({
        findByEmail: vi.fn().mockResolvedValue(null)
      }) as any
    );
    const serviceWithWrongPassword = new AuthService(
      buildRepository({
        findByEmail: vi.fn().mockResolvedValue({
          id: "user-1",
          nickname: "parce",
          email: "parce@example.com",
          passwordHash: await bcrypt.hash("correcta", 10),
          createdAt: new Date("2026-08-05T00:00:00.000Z")
        })
      }) as any
    );

    await expect(serviceWithoutUser.login({ email: "missing@example.com", password: "mala" })).rejects.toBeInstanceOf(
      AuthInvalidCredentialsError
    );
    await expect(
      serviceWithWrongPassword.login({ email: "parce@example.com", password: "mala" })
    ).rejects.toBeInstanceOf(AuthInvalidCredentialsError);

    expect(compareSpy).toHaveBeenCalledTimes(2);
    compareSpy.mockRestore();
  });

  it("verifica tokens validos y rechaza tokens expirados o firmados con otro secreto", () => {
    const service = new AuthService(buildRepository() as any);
    const token = service.signToken("user-1");
    const expiredToken = jwt.sign({ userId: "user-1" }, mockEnv.JWT_SECRET, { expiresIn: "-1s" });
    const wrongSecretToken = jwt.sign({ userId: "user-1" }, "other-secret");

    expect(service.verifyToken(token)).toBe("user-1");
    expect(() => service.verifyToken(expiredToken)).toThrow();
    expect(service.verifyTokenOrNull(expiredToken)).toBeNull();
    expect(() => service.verifyToken(wrongSecretToken)).toThrow();
    expect(service.verifyTokenOrNull(wrongSecretToken)).toBeNull();
  });
});
