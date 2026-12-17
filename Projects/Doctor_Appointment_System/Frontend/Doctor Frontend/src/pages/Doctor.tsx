import { useState } from 'react';
import { api, fmtDate, fmtTime, useLoad, type DoctorAppt } from '../api';
import { Badge, Notice, Page, State, type Note } from '../ui';

const TABS = ['ALL', 'BOOKED', 'CONFIRMED', 'COMPLETED', 'CANCELLED'];

export function DoctorAppointments() {
  const a = useLoad(() => api<DoctorAppt[]>('/appointment/api/doctorAppointments'));
  const [tab, setTab] = useState('ALL');
  const [n, setN] = useState<Note | null>(null);
  const all = a.data ?? [];
  const count = (s: string) => all.filter((x) => x.status === s).length;
  const rows = tab === 'ALL' ? all : all.filter((x) => x.status === tab);

  async function setStatus(id: number, status: 'CONFIRMED' | 'COMPLETED' | 'CANCELLED') {
    if (status === 'CANCELLED' && !window.confirm('Cancel this appointment? The patient will be emailed and told the fee is refunded within 7 days.')) return;
    try { await api(`/appointment/api/updateStatus/${id}?status=${status}`, { method: 'PUT' }); setN({ ok: true, text: `Appointment ${status.toLowerCase()}` }); a.reload(); }
    catch (err) { setN({ ok: false, text: (err as Error).message }); }
  }
  return (
    <Page title="My appointments" sub="Confirm and complete your patients' appointments">
      <div className="grid4">
        {['BOOKED', 'CONFIRMED', 'COMPLETED'].map((s) => <div className="card" key={s}><div className="k">{s[0] + s.slice(1).toLowerCase()}</div><div className="v">{count(s)}</div></div>)}
      </div>
      <Notice n={n} />
      <div className="card">
        <div className="top"><h2>Appointments</h2>
          <div className="tabs">{TABS.map((t) => <button key={t} className={'chip' + (tab === t ? ' on' : '')} onClick={() => setTab(t)}>{t[0] + t.slice(1).toLowerCase()}</button>)}</div>
        </div>
        <State loading={a.loading} error={a.error} />
        {!a.loading && !rows.length && <div className="k">Nothing here yet.</div>}
        {rows.map((x) => (
          <div className="row" key={x.appointmentId}>
            <div className="g"><div className="nm">{x.patientName}</div><div className="k">{fmtDate(x.date)} · {fmtTime(x.startTime)} – {fmtTime(x.endTime)}</div></div>
            <Badge status={x.status} />
            <div className="act">
              {x.status === 'BOOKED' && <button className="btn" onClick={() => setStatus(x.appointmentId, 'CONFIRMED')}>Confirm</button>}
              {x.status === 'CONFIRMED' && <button className="btn" onClick={() => setStatus(x.appointmentId, 'COMPLETED')}>Mark completed</button>}
              {(x.status === 'BOOKED' || x.status === 'CONFIRMED') && <button className="btn d" onClick={() => setStatus(x.appointmentId, 'CANCELLED')}>Cancel</button>}
            </div>
          </div>
        ))}
      </div>
    </Page>
  );
}
