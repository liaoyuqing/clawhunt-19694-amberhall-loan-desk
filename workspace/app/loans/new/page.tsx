import { getDb } from '@/lib/db';
import { listInstitutions, listSpecimens } from '@/lib/loans';
import NewLoanClient from '@/components/NewLoanClient';

export const dynamic = 'force-dynamic';

export default function NewLoanPage() {
  const db = getDb();
  return (
    <section>
      <h1>新建借展单</h1>
      <p className="muted">一张借展单对应一件标本。</p>
      <NewLoanClient specimens={listSpecimens(db)} institutions={listInstitutions(db)} />
    </section>
  );
}
