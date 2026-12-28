import { getDb } from '@/lib/db';
import { listSpecimens } from '@/lib/loans';
import SpecimensClient from '@/components/SpecimensClient';

export const dynamic = 'force-dynamic';

export default function SpecimensPage() {
  const specimens = listSpecimens(getDb());
  return (
    <section>
      <h1>馆藏检索</h1>
      <p className="muted">共 {specimens.length} 件合成标本。</p>
      <SpecimensClient initialSpecimens={specimens} />
    </section>
  );
}
