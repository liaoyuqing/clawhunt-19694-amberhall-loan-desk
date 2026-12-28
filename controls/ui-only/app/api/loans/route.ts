import { getDb } from '@/lib/db';
import { fail, ok, readJson } from '@/lib/http';
import { createLoan, listLoans } from '@/lib/loans';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return ok({ loans: listLoans(getDb()) });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    return ok({ loan: createLoan(getDb(), body) }, 201);
  } catch (error) {
    return fail(error);
  }
}
