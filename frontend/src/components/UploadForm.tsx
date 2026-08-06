import { useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { uploadImage } from "../api";

type UploadFormProps = {
  onUploaded: () => Promise<void> | void;
  onClose?: () => void;
};

const maxUploadSizeMb = Number(import.meta.env.VITE_MAX_UPLOAD_SIZE_MB ?? 5);

export function UploadForm({ onUploaded, onClose }: UploadFormProps) {
  const { token } = useAuth();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [isPriority, setIsPriority] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!title.trim() || !description.trim()) {
      setError("Titulo y descripcion son obligatorios.");
      return;
    }

    if (!file) {
      setError("Selecciona una imagen.");
      return;
    }

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Solo se permiten imagenes JPG, PNG o WEBP.");
      return;
    }

    if (file.size > maxUploadSizeMb * 1024 * 1024) {
      setError(`La imagen supera el maximo permitido de ${maxUploadSizeMb}MB.`);
      return;
    }

    const formData = new FormData();
    formData.append("title", title.trim());
    formData.append("description", description.trim());
    formData.append("isPriority", String(isPriority));
    formData.append("image", file);

    try {
      setSubmitting(true);
      await uploadImage(formData, token ?? undefined);
      setSuccess("Imagen enviada a la cola.");
      setTitle("");
      setDescription("");
      setFile(null);
      setIsPriority(false);
      await onUploaded();
      onClose?.();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "No se pudo subir la imagen.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      className="relative rounded-[1.75rem] border border-white/10 bg-[#111318]/95 p-6 text-white shadow-[0_30px_80px_rgba(0,0,0,0.45)] backdrop-blur-xl"
      onSubmit={handleSubmit}
    >
      {onClose ? (
        <button
          type="button"
          aria-label="Cerrar modal de upload"
          onClick={onClose}
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-lg text-white/75 transition hover:bg-white/10 hover:text-white"
        >
          ×
        </button>
      ) : null}

      <div className="mb-5">
        <p className="text-[0.68rem] uppercase tracking-[0.32em] text-cyan-300/80">Upload Console</p>
        <h2 className="mt-2 text-[clamp(1.6rem,2.2vw,2.2rem)] font-semibold text-white">Sube tu imagen</h2>
        <p className="mt-2 text-sm text-white/60">
          Sin registro si quieres, o asociada a tu cuenta para guardar historial.
        </p>
      </div>

      <div className="grid gap-4">
        <label className="grid gap-1 text-sm font-medium text-white/80">
          Titulo
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-white outline-none transition placeholder:text-white/30 focus:border-cyan-400/70"
            maxLength={120}
          />
        </label>

        <label className="grid gap-1 text-sm font-medium text-white/80">
          Descripcion
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className="min-h-28 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-white outline-none transition placeholder:text-white/30 focus:border-cyan-400/70"
            maxLength={500}
          />
        </label>

        <label className="grid gap-1 text-sm font-medium text-white/80">
          Imagen
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            className="rounded-2xl border border-dashed border-white/15 bg-white/[0.04] px-4 py-3 text-sm text-white/70 file:mr-4 file:rounded-full file:border-0 file:bg-cyan-400/15 file:px-4 file:py-2 file:text-sm file:font-medium file:text-cyan-200"
          />
        </label>

        <label className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white/75">
          <input
            type="checkbox"
            checked={isPriority}
            onChange={(event) => setIsPriority(event.target.checked)}
            className="h-4 w-4 accent-cyan-400"
          />
          Probar prioridad manual (solo test del MVP)
        </label>
      </div>

      {error ? (
        <p className="mt-4 rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="mt-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          {success}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={submitting}
        className="mt-5 w-full rounded-2xl bg-cyan-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? "Subiendo..." : "Enviar al tablero"}
      </button>
    </form>
  );
}
