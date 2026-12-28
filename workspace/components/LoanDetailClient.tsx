'use client';

import { useState } from 'react';
import { describeError } from '@/lib/format';

interface EventItem { id: number; type: string; message: string; specimenCode: string | null; reason: string | null; condition: string | null; createdAt: string; }
interface Loan { id: number; code: string; institutionName: string; requester: string; purpose: string; specimenCode: string; specimenName: string; category: string; outboundAt: string; dueAt: string; status: string; version: number; rejectReason: string | null; events: EventItem[]; }

export default function LoanDetailClient({ loan }: { loan: Loan }) {
  const [current, setCurrent] = useState<Loan>(loan);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  async function act(path: string, body: unknown) {
    setMessage(null);
    const res = await fetch('/api/loans/' + current.id + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) {
      setMessage({ kind: 'error', text: describeError(data) });
      return;
    }
    if (data.loan) setCurrent(data.loan);
    setMessage({ kind: 'ok', text: '操作成功' });
  }

  return (
    <div>
      <div className="live-region" role="alert" aria-live="assertive">
        {message && message.kind === 'error' ? <p className="notice error">{message.text}</p> : null}
      </div>
      <div className="live-region" role="status" aria-live="polite">
        {message && message.kind === 'ok' ? <p className="notice ok">{message.text}</p> : null}
      </div>
      <div className="card">
        <h2>标本</h2>
        <table>
          <thead><tr><th>编号</th><th>名称</th><th>类别</th><th>状态</th><th>操作</th></tr></thead>
          <tbody>
            <tr>
              <td>{current.specimenCode}</td>
              <td>{current.specimenName}</td>
              <td>{current.category}</td>
              <td><span className="badge">{current.status}</span></td>
              <td>
                {current.status === 'approved' ? (
                  <button className="secondary" onClick={() => act('/ship', { expectedVersion: current.version })}>交运</button>
                ) : null}
                {current.status === 'shipped' ? (
                  <button className="secondary" onClick={() => act('/return', { expectedVersion: current.version })}>归还</button>
                ) : null}
              </td>
            </tr>
          </tbody>
        </table>
        <p className="muted">整单状态：{current.status}（版本 {current.version}）</p>
      </div>
      <div className="card">
        <h2>时间线</h2>
        <ul className="timeline">
          {current.events.map((event) => (
            <li key={event.id}>
              <strong>{event.type}</strong> {event.message}
              {event.reason ? <span className="muted">（原因：{event.reason}）</span> : null}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
