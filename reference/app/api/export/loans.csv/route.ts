import { getDb } from '@/lib/db';
import { fail } from '@/lib/http';
import { CSV_COLUMNS, exportLoanRows } from '@/lib/loans';
import { toCsv } from '@/lib/csv';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const csv = toCsv(CSV_COLUMNS, exportLoanRows(getDb()));
    return new Response(csv, {
      status: 200,
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': 'attachment; filename="loans.csv"',
      },
    });
  } catch (error) {
    return fail(error);
  }
}
