import { getDb } from '@/lib/db';
import { fail, ok, readJson } from '@/lib/http';
import { approveLoan } from '@/lib/loans';
import { parsePositiveId } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await readJson(request);
    return ok({ loan: approveLoan(getDb(), parsePositiveId(id), body) });
  } catch (error) {
    return fail(error);
  }
}
