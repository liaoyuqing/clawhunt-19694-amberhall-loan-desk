import Link from 'next/link';
import { getDb } from '@/lib/db';
import { listLoans, listSpecimens } from '@/lib/loans';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const db = getDb();
  const loans = listLoans(db);
  const specimens = listSpecimens(db);
  return (
    <section>
      <h1>AMBERHALL 馆藏外借联审台</h1>
      <p className="muted">虚构自然史馆的馆藏外借联审工作台（合成演练数据）。</p>
      <div className="card">
        <p>馆藏标本 {specimens.length} 件，借展单 {loans.length} 张。</p>
        <p><Link href="/loans/new">新建借展单</Link> · <Link href="/loans">借展单列表</Link> · <Link href="/specimens">馆藏检索</Link></p>
      </div>
    </section>
  );
}
