import { getDb } from '@/lib/db';
import { listLoans } from '@/lib/loans';
import LoansClient from '@/components/LoansClient';

export const dynamic = 'force-dynamic';

export default function LoansPage() {
  const loans = listLoans(getDb());
  return (
    <section>
      <h1>借展单</h1>
      <p className="muted"><a href="/loans/new">新建多标本借展单</a></p>
      <LoansClient initialLoans={loans} />
    </section>
  );
}
