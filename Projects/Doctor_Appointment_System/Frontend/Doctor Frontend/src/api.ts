import { useCallback, useEffect, useState } from 'react';

export const BASE: string = import.meta.env.VITE_API_URL ?? 'http://localhost:8089';

export type Role = 'ADMIN' | 'DOCTOR' | 'PATIENT';
export interface Speciality { id: number; specialityName: string }
export interface Doctor {
  id: number; doctorName: string; appointmentMode: 'ONLINE' | 'OFFLINE';
  consultationFee: number; speciality?: Speciality;
}
export interface Slot { id: number; date: string; startTime: string; endTime: string }
export interface PatientAppt { appointmentId: number; doctorName: string; date: string; startTime: string; endTime: string; status: string }
export interface DoctorAppt { appointmentId: number; patientName: string; date: string; startTime: string; endTime: string; status: string }
export interface Report {
  totalAppointments: number; completedAppointments: number; cancelledAppointments: number;
  onlineRevenue: number; offlineRevenue: number; totalRevenue: number;
}

/* ---------- auth ---------- */
export const getToken = () => localStorage.getItem('token');
export const setToken = (t: string) => localStorage.setItem('token', t);
export const logout = () => localStorage.removeItem('token');

export function session(): { email: string; role: Role } | null {
  const t = getToken();
  if (!t) return null;
  try {
    const p = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (p.exp * 1000 < Date.now() || !p.role) return null;
    return { email: p.sub as string, role: String(p.role).replace('ROLE_', '') as Role };
  } catch {
    return null;
  }
}
export const homeFor = (r: Role) => ({ ADMIN: '/admin', DOCTOR: '/doctor', PATIENT: '/patient' })[r];

/* ---------- fetch wrapper ---------- */
export async function api<T>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const isAuthCall = path === '/users/api/login' || path === '/patient/api/patientRegistration';
  // An expired token must never be sent; clear it and go back to login.
  if (!isAuthCall && getToken() && !session()) {
    logout();
    window.location.assign('/login');
  }
  const token = isAuthCall ? null : getToken();
  const res = await fetch(BASE + path, {
    method: opts.method ?? 'GET',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  const text = await res.text();
  if (res.status === 401 && !isAuthCall) {
    logout();
    window.location.assign('/login');
  }
  if (!res.ok) {
    let msg = text;
    try { const j = JSON.parse(text); msg = j.message ?? j.error ?? text; } catch { /* plain text */ }
    throw new Error(msg || `Request failed (${res.status})`);
  }
  try { return JSON.parse(text) as T; } catch { return text as unknown as T; }
}

/* ---------- hooks ---------- */
/* eslint-disable react-hooks/use-memo, react-hooks/exhaustive-deps */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const load = useCallback(() => {
    fn().then((d) => { setData(d); setError(''); })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, deps);
  useEffect(() => { load(); }, [load]);
  return { data, error, loading, reload: load };
}
/* eslint-enable react-hooks/use-memo, react-hooks/exhaustive-deps */


/** All doctors = doctors of every speciality. */
export function useDoctors() {
  return useLoad(async () => {
    const specs = await api<Speciality[]>('/speciality/api/getAll');

    const lists = await Promise.all(
      specs.map(async (sp) => {
        try {
          const doctors = await api<Doctor[]>(
            `/api/doctors/speciality/${sp.id}`
          );

          return doctors.map((d) => ({
            ...d,
            speciality: d.speciality ?? sp,
          }));
        } catch (e) {
          if (
            e instanceof Error &&
            e.message.toLowerCase().includes('no doctors found')
          ) {
            return [];
          }
          throw e;
        }
      })
    );

    return lists.flat();
  });
}


/* ---------- formatting ---------- */
export const today = () => new Date().toLocaleDateString('en-CA');
export const fmtTime = (t: string) => t.slice(0, 5);
export const fmtDate = (d: string) =>
  new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
export const money = (n: number) => '₹' + Number(n ?? 0).toLocaleString('en-IN');
