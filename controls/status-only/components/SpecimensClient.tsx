'use client';

import { useState } from 'react';

interface Specimen { id: number; code: string; name: string; category: string; locality: string; collectedYear: number; description: string; onLoan: boolean; quarantined: boolean; quarantineReason: string | null; quarantineSince: string | null; }

export default function SpecimensClient({ initialSpecimens }: { initialSpecimens: Specimen[] }) {
  const [q, setQ] = useState('');
  const [specimens, setSpecimens] = useState<Specimen[]>(initialSpecimens);
  const [message, setMessage] = useState<string | null>(null);

  async function search(event: React.FormEvent) {
    event.preventDefault();
    const res = await fetch('/api/specimens?q=' + encodeURIComponent(q), { cache: 'no-store' });
    const data = await res.json();
    setSpecimens(data.specimens ?? []);
  }

  async function release(specimen: Specimen) {
    setMessage(null);
    const reason = window.prompt('填写解除隔离原因');
    if (!reason) return;
    const res = await fetch('/api/specimens/' + specimen.id + '/release-quarantine', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ reason }),
    });
    const data = await res.json();
    setMessage(res.ok ? '已解除隔离' : '解除失败');
    await search(new Event('submit') as unknown as React.FormEvent);
  }

  return (
    <div>
      <form className="card" onSubmit={search}>
        <label htmlFor="q">搜索馆藏（编号 / 名称 / 产地）</label>
        <div className="row">
          <input id="q" value={q} onChange={(event) => setQ(event.target.value)} placeholder="例如 amber 或 AM-101" />
          <button type="submit">检索</button>
        </div>
      </form>
      {message ? <p className="notice">{message}</p> : null}
      <div className="card">
        <table>
          <thead><tr><th>编号</th><th>名称</th><th>类别</th><th>产地</th><th>年份</th><th>在借</th><th>隔离</th><th>操作</th></tr></thead>
          <tbody>
            {specimens.map((specimen) => (
              <tr key={specimen.id}>
                <td>{specimen.code}</td>
                <td>{specimen.name}</td>
                <td>{specimen.category}</td>
                <td>{specimen.locality}</td>
                <td>{specimen.collectedYear}</td>
                <td>{specimen.onLoan ? '是' : '否'}</td>
                <td>{specimen.quarantined ? specimen.quarantineReason : '否'}</td>
                <td>
                  {specimen.quarantined ? (
                    <button className="secondary" onClick={() => release(specimen)}>解除隔离</button>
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
