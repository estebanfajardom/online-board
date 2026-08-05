import { Prisma, type PrismaClient } from "@prisma/client";
import { AuthConflictError } from "../auth/errors.js";

export function createPrismaUserRepository(prisma: PrismaClient) {
  return {
    async findConflict(input: { nickname: string; email: string }) {
      return prisma.user.findFirst({
        where: {
          OR: [{ nickname: input.nickname }, { email: input.email }]
        },
        select: {
          nickname: true,
          email: true
        }
      });
    },
    async createUser(input: { nickname: string; email: string; passwordHash: string }) {
      try {
        return await prisma.user.create({
          data: input
        });
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
          throw new AuthConflictError();
        }
        throw error;
      }
    },
    async findByEmail(email: string) {
      return prisma.user.findUnique({
        where: { email }
      });
    }
  };
}
