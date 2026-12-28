'use client';

import { useState } from 'react';

interface Specimen { id: number; code: string; name: string; category: string; locality: string; collectedYear: number; description: string; onLoan: boolean; }

export default function SpecimensClient({ initialSpecimens }: { initialSpecimens: Specimen[] }) {
  const [q, setQ] = useState('');
  const [specimens, setSpecimens] = useState<Specimen[]>(initialSpecimens);

  async function search(event: React.FormEvent) {
    event.preventDefault();
    const res = await fetch('/api/specimens?q=' + encodeURIComponent(q), { cache: 'no-store' });
    const data = await res.json();
    setSpecimens(data.specimens ?? []);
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
      <div className="card">
        <table>
          <thead><tr><th>编号</th><th>名称</th><th>类别</th><th>产地</th><th>年份</th><th>在借</th></tr></thead>
          <tbody>
            {specimens.map((specimen) => (
              <tr key={specimen.id}>
                <td>{specimen.code}</td>
                <td>{specimen.name}</td>
                <td>{specimen.category}</td>
                <td>{specimen.locality}</td>
                <td>{specimen.collectedYear}</td>
                <td>{specimen.onLoan ? '是' : '否'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
