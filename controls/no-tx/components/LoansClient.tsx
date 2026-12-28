'use client';

import { useEffect, useState } from 'react';
import { describeError } from '@/lib/format';

interface Line {
  id: number; lineNo: number; specimenId: number; specimenCode: string; specimenName: string; category: string; status: string; returnCondition: string | null; shippedAt: string | null; returnedAt: string | null;
}
interface Loan {
  id: number; code: string; institutionName: string; requester: string; purpose: string; outboundAt: string; dueAt: string; status: string; version: number; rejectReason: string | null; lines: Line[];
}

export default function LoansClient({ initialLoans }: { initialLoans: Loan[] }) {
  const [loans, setLoans] = useState<Loan[]>(initialLoans);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  async function refresh() {
    const res = await fetch('/api/loans', { cache: 'no-store' });
    const data = await res.json();
    setLoans(data.loans ?? []);
  }

  async function act(loanId: number, path: string, body: unknown) {
    setMessage(null);
    const res = await fetch('/api/loans/' + loanId + path, {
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
    setMessage({ kind: 'ok', text: '操作成功' });
    await refresh();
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
        <table>
          <caption className="muted">共 {loans.length} 张借展单</caption>
          <thead><tr><th>编号</th><th>机构</th><th>标本</th><th>区间</th><th>整单状态</th><th>操作</th></tr></thead>
          <tbody>
            {loans.map((loan) => (
              <tr key={loan.id}>
                <td><a href={'/loans/' + loan.id}>{loan.code}</a></td>
                <td>{loan.institutionName}</td>
                <td>{loan.lines.map((line) => line.specimenCode).join('、')}</td>
                <td>{loan.outboundAt} → {loan.dueAt}</td>
                <td><span className="badge">{loan.status}</span></td>
                <td>
                  {loan.status === 'submitted' ? (
                    <button className="secondary" onClick={() => act(loan.id, '/approve', { expectedVersion: loan.version })}>批准</button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}