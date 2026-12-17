import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api, homeFor, session, setToken } from '../api';
import { Field, Notice, type Note } from '../ui';

export function Login() {
  const nav = useNavigate();
  const [f, setF] = useState({ email: '', password: '' });
  const [n, setN] = useState<Note | null>(null);
  const s = session();
  if (s) return <Navigate to={homeFor(s.role)} replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      const res = await api<string | { token: string }>('/users/api/login', { method: 'POST', body: f });
      setToken(typeof res === 'string' ? res : res.token);
      const me = session();
      if (!me) throw new Error('Login worked but the token has no role. Add the "role" claim in JwtService (see setup notes).');
      nav(homeFor(me.role));
    } catch (err) { setN({ ok: false, text: (err as Error).message }); }
  }
  return (
    <div className="center"><form className="card auth" onSubmit={submit}>
      <div className="brand dark">HealthCare</div><h1>Log in</h1>
      <Field label="Email"><input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
      <Field label="Password"><input type="password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
      <Notice n={n} />
      <button className="btn">Log in</button>
      <div className="k">New patient? <Link to="/register">Create an account</Link></div>
    </form></div>
  );
}

export function Register() {
  const nav = useNavigate();
  const [f, setF] = useState({ patientName: '', age: '', gender: 'FEMALE', phone: '', email: '', password: '' });
  const [n, setN] = useState<Note | null>(null);
  const set = (k: string) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      await api('/patient/api/patientRegistration', { method: 'POST', body: { ...f, age: Number(f.age) } });
      nav('/login');
    } catch (err) { setN({ ok: false, text: (err as Error).message }); }
  }
  return (
    <div className="center"><form className="card auth" onSubmit={submit}>
      <div className="brand dark">HealthCare</div><h1>Create patient account</h1>
      <Field label="Full name"><input required value={f.patientName} onChange={set('patientName')} /></Field>
      <div className="f">
        <Field label="Age"><input type="number" min={1} required value={f.age} onChange={set('age')} /></Field>
        <Field label="Gender"><select value={f.gender} onChange={set('gender')}><option value="FEMALE">Female</option><option value="MALE">Male</option></select></Field>
      </div>
      <Field label="Phone (10 digits)"><input required pattern="[0-9]{10}" maxLength={10} value={f.phone} onChange={set('phone')} /></Field>
      <Field label="Email"><input type="email" required value={f.email} onChange={set('email')} /></Field>
      <Field label="Password"><input type="password" required value={f.password} onChange={set('password')} /></Field>
      <Notice n={n} />
      <button className="btn">Register</button>
      <div className="k">Already registered? <Link to="/login">Log in</Link></div>
    </form></div>
  );
}