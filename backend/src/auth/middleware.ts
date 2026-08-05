import type { NextFunction, Request, Response } from "express";
import type { AuthService } from "./authService.js";

function readBearerToken(headerValue?: string) {
  if (!headerValue?.startsWith("Bearer ")) {
    return null;
  }

  const token = headerValue.slice("Bearer ".length).trim();
  return token || null;
}

export function resolveOptionalUserId(request: Request, authService: AuthService) {
  const token = readBearerToken(request.header("authorization"));
  if (!token) {
    return null;
  }

  return authService.verifyTokenOrNull(token);
}

export function requireAuth(authService: AuthService) {
  return (request: Request, response: Response, next: NextFunction) => {
    const token = readBearerToken(request.header("authorization"));

    if (!token) {
      response.status(401).json({ error: "Token requerido." });
      return;
    }

    const userId = authService.verifyTokenOrNull(token);
    if (!userId) {
      response.status(401).json({ error: "Token invalido." });
      return;
    }

    request.authUserId = userId;
    next();
  };
}
