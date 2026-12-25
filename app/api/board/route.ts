import { rpc } from '@/lib/db';
import { isIn } from '@/lib/session';
import type { Board } from '@/lib/types';

export async function GET() {
  if (!(await isIn('family'))) return Response.json({ error: 'no_family' }, { status: 401 });
  return Response.json(await rpc<Board>('bunutan_board'), { headers: { 'cache-control': 'no-store' } });
}
