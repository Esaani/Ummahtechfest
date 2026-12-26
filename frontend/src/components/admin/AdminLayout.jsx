import { PUBLIC_URL, isStaffMode } from '../../config/appMode'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { ADMIN_NAV, filterByPermission } from '../../config/adminPermissions'
import logo from '../../assets/logo.png'

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const navItems = filterByPermission(ADMIN_NAV, user)
  const location = useLocation()
  const [drawerOpen, setDrawerOpen] = useState(false)

  // Close the mobile drawer whenever the route changes
  useEffect(() => {
    setDrawerOpen(false)
  }, [location.pathname])

  return (
    <div className="admin-shell min-h-screen bg-background text-on-background font-body">
      {/* Mobile top bar */}
      <header className="lg:hidden sticky top-0 z-40 h-14 px-4 flex items-center justify-between bg-forest-deep text-white">
        <Link to="/admin" className="flex items-center gap-3">
          <img src={logo} alt="Ummah Tech Fest" className="h-8 w-auto" />
          <span className="text-xs font-bold uppercase tracking-widest text-primary-fixed">CMS</span>
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen((v) => !v)}
          className="w-10 h-10 flex items-center justify-center border border-white/25"
          aria-label={drawerOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={drawerOpen}
        >
          <span className="material-symbols-outlined">{drawerOpen ? 'close' : 'menu'}</span>
        </button>
      </header>

      {drawerOpen && (
        <button
          type="button"
          aria-label="Close menu"
          className="lg:hidden fixed inset-0 z-40 bg-black/50"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      {/* Sidebar: fixed to the viewport, scrolls on its own if the menu is tall */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 flex flex-col bg-forest-deep text-white transition-transform duration-200 lg:translate-x-0 ${
          drawerOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Admin navigation"
      >
        <div className="px-5 pt-6 pb-4 shrink-0">
          <Link to="/admin" className="inline-block">
            <img src={logo} alt="Ummah Tech Fest" className="h-12 w-auto" />
          </Link>
          <p className="mt-3 text-[11px] font-technical font-bold uppercase tracking-[0.18em] text-primary-fixed">CMS Admin</p>
        </div>

        <nav className="flex-1 overflow-y-auto py-2" aria-label="Sections">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 border-l-4 py-2.5 text-sm transition-colors ${
                  item.isSubItem ? 'pl-11 pr-4 text-[13px]' : 'pl-4 pr-4'
                } ${
                  isActive
                    ? 'border-primary-fixed bg-white/10 text-primary-fixed font-bold'
                    : 'border-transparent text-white/80 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <span className={`material-symbols-outlined ${item.isSubItem ? 'text-[18px]' : 'text-xl'}`}>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="shrink-0 border-t border-white/15 px-5 py-4 text-sm">
          <p className="truncate text-white/70" title={user?.email}>
            {user?.admin_role_label || user?.email}
          </p>
          <div className="mt-3 flex items-center gap-5">
            {isStaffMode ? (
              PUBLIC_URL && <a href={PUBLIC_URL} className="text-white hover:text-primary-fixed transition-colors">View site</a>
            ) : (
              <Link to="/" className="text-white hover:text-primary-fixed transition-colors">View site</Link>
            )}
            <button type="button" onClick={logout} className="text-primary-fixed hover:underline">
              Log out
            </button>
          </div>
        </div>
      </aside>

      <main className="lg:pl-64 min-w-0">
        <div className="px-margin-mobile md:px-10 py-8 md:py-10 max-w-[1400px] mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
