import { getDb } from '@/lib/db';
import { fail, ok } from '@/lib/http';
import { listSpecimens } from '@/lib/loans';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const q = (url.searchParams.get('q') ?? '').trim();
    const category = (url.searchParams.get('category') ?? '').trim();
    return ok({ specimens: listSpecimens(getDb(), q, category) });
  } catch (error) {
    return fail(error);
  }
}
