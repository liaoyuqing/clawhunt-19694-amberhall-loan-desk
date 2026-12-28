import { getDb } from '@/lib/db';
import { getLoan } from '@/lib/loans';
import LoanDetailClient from '@/components/LoanDetailClient';

export const dynamic = 'force-dynamic';

export default async function LoanDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const loan = getLoan(getDb(), Number(id));
  return (
    <section>
      <h1>借展单 {loan.code}</h1>
      <p className="muted">{loan.institutionName} · 申请人 {loan.requester} · {loan.outboundAt} → {loan.dueAt}</p>
      <LoanDetailClient loan={loan} />
    </section>
  );
}
