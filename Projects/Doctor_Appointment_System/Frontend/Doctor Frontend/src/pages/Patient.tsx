import { useState } from 'react';
import { api, fmtDate, fmtTime, money, today, useLoad, type Doctor, type PatientAppt, type Slot, type Speciality } from '../api';
import { Badge, Field, Notice, Page, State, type Note } from '../ui';

export function FindDoctor() {
  const specs = useLoad(() => api<Speciality[]>('/speciality/api/getAll'));
  const [spec, setSpec] = useState(''); const [mode, setMode] = useState('');
  const [doc, setDoc] = useState<Doctor | null>(null);
  const [date, setDate] = useState(today());
  const [slot, setSlot] = useState<number | null>(null);
  const [n, setN] = useState<Note | null>(null);
  const sid = spec || String(specs.data?.[0]?.id ?? '');

  const docs = useLoad(async () => sid
    ? api<Doctor[]>(mode ? `/api/doctors/speciality/${sid}/mode/${mode}` : `/api/doctors/speciality/${sid}`)
    : [], [sid, mode]);
  const slots = useLoad(async () => doc
    ? api<Slot[]>(`/Slot/api/getDoctorsSlotByDateAndId/${doc.id}?date=${date}`)
    : [], [doc?.id, date]);

  async function book() {
    if (slot === null) return;
    try { setN({ ok: true, text: await api<string>(`/appointment/api/book/${slot}`, { method: 'POST' }) }); setSlot(null); slots.reload(); }
    catch (err) { setN({ ok: false, text: (err as Error).message }); }
  }
  return (
    <Page title="Book an appointment" sub="Pick a speciality, choose a slot, done">
      <div className="card"><h2>Find a doctor</h2><div className="f">
        <Field label="Speciality"><select value={sid} onChange={(e) => { setSpec(e.target.value); setDoc(null); }}>
          {specs.data?.map((s) => <option key={s.id} value={s.id}>{s.specialityName}</option>)}</select></Field>
        <div className="mode"><span className="k">Mode</span><div className="tabs">
          {[['', 'Any'], ['ONLINE', 'Online'], ['OFFLINE', 'Offline']].map(([v, l]) =>
            <button key={v} className={'chip' + (mode === v ? ' on' : '')} onClick={() => { setMode(v); setDoc(null); }}>{l}</button>)}
        </div></div>
      </div></div>
      <State loading={docs.loading} error={docs.error} />
      {!docs.loading && !docs.data?.length && <div className="k">No doctors for this selection.</div>}
      <div className="cols">
        {docs.data?.map((d) => (
          <div className={'card' + (doc?.id === d.id ? ' hl' : '')} key={d.id}>
            <div className="nm">{d.doctorName}</div><div className="k">{d.speciality?.specialityName}</div>
            <div className="top"><span className="badge b5">{d.appointmentMode}</span><span className="nm">{money(d.consultationFee)}</span></div>
            <button className={'btn' + (doc?.id === d.id ? '' : ' o')} onClick={() => { setDoc(d); setSlot(null); setN(null); }}>{doc?.id === d.id ? 'Viewing slots' : 'View slots'}</button>
          </div>
        ))}
      </div>
      {doc && (
        <div className="card"><h2>Book with {doc.doctorName}</h2>
          <div className="f"><Field label="Date"><input type="date" min={today()} value={date} onChange={(e) => { setDate(e.target.value); setSlot(null); }} /></Field></div>
          <State loading={slots.loading} error={slots.error} />
          {!slots.loading && !slots.data?.length && <div className="k">No free slots on this date.</div>}
          <div className="tabs">{slots.data?.map((s) =>
            <button key={s.id} className={'chip' + (slot === s.id ? ' on' : '')} onClick={() => setSlot(s.id)}>{fmtTime(s.startTime)}</button>)}</div>
          <Notice n={n} />
          <div><button className="btn" disabled={slot === null} onClick={book}>Book appointment</button></div>
        </div>
      )}
    </Page>
  );
}

export function MyAppointments() {
  const a = useLoad(() => api<PatientAppt[]>('/appointment/api/myAppointments'));
  const [n, setN] = useState<Note | null>(null);
  async function cancel(id: number) {
    try { await api(`/appointment/api/cancel/${id}`, { method: 'PUT' }); setN({ ok: true, text: 'Appointment cancelled' }); a.reload(); }
    catch (err) { setN({ ok: false, text: (err as Error).message }); }
  }
  return (
    <Page title="My appointments" sub="Your booked, completed and cancelled visits">
      <Notice n={n} />
      <div className="card"><State loading={a.loading} error={a.error} />
        {!a.loading && !a.data?.length && <div className="k">You have no appointments yet.</div>}
        {a.data?.map((x) => (
          <div className="row" key={x.appointmentId}>
            <div className="g"><div className="nm">{x.doctorName}</div><div className="k">{fmtDate(x.date)} · {fmtTime(x.startTime)} – {fmtTime(x.endTime)}</div></div>
            <Badge status={x.status} />
            <div className="act">{x.status === 'BOOKED' && <button className="btn d" onClick={() => cancel(x.appointmentId)}>Cancel</button>}</div>
          </div>
        ))}
      </div>
    </Page>
  );
}
