const DEFAULT_SLOT_DURATION_SECONDS = 40;

function getSlotDurationSeconds() {
  const value = Number(import.meta.env.VITE_SLOT_DURATION_SECONDS ?? DEFAULT_SLOT_DURATION_SECONDS);
  return Number.isFinite(value) && value > 0 ? value : DEFAULT_SLOT_DURATION_SECONDS;
}

export function HowItWorksPage() {
  const slotDurationSeconds = getSlotDurationSeconds();

  return (
    <main className="min-h-screen px-[clamp(1rem,2vw,2rem)] pb-28 pt-8 lg:pb-10">
      <section className="mx-auto max-w-5xl rounded-[2rem] border border-white/10 bg-[#0b0f15] p-6 shadow-[0_30px_80px_rgba(0,0,0,0.45)] md:p-8">
        <p className="text-[0.68rem] uppercase tracking-[0.34em] text-cyan-300/75">Como funciona</p>
        <h1 className="mt-3 text-[clamp(2rem,3vw,3.2rem)] font-semibold text-white">Subes, esperas tu turno y apareces en vivo.</h1>
        <div className="mt-6 grid gap-4 text-sm leading-7 text-white/72">
          <p>
            Puedes subir una imagen gratis sin registro. El limite diario por IP sigue activo para evitar abuso,
            pero la cuenta es opcional si luego quieres ver el historial de tus subidas.
          </p>
          <p>
            Cada imagen aprobada entra a la cola publica y, cuando le toca, se muestra en el slot unico durante{" "}
            <strong className="text-white">{slotDurationSeconds} segundos</strong> con actualizacion en vivo para todos los visitantes.
          </p>
          <p>
            Antes de entrar a la cola, la imagen pasa por moderacion automatica del MVP. Tambien hay un limite de
            reacciones por foto e IP para que las metricas no se inflen artificialmente.
          </p>
          <p>
            Si decides crear cuenta, tu dashboard guardara el historial final de tus uploads: titulo, descripcion,
            likes, fire, vistas totales y cuando salieron de pantalla.
          </p>
        </div>
      </section>
    </main>
  );
}
