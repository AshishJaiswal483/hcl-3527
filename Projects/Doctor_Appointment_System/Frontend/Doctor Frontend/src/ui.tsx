import type { ReactNode } from 'react';

export interface Note { ok: boolean; text: string }

export function Page({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <>
      <div className="top"><div><h1>{title}</h1>{sub && <div className="sub">{sub}</div>}</div></div>
      {children}
    </>
  );
}
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label>{label}{children}</label>;
}
export function Notice({ n }: { n: Note | null }) {
  return n ? <div className={'notice ' + (n.ok ? 'ok' : 'err')} role="status">{n.text}</div> : null;
}
export function State({ loading, error }: { loading: boolean; error: string }) {
  if (loading) return <div className="k">Loading…</div>;
  return error ? <div className="notice err">{error}</div> : null;
}
const CLS: Record<string, string> = { BOOKED: 'b1', CONFIRMED: 'b2', COMPLETED: 'b3', CANCELLED: 'b4' };
export function Badge({ status }: { status: string }) {
  return <span className={'badge ' + (CLS[status] ?? 'b5')}>{status}</span>;
}
