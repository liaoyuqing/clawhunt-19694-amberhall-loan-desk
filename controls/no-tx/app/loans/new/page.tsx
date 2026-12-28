import { getDb } from '@/lib/db';
import { listInstitutions, listSpecimens } from '@/lib/loans';
import NewLoanClient from '@/components/NewLoanClient';

export const dynamic = 'force-dynamic';

export default function NewLoanPage() {
  const db = getDb();
  return (
    <section>
      <h1>新建借展单</h1>
      <p className="muted">一次可提交 1 至 6 件标本；整单状态由各行状态派生。</p>
      <NewLoanClient specimens={listSpecimens(db)} institutions={listInstitutions(db)} />
    </section>
  );
}
