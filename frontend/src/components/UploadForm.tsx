import { useState } from "react";
import { uploadImage } from "../api";

type UploadFormProps = {
  onUploaded: () => Promise<void> | void;
};

const maxUploadSizeMb = Number(import.meta.env.VITE_MAX_UPLOAD_SIZE_MB ?? 5);

export function UploadForm({ onUploaded }: UploadFormProps) {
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
      await uploadImage(formData);
      setSuccess("Imagen enviada a la cola.");
      setTitle("");
      setDescription("");
      setFile(null);
      setIsPriority(false);
      await onUploaded();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "No se pudo subir la imagen.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      className="rounded-[2rem] border border-board-100 bg-white/80 p-6 shadow-frame backdrop-blur"
      onSubmit={handleSubmit}
    >
      <div className="mb-4">
        <h2 className="text-2xl font-semibold text-board-900">Sube tu imagen</h2>
        <p className="mt-1 text-sm text-board-700">
          Sin registro, con cola publica y moderacion mock para el MVP local.
        </p>
      </div>

      <div className="grid gap-4">
        <label className="grid gap-1 text-sm font-medium text-board-900">
          Titulo
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="rounded-xl border border-board-100 bg-board-50 px-4 py-3 outline-none transition focus:border-board-500"
            maxLength={120}
          />
        </label>

        <label className="grid gap-1 text-sm font-medium text-board-900">
          Descripcion
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className="min-h-28 rounded-xl border border-board-100 bg-board-50 px-4 py-3 outline-none transition focus:border-board-500"
            maxLength={500}
          />
        </label>

        <label className="grid gap-1 text-sm font-medium text-board-900">
          Imagen
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            className="rounded-xl border border-dashed border-board-100 bg-board-50 px-4 py-3"
          />
        </label>

        <label className="flex items-center gap-3 rounded-xl border border-board-100 bg-board-50 px-4 py-3 text-sm text-board-900">
          <input
            type="checkbox"
            checked={isPriority}
            onChange={(event) => setIsPriority(event.target.checked)}
          />
          Probar prioridad manual (solo test del MVP)
        </label>
      </div>

      {error ? <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
      {success ? (
        <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</p>
      ) : null}

      <button
        type="submit"
        disabled={submitting}
        className="mt-5 w-full rounded-xl bg-board-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-board-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? "Subiendo..." : "Enviar al tablero"}
      </button>
    </form>
  );
}
