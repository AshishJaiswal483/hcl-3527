import { useState, type ChangeEvent, type FormEvent } from 'react';
import { api, money, today, useDoctors, useLoad, type Doctor, type Report, type Slot, type Speciality } from '../api';
import { Field, Notice, Page, State, type Note } from '../ui';

/* ---------------- Dashboard (report) ---------------- */
function Stat({ k, v, sub }: { k: string; v: string | number; sub?: string }) {
  return <div className="card"><div><div className="k">{k}</div><div className="v">{v}</div></div>{sub && <div className="k">{sub}</div>}</div>;
}

export function AdminDashboard() {
  const [from, setFrom] = useState(() => { const d = new Date(); d.setDate(d.getDate() - 30); return d.toLocaleDateString('en-CA'); });
  const [to, setTo] = useState(today());
  const r = useLoad(() => api<Report>(`/appointment/api/report?startDate=${from}&endDate=${to}`), [from, to]);
  return (
    <Page title="Admin dashboard" sub="Appointment report for the selected dates">
      <div className="card"><div className="f">
        <Field label="From"><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label="To"><input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
      </div></div>
      <State loading={r.loading} error={r.error} />
      {r.data && (
        <div className="grid4">
          <Stat k="Total appointments" v={r.data.totalAppointments} />
          <Stat k="Completed" v={r.data.completedAppointments} />
          <Stat k="Cancelled" v={r.data.cancelledAppointments} />
          <Stat k="Total revenue" v={money(r.data.totalRevenue)} sub={`Online ${money(r.data.onlineRevenue)} · Offline ${money(r.data.offlineRevenue)}`} />
        </div>
      )}
    </Page>
  );
}

/* ---------------- Doctors ---------------- */
function DoctorForm({ specs, doctor, onDone, onCancel }: {
  specs: Speciality[]; doctor: Doctor | null; onDone: (n: Note) => void; onCancel: () => void;
}) {
  const [f, setF] = useState({
    doctorName: doctor?.doctorName ?? '', email: '', password: '',
    specialityId: String(doctor?.speciality?.id ?? specs[0]?.id ?? ''),
    appointmentMode: doctor?.appointmentMode ?? 'ONLINE',
    consultationFee: String(doctor?.consultationFee ?? ''),
  });
  const set = (k: string) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      const fee = Number(f.consultationFee), sid = Number(f.specialityId);
      if (doctor) {
        await api(`/api/doctors/update/${doctor.id}`, { method: 'PUT',
          body: { doctorName: f.doctorName, appointmentMode: f.appointmentMode, consultationFee: fee, speciality: { id: sid } } });
        onDone({ ok: true, text: 'Doctor updated' });
      } else {
        await api('/api/doctors/add', { method: 'POST', body: { ...f, specialityId: sid, consultationFee: fee } });
        onDone({ ok: true, text: 'Doctor account created' });
      }
    } catch (err) { onDone({ ok: false, text: (err as Error).message }); }
  }
  return (
    <form className="card hl" onSubmit={submit}>
      <h2>{doctor ? `Edit ${doctor.doctorName}` : 'Add doctor'}</h2>
      <Field label="Name"><input required value={f.doctorName} onChange={set('doctorName')} /></Field>
      {!doctor && <>
        <Field label="Email"><input type="email" required value={f.email} onChange={set('email')} /></Field>
        <Field label="Password"><input type="password" required value={f.password} onChange={set('password')} /></Field>
      </>}
      <Field label="Speciality">
        <select value={f.specialityId} onChange={set('specialityId')}>
          {specs.map((s) => <option key={s.id} value={s.id}>{s.specialityName}</option>)}
        </select>
      </Field>
      <div className="f">
        <Field label="Mode"><select value={f.appointmentMode} onChange={set('appointmentMode')}><option>ONLINE</option><option>OFFLINE</option></select></Field>
        <Field label="Consultation fee (₹)"><input type="number" min={0} required value={f.consultationFee} onChange={set('consultationFee')} /></Field>
      </div>
      <div className="f"><button className="btn">{doctor ? 'Save changes' : 'Create doctor'}</button><button type="button" className="btn o" onClick={onCancel}>Cancel</button></div>
    </form>
  );
}

