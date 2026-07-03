import { NavLink } from 'react-router-dom';
import { SCREEN_ROUTES } from '../app/routes';

/** Bottom navigation bar — extracted from `AppShell` so the shell only owns layout, not nav-item rendering. Reads `SCREEN_ROUTES` directly; no props needed. */
export function NavBar() {
  return (
    <nav className="flex h-[72px] flex-shrink-0 items-stretch border-t border-pc-panel-border bg-pc-bg-elevated">
      {SCREEN_ROUTES.filter((route) => route.inNav).map(({ path, label, icon: Icon }) => (
        <NavLink
          key={path}
          to={path}
          className={({ isActive }) =>
            [
              'flex flex-1 flex-col items-center justify-center gap-1 text-[length:var(--pc-text-2xs)] font-medium tracking-wide transition-colors duration-[var(--pc-duration-base)]',
              isActive ? 'text-pc-text-primary' : 'text-pc-text-muted hover:text-pc-text-secondary',
            ].join(' ')
          }
        >
          {({ isActive }) => (
            <>
              <Icon size={22} strokeWidth={1.75} color={isActive ? 'var(--pc-turquoise-bright)' : 'currentColor'} />
              <span>{label}</span>
              <span
                className="mt-0.5 h-0.5 w-6 rounded-full pc-peacock-sweep"
                style={{ visibility: isActive ? 'visible' : 'hidden' }}
              />
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
