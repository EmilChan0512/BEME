import { NavLink } from 'react-router-dom';
import { navItems } from '../../config/navigation';
import './AppHeader.css';

export function AppHeader() {
  return (
    <header className="header">
      <nav className="nav" aria-label="Daily entries">
        <a className="nav-link" href={`${import.meta.env.BASE_URL}tideline/`}>
          潮汐站通讯
        </a>
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
