import { getDb } from '@/lib/db';
import { fail, ok } from '@/lib/http';
import { listInstitutions } from '@/lib/loans';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return ok({ institutions: listInstitutions(getDb()) });
  } catch (error) {
    return fail(error);
  }
}
