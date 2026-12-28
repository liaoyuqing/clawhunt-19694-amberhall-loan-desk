import { getDb } from '@/lib/db';
import { fail, ok } from '@/lib/http';
import { getLoan } from '@/lib/loans';
import { parsePositiveId } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    return ok({ loan: getLoan(getDb(), parsePositiveId(id)) });
  } catch (error) {
    return fail(error);
  }
}
