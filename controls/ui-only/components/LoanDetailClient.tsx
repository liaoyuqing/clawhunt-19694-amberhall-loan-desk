'use client';

import { useState } from 'react';
import { describeError } from '@/lib/format';

interface Line { id: number; lineNo: number; specimenId: number; specimenCode: string; specimenName: string; category: string; status: string; returnCondition: string | null; }
interface EventItem { id: number; type: string; message: string; specimenCode: string | null; reason: string | null; condition: string | null; createdAt: string; }
interface Loan { id: number; code: string; institutionName: string; requester: string; purpose: string; outboundAt: string; dueAt: string; status: string; version: number; rejectReason: string | null; lines: Line[]; events: EventItem[]; }

export default function LoanDetailClient({ loan }: { loan: Loan }) {
  const [current, setCurrent] = useState<Loan>(loan);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  async function refresh() {
    const res = await fetch('/api/loans/' + current.id, { cache: 'no-store' });
    const data = await res.json();
    if (data.loan) setCurrent(data.loan);
  }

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
      await refresh();
      return;
    }
    if (data.loan) setCurrent(data.loan);
    setMessage({ kind: 'ok', text: '操作成功' });
  }

  return (
    <div>
      {/* 提示区常驻 DOM：role=alert 与 role=status 两个 live region 始终存在，
          便于辅助技术监听；内容为空时不显示可见文本。 */}
      <div className="live-region" role="alert" aria-live="assertive">
        {message && message.kind === 'error' ? <p className="notice error">{message.text}</p> : null}
      </div>
      <div className="live-region" role="status" aria-live="polite">
        {message && message.kind === 'ok' ? <p className="notice ok">{message.text}</p> : null}
      </div>
      <div className="card">
        <h2>标本行</h2>
        <table>
          <thead><tr><th>行</th><th>编号</th><th>名称</th><th>类别</th><th>行状态</th><th>验状</th><th>操作</th></tr></thead>
          <tbody>
            {current.lines.map((line) => (
              <tr key={line.id}>
                <td>{line.lineNo}</td>
                <td>{line.specimenCode}</td>
                <td>{line.specimenName}</td>
                <td>{line.category}</td>
                <td><span className="badge">{line.status}</span></td>
                <td>{line.returnCondition ?? '—'}</td>
                <td>
                  {line.status === 'approved' ? (
                    <button className="secondary" onClick={() => act('/ship', { specimenId: line.specimenId, expectedVersion: current.version })}>交运</button>
                  ) : null}
                  {line.status === 'shipped' ? (
                    <span>
                      <button className="secondary" onClick={() => act('/return', { specimenId: line.specimenId, condition: 'A', expectedVersion: current.version })}>归还 A</button>{' '}
                      <button className="secondary" onClick={() => act('/return', { specimenId: line.specimenId, condition: 'B', expectedVersion: current.version })}>归还 B</button>{' '}
                      <button className="secondary" onClick={() => act('/return', { specimenId: line.specimenId, condition: 'C', expectedVersion: current.version })}>归还 C</button>
                    </span>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted">整单状态由各行状态派生：{current.status}（版本 {current.version}）</p>
        <p className="muted">归还须登记验状：A 完好 / B 可修复 / C 需隔离；验状 C 的标本会自动进入隔离，须填原因解除。</p>
      </div>
      <div className="card">
        <h2>时间线</h2>
        <ul className="timeline">
          {current.events.map((event) => (
            <li key={event.id}>
              <strong>{event.type}</strong> {event.message}
              {event.reason ? <span className="muted">（原因：{event.reason}）</span> : null}
              {event.condition ? <span className="muted">（验状：{event.condition}）</span> : null}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}