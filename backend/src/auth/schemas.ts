import { z } from "zod";

export const registerSchema = z.object({
  nickname: z.string().trim().min(1, "El nickname es obligatorio.").max(40),
  email: z.string().trim().min(1, "El email es obligatorio.").email("Email invalido."),
  password: z.string().min(8, "La password debe tener al menos 8 caracteres.").max(120)
});

export const loginSchema = z.object({
  email: z.string().trim().min(1, "El email es obligatorio.").email("Email invalido."),
  password: z.string().min(1, "La password es obligatoria.")
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
