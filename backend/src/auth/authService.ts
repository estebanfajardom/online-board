import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { AuthConflictError, AuthInvalidCredentialsError } from "./errors.js";
import type { LoginInput, RegisterInput } from "./schemas.js";

const DUMMY_PASSWORD_HASH = bcrypt.hashSync("online-board-dummy-password", 10);

export type AuthUser = {
  id: string;
  nickname: string;
  email: string;
  createdAt: Date;
};

type UserRecord = AuthUser & {
  passwordHash: string;
};

type UserLookup = {
  nickname: string;
  email: string;
};

type UserRepository = {
  findConflict(input: UserLookup): Promise<Pick<UserRecord, "nickname" | "email"> | null>;
  createUser(input: {
    nickname: string;
    email: string;
    passwordHash: string;
  }): Promise<UserRecord>;
  findByEmail(email: string): Promise<UserRecord | null>;
};

export class AuthService {
  constructor(private readonly userRepository: UserRepository) {}

  async register(input: RegisterInput) {
    const normalized = {
      nickname: input.nickname.trim().toLowerCase(),
      email: input.email.trim().toLowerCase(),
      password: input.password
    };

    const conflict = await this.userRepository.findConflict({
      nickname: normalized.nickname,
      email: normalized.email
    });

    if (conflict) {
      throw new AuthConflictError();
    }

    const passwordHash = await bcrypt.hash(normalized.password, 10);
    let user: UserRecord;
    try {
      user = await this.userRepository.createUser({
        nickname: normalized.nickname,
        email: normalized.email,
        passwordHash
      });
    } catch (error) {
      if (isPrismaUniqueConstraintError(error)) {
        throw new AuthConflictError();
      }
      throw error;
    }

    return this.toPublicUser(user);
  }

  async login(input: LoginInput) {
    const email = input.email.trim().toLowerCase();
    const user = await this.userRepository.findByEmail(email);

    const passwordHash = user?.passwordHash ?? DUMMY_PASSWORD_HASH;
    const passwordMatches = await bcrypt.compare(input.password, passwordHash);

    if (!user || !passwordMatches) {
      throw new AuthInvalidCredentialsError();
    }

    return {
      token: this.signToken(user.id),
      user: this.toPublicUser(user)
    };
  }

  verifyToken(token: string) {
    const payload = jwt.verify(token, env.JWT_SECRET) as { userId: string };
    return payload.userId;
  }

  verifyTokenOrNull(token: string) {
    try {
      return this.verifyToken(token);
    } catch {
      return null;
    }
  }

  signToken(userId: string) {
    return jwt.sign({ userId }, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"]
    });
  }

  private toPublicUser(user: AuthUser) {
    return {
      id: user.id,
      nickname: user.nickname,
      email: user.email,
      createdAt: user.createdAt
    };
  }
}

function isPrismaUniqueConstraintError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}
