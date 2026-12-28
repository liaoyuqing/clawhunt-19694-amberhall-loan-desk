'use client';

import { useState } from 'react';
import { describeError } from '@/lib/format';

interface Specimen { id: number; code: string; name: string; category: string; onLoan: boolean; }
interface Institution { id: number; code: string; name: string; }

export default function NewLoanClient({ specimens, institutions }: { specimens: Specimen[]; institutions: Institution[] }) {
  const [specimenId, setSpecimenId] = useState(String(specimens[0] ? specimens[0].id : ''));
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [form, setForm] = useState({
    institutionId: institutions[0] ? String(institutions[0].id) : '',
    requester: '',
    purpose: '',
    outboundAt: '2026-03-02',
    dueAt: '2026-05-29',
  });

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setMessage(null);
    const res = await fetch('/api/loans', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        institutionId: Number(form.institutionId),
        requester: form.requester,
        purpose: form.purpose,
        outboundAt: form.outboundAt,
        dueAt: form.dueAt,
        specimenId: Number(specimenId),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMessage({ kind: 'error', text: describeError(data) });
      return;
    }
    window.location.href = '/loans/' + data.loan.id;
  }

  return (
    <form className="card" onSubmit={submit}>
      <div className="live-region" role="alert" aria-live="assertive">
        {message && message.kind === 'error' ? <p className="notice error">{message.text}</p> : null}
      </div>
      <div className="live-region" role="status" aria-live="polite">
        {message && message.kind === 'ok' ? <p className="notice ok">{message.text}</p> : null}
      </div>
      <div className="row">
        <div>
          <label htmlFor="institution">出借机构</label>
          <select id="institution" value={form.institutionId} onChange={(event) => setForm({ ...form, institutionId: event.target.value })}>
            {institutions.map((institution) => (
              <option key={institution.id} value={institution.id}>{institution.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="requester">申请人</label>
          <input id="requester" value={form.requester} onChange={(event) => setForm({ ...form, requester: event.target.value })} required />
        </div>
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        <div>
          <label htmlFor="outboundAt">借出日期</label>
          <input id="outboundAt" type="date" value={form.outboundAt} onChange={(event) => setForm({ ...form, outboundAt: event.target.value })} required />
        </div>
        <div>
          <label htmlFor="dueAt">应还日期</label>
          <input id="dueAt" type="date" value={form.dueAt} onChange={(event) => setForm({ ...form, dueAt: event.target.value })} required />
        </div>
      </div>
      <div style={{ marginTop: 12 }}>
        <label htmlFor="purpose">借展用途</label>
        <textarea id="purpose" rows={3} value={form.purpose} onChange={(event) => setForm({ ...form, purpose: event.target.value })} required />
      </div>
      <div style={{ marginTop: 12 }}>
        <label htmlFor="specimen">标本</label>
        <select id="specimen" value={specimenId} onChange={(event) => setSpecimenId(event.target.value)}>
          {specimens.map((specimen) => (
            <option key={specimen.id} value={specimen.id}>{specimen.code} · {specimen.name}</option>
          ))}
        </select>
      </div>
      <p style={{ marginTop: 14 }}><button type="submit">提交借展申请</button></p>
    </form>
  );
}
