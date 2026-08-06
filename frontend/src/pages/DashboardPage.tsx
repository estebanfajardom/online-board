import { useEffect, useState } from "react";
import { fetchMyUploads } from "../api";
import { useAuth } from "../auth/AuthContext";
import type { UploadRecord } from "../types";

export function DashboardPage() {
  const { token, user } = useAuth();
  const [uploads, setUploads] = useState<UploadRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    if (!token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    fetchMyUploads(token)
      .then((payload) => {
        if (cancelled) {
          return;
        }
        setUploads(payload.uploads);
        setError(null);
      })
      .catch((nextError) => {
        if (cancelled) {
          return;
        }
        setError(nextError instanceof Error ? nextError.message : "No se pudo cargar tu historial.");
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <main className="min-h-screen px-[clamp(1rem,2vw,2rem)] pb-28 pt-8 lg:pb-10">
      <section className="mx-auto max-w-5xl rounded-[2rem] border border-white/10 bg-[#0b0f15] p-6 shadow-[0_30px_80px_rgba(0,0,0,0.45)] md:p-8">
        <p className="text-[0.68rem] uppercase tracking-[0.34em] text-cyan-300/75">Mi cuenta</p>
        <h1 className="mt-3 text-[clamp(2rem,3vw,3rem)] font-semibold text-white">Dashboard de {user?.nickname}</h1>
        <p className="mt-2 text-sm text-white/55">Aqui ves el historial final de las imagenes asociadas a tu cuenta.</p>

        {loading ? <p className="mt-6 text-sm text-white/60">Cargando historial...</p> : null}
        {error ? (
          <p className="mt-6 rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</p>
        ) : null}

        {!loading && !error ? (
          uploads.length === 0 ? (
            <div className="mt-6 rounded-[1.6rem] border border-dashed border-white/10 bg-white/[0.03] p-6 text-sm text-white/55">
              Todavia no hay uploads historicos asociados a esta cuenta.
            </div>
          ) : (
            <div className="mt-6 overflow-x-auto rounded-[1.6rem] border border-white/15 bg-white/[0.02]">
              <table className="w-full min-w-[720px] border-collapse text-left text-sm text-white/75">
                <thead>
                  <tr className="divide-x divide-white/10 border-b border-white/15 bg-white/[0.04] text-[0.68rem] uppercase tracking-[0.2em] text-white/50">
                    <th scope="col" className="px-5 py-4 font-medium">
                      Imagen
                    </th>
                    <th scope="col" className="px-5 py-4 font-medium">
                      Like
                    </th>
                    <th scope="col" className="px-5 py-4 font-medium">
                      Fire
                    </th>
                    <th scope="col" className="px-5 py-4 font-medium">
                      Vistas
                    </th>
                    <th scope="col" className="px-5 py-4 font-medium">
                      Subido
                    </th>
                    <th scope="col" className="px-5 py-4 font-medium">
                      Salió
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {uploads.map((upload) => (
                    <tr
                      key={upload.id}
                      className="divide-x divide-white/10 align-top odd:bg-white/[0.015] hover:bg-white/[0.04]"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-white">{upload.title}</p>
                        <p className="mt-1 max-w-sm text-xs leading-5 text-white/55">{upload.description}</p>
                      </td>
                      <td className="px-5 py-4">{upload.likes}</td>
                      <td className="px-5 py-4">{upload.fire}</td>
                      <td className="px-5 py-4">{upload.totalViews}</td>
                      <td className="px-5 py-4 text-xs text-white/55">
                        {new Date(upload.uploadedAt).toLocaleString()}
                      </td>
                      <td className="px-5 py-4 text-xs text-white/55">
                        {new Date(upload.removedAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : null}
      </section>
    </main>
  );
}
