import { Outlet, NavLink, useLocation } from 'react-router-dom';

const linkClass = ({ isActive }) =>
  `layout__nav-link ${isActive ? 'layout__nav-link--active' : ''}`.trim();

export default function Layout() {
  const location = useLocation();
  const hideNav = location.pathname.startsWith('/customer/');

  return (
    <div className="app-shell">
      <main className="app-main">
        <Outlet />
      </main>
      {!hideNav && (
        <nav className="bottom-nav" aria-label="Primary">
          <NavLink to="/" end className={linkClass}>
            <span className="bottom-nav__icon" aria-hidden>
              ⊕
            </span>
            <span>Add</span>
          </NavLink>
          <NavLink to="/tabs" className={linkClass}>
            <span className="bottom-nav__icon" aria-hidden>
              ☰
            </span>
            <span>Tabs</span>
          </NavLink>
          <NavLink to="/add" className={linkClass}>
            <span className="bottom-nav__icon" aria-hidden>
              ✚
            </span>
            <span>New</span>
          </NavLink>
        </nav>
      )}
    </div>
  );
}
