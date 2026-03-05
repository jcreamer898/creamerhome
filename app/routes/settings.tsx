import { NavLink, Outlet } from "react-router";

export default function SettingsLayout() {
  return (
    <div className="grid gap-6 md:grid-cols-[220px_1fr]">
      <aside className="rounded-lg border border-slate-200 bg-white p-3">
        <h2 className="mb-3 px-2 text-sm font-semibold text-slate-700">Integrations</h2>
        <nav className="space-y-1 text-sm">
          <NavLink
            to="/settings/hue"
            className={({ isActive }) =>
              `block rounded px-2 py-1.5 ${isActive ? "bg-slate-900 text-white" : "hover:bg-slate-100"}`
            }
          >
            Philips Hue
          </NavLink>
          <NavLink
            to="/settings/calendar"
            className={({ isActive }) =>
              `block rounded px-2 py-1.5 ${isActive ? "bg-slate-900 text-white" : "hover:bg-slate-100"}`
            }
          >
            Outlook Calendar
          </NavLink>
        </nav>
      </aside>
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <Outlet />
      </section>
    </div>
  );
}
