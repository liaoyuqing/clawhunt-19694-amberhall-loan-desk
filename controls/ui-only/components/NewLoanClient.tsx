'use client';

import { useEffect, useState } from 'react';
import { describeError } from '@/lib/format';

interface Specimen { id: number; code: string; name: string; category: string; onLoan: boolean; quarantined: boolean; }
interface Institution { id: number; code: string; name: string; }

export default function NewLoanClient({ specimens, institutions }: { specimens: Specimen[]; institutions: Institution[] }) {
  const [selected, setSelected] = useState<number[]>([]);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [form, setForm] = useState({
    institutionId: institutions[0] ? String(institutions[0].id) : '',
    requester: '',
    purpose: '',
    outboundAt: '2026-03-02',
    dueAt: '2026-05-29',
  });

  useEffect(() => {
    if (selected.length > 6) setSelected(selected.slice(0, 6));
  }, [selected]);

  function toggle(id: number) {
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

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
        specimenIds: selected,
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
      {message ? <p className={'notice ' + message.kind} role={message.kind === 'error' ? 'alert' : 'status'}>{message.text}</p> : null}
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
      <h2>标本（已选 {selected.length} / 最多 6 件）</h2>
      <table>
        <thead><tr><th>选择</th><th>编号</th><th>名称</th><th>类别</th><th>在借</th><th>隔离</th></tr></thead>
        <tbody>
          {specimens.map((specimen) => (
            <tr key={specimen.id}>
              <td><input type="checkbox" style={{ width: 'auto' }} checked={selected.includes(specimen.id)} onChange={() => toggle(specimen.id)} aria-label={'选择 ' + specimen.code} /></td>
              <td>{specimen.code}</td>
              <td>{specimen.name}</td>
              <td>{specimen.category}</td>
              <td>{specimen.onLoan ? '是' : '否'}</td>
              <td>{specimen.quarantined ? '是' : '否'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p style={{ marginTop: 14 }}><button type="submit">提交借展申请</button></p>
    </form>
  );
}
