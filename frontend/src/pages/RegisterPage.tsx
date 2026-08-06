import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    try {
      setSubmitting(true);
      await register({ nickname, email, password });
      navigate("/login", {
        replace: true,
        state: { successMessage: "Cuenta creada, ya puedes iniciar sesion." }
      });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "No se pudo registrar la cuenta.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen px-[clamp(1rem,2vw,2rem)] pb-28 pt-8 lg:pb-10">
      <section className="mx-auto max-w-xl rounded-[2rem] border border-white/10 bg-[#0b0f15] p-6 shadow-[0_30px_80px_rgba(0,0,0,0.45)] md:p-8">
        <p className="text-[0.68rem] uppercase tracking-[0.34em] text-cyan-300/75">Cuenta</p>
        <h1 className="mt-3 text-[clamp(2rem,3vw,3rem)] font-semibold text-white">Registrarse</h1>
        <form className="mt-6 grid gap-4" onSubmit={handleSubmit}>
          <label className="grid gap-2 text-sm text-white/75">
            Nickname
            <input
              name="nickname"
              autoComplete="username"
              required
              value={nickname}
              onChange={(event) => setNickname(event.target.value)}
              className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-white outline-none focus:border-cyan-400/70"
            />
          </label>
          <label className="grid gap-2 text-sm text-white/75">
            Email
            <input
              type="email"
              name="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-white outline-none focus:border-cyan-400/70"
            />
          </label>
          <label className="grid gap-2 text-sm text-white/75">
            Password
            <input
              type="password"
              name="password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-white outline-none focus:border-cyan-400/70"
            />
          </label>
          {error ? (
            <p className="rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</p>
          ) : null}
          <button
            type="submit"
            disabled={submitting}
            className="rounded-2xl bg-cyan-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:opacity-60"
          >
            {submitting ? "Creando..." : "Crear cuenta"}
          </button>
        </form>
        <p className="mt-5 text-sm text-white/55">
          Ya tienes cuenta?{" "}
          <Link to="/login" className="text-cyan-300 transition hover:text-cyan-200">
            Inicia sesion
          </Link>
        </p>
      </section>
    </main>
  );
}
