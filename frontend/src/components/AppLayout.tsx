import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

function navClassName(isActive: boolean) {
  return `rounded-2xl px-4 py-3 text-sm transition ${
    isActive
      ? "bg-cyan-400 text-slate-950 shadow-[0_18px_40px_rgba(34,211,238,0.22)]"
      : "border border-white/10 bg-white/[0.03] text-white/72 hover:bg-white/[0.07]"
  }`;
}

export function AppLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-[#050608] text-white">
      <div className="lg:pr-[var(--desktop-sidebar-width)]">
        <Outlet />
      </div>

      <aside className="fixed right-0 top-0 hidden h-screen border-l border-white/10 bg-[#0b0f15]/96 p-6 backdrop-blur-xl lg:flex lg:w-[var(--desktop-sidebar-width)] lg:flex-col">
        <div>
          <p className="text-[0.68rem] uppercase tracking-[0.34em] text-cyan-300/75">Online Board</p>
          <h2 className="mt-3 text-2xl font-semibold text-white">Navegacion</h2>
          <p className="mt-2 text-sm leading-6 text-white/55">
            Un solo slot dominante, cuentas opcionales e historial personal.
          </p>
        </div>

        <nav aria-label="Navegacion principal" className="mt-8 grid gap-3">
          <NavLink to="/" end className={({ isActive }) => navClassName(isActive)}>
            Inicio
          </NavLink>
          <NavLink to="/como-funciona" className={({ isActive }) => navClassName(isActive)}>
            Como funciona
          </NavLink>
          {user ? (
            <NavLink to="/mi-cuenta" className={({ isActive }) => navClassName(isActive)}>
              Mi cuenta
            </NavLink>
          ) : (
            <>
              <NavLink to="/login" className={({ isActive }) => navClassName(isActive)}>
                Iniciar sesion
              </NavLink>
              <NavLink to="/register" className={({ isActive }) => navClassName(isActive)}>
                Registrarse
              </NavLink>
            </>
          )}
        </nav>

        <div className="mt-auto rounded-[1.6rem] border border-white/10 bg-white/[0.03] p-4">
          {user ? (
            <>
              <p className="text-sm font-semibold text-white">{user.nickname}</p>
              <p className="mt-1 text-sm text-white/55">{user.email}</p>
              <button
                type="button"
                onClick={logout}
                className="mt-4 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/75 transition hover:bg-white/10 hover:text-white"
              >
                Cerrar sesion
              </button>
            </>
          ) : (
            <>
              <p className="text-sm font-semibold text-white">Cuenta opcional</p>
              <p className="mt-2 text-sm leading-6 text-white/55">
                Inicia sesion si quieres guardar el historial de tus subidas.
              </p>
            </>
          )}
        </div>
      </aside>

      <nav
        aria-label="Navegacion movil"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0b0f15]/96 px-4 py-3 backdrop-blur-xl lg:hidden"
      >
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2">
          <NavLink to="/" end className={({ isActive }) => navClassName(isActive)}>
            Inicio
          </NavLink>
          <NavLink to="/como-funciona" className={({ isActive }) => navClassName(isActive)}>
            Como funciona
          </NavLink>
          <NavLink to={user ? "/mi-cuenta" : "/login"} className={({ isActive }) => navClassName(isActive)}>
            {user ? "Mi cuenta" : "Sesion"}
          </NavLink>
        </div>
      </nav>
    </div>
  );
}
