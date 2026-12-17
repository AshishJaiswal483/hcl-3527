import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { logout, session, type Role } from './api';

const NAV: Record<Role, { to: string; label: string; end?: boolean }[]> = {
  ADMIN: [
    { to: '/admin', label: 'Dashboard', end: true },
    { to: '/admin/doctors', label: 'Doctors' },
    { to: '/admin/specialities', label: 'Specialities' },
    { to: '/admin/slots', label: 'Slots' },
  ],
  DOCTOR: [{ to: '/doctor', label: 'My appointments', end: true }],
  PATIENT: [
    { to: '/patient', label: 'Find a doctor', end: true },
    { to: '/patient/appointments', label: 'My appointments' },
  ],
};

export default function Layout({ role }: { role: Role }) {
  const nav = useNavigate();
  const s = session();
  return (
    <div className="app">
      <aside className="side">
        <div className="brand">HealthCare</div>
        <div className="role">{role.charAt(0) + role.slice(1).toLowerCase()}</div>
        {NAV[role].map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => 'nav' + (isActive ? ' on' : '')}>{n.label}</NavLink>
        ))}
        <div className="side-foot">
          <div className="k light">{s?.email}</div>
          <button className="btn o" onClick={() => { logout(); nav('/login'); }}>Log out</button>
        </div>
      </aside>
      <main className="main"><Outlet /></main>
    </div>
  );
}