export function AdminDoctors() {
  const docs = useDoctors();
  const specs = useLoad(() => api<Speciality[]>('/speciality/api/getAll'));
  const [q, setQ] = useState(''); const [sp, setSp] = useState(''); const [mode, setMode] = useState('');
  const [editing, setEditing] = useState<Doctor | 'new' | null>(null);
  const [n, setN] = useState<Note | null>(null);

  const list = (docs.data ?? []).filter((d) =>
    d.doctorName.toLowerCase().includes(q.toLowerCase()) &&
    (!sp || String(d.speciality?.id) === sp) && (!mode || d.appointmentMode === mode));

  return (
    <Page title="Doctors" sub="View, filter and edit every doctor">
      <Notice n={n} />
      <div className="card"><div className="top"><div className="f grow">
        <Field label="Search by name"><input value={q} onChange={(e) => setQ(e.target.value)} /></Field>
        <Field label="Speciality"><select value={sp} onChange={(e) => setSp(e.target.value)}><option value="">All specialities</option>
          {specs.data?.map((s) => <option key={s.id} value={s.id}>{s.specialityName}</option>)}</select></Field>
        <Field label="Mode"><select value={mode} onChange={(e) => setMode(e.target.value)}><option value="">All modes</option><option>ONLINE</option><option>OFFLINE</option></select></Field>
      </div><button className="btn" onClick={() => setEditing('new')}>+ Add doctor</button></div></div>
      <div className="cols wide">
        <div className="card"><h2>All doctors</h2>
          <State loading={docs.loading} error={docs.error} />
          {!docs.loading && !list.length && <div className="k">No doctors found.</div>}
          {list.map((d) => (
            <div className="row" key={d.id}>
              <div className="av soft">{d.doctorName.replace('Dr. ', '').charAt(0)}</div>
              <div className="g"><div className="nm">{d.doctorName}</div><div className="k">{d.speciality?.specialityName}</div></div>
              <span className="badge b5">{d.appointmentMode}</span><span className="nm">{money(d.consultationFee)}</span>
              <button className="btn o" onClick={() => { setN(null); setEditing(d); }}>Edit</button>
            </div>
          ))}
        </div>
        {editing && specs.data && (
          <DoctorForm key={editing === 'new' ? 'new' : editing.id} specs={specs.data} doctor={editing === 'new' ? null : editing}
            onCancel={() => setEditing(null)}
            onDone={(note) => { setN(note); if (note.ok) { setEditing(null); docs.reload(); } }} />
        )}
      </div>
    </Page>
  );
}

/* ---------------- Specialities ---------------- */
export function AdminSpecialities() {
  const specs = useLoad(() => api<Speciality[]>('/speciality/api/getAll'));
  const [name, setName] = useState('');
  const [edit, setEdit] = useState<Speciality | null>(null);
  const [n, setN] = useState<Note | null>(null);

  async function run(fn: () => Promise<unknown>, okText: string) {
    try { await fn(); setN({ ok: true, text: okText }); setName(''); setEdit(null); specs.reload(); }
    catch (err) { setN({ ok: false, text: (err as Error).message }); }
  }
  return (
    <Page title="Specialities" sub="Departments patients can search by">
      <Notice n={n} />
      <div className="cols wide">
        <div className="card"><h2>All specialities</h2>
          <State loading={specs.loading} error={specs.error} />
          {specs.data?.map((s) => (
            <div className="row" key={s.id}>
              {edit?.id === s.id ? (
                <>
                  <input className="grow" value={edit.specialityName} onChange={(e) => setEdit({ ...edit, specialityName: e.target.value })} />
                  <button className="btn" onClick={() => run(() => api(`/speciality/api/updateById/${s.id}`, { method: 'PUT', body: { specialityName: edit.specialityName } }), 'Speciality updated')}>Save</button>
                  <button className="btn o" onClick={() => setEdit(null)}>Cancel</button>
                </>
              ) : (
                <><div className="g nm">{s.specialityName}</div><button className="btn o" onClick={() => setEdit(s)}>Rename</button></>
              )}
            </div>
          ))}
        </div>
        <form className="card hl" onSubmit={(e) => { e.preventDefault(); run(() => api('/speciality/api/add', { method: 'POST', body: { specialityName: name } }), 'Speciality added'); }}>
          <h2>Add speciality</h2>
          <Field label="Name"><input required value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <button className="btn">Add</button>
        </form>
      </div>
    </Page>
  );
}

/* ---------------- Slots ---------------- */
export function AdminSlots() {
  const docs = useDoctors();
  const [f, setF] = useState({ doctorId: '', date: today(), startTime: '09:00', endTime: '12:00' });
  const [n, setN] = useState<Note | null>(null);
  const doctorId = f.doctorId || String(docs.data?.[0]?.id ?? '');

  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      const created = await api<Slot[]>('/Slot/api/addSlot', { method: 'POST', body: { ...f, doctorId: Number(doctorId) } });
      setN({ ok: true, text: `Created ${created.length} slots of 30 minutes.` });
    } catch (err) { setN({ ok: false, text: (err as Error).message }); }
  }
  return (
    <Page title="Slots" sub="Open appointment slots for a doctor (split into 30-minute slots)">
      <State loading={docs.loading} error={docs.error} />
      <form className="card hl narrow" onSubmit={submit}>
        <Field label="Doctor"><select value={doctorId} onChange={(e) => setF({ ...f, doctorId: e.target.value })}>
          {docs.data?.map((d) => <option key={d.id} value={d.id}>{d.doctorName} — {d.speciality?.specialityName}</option>)}</select></Field>
        <Field label="Date"><input type="date" min={today()} required value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        <div className="f">
          <Field label="Start time"><input type="time" step={1800} required value={f.startTime} onChange={(e) => setF({ ...f, startTime: e.target.value })} /></Field>
          <Field label="End time"><input type="time" step={1800} required value={f.endTime} onChange={(e) => setF({ ...f, endTime: e.target.value })} /></Field>
        </div>
        <Notice n={n} />
        <button className="btn">Add slots</button>
      </form>
    </Page>
  );
}
