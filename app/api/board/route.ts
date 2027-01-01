import { rpc } from '@/lib/db';
import { seasonOver } from '@/lib/season';
import { isIn } from '@/lib/session';
import type { Board } from '@/lib/types';

export async function GET() {
  if (!(await isIn('family'))) return Response.json({ error: 'no_family' }, { status: 401 });
  const board = await rpc<Board>('bunutan_board');
  // A page still open from the party reloads itself on a 401, and then shows the countdown.
  if (seasonOver(board.event.event_date, Date.now())) return Response.json({ error: 'season_over' }, { status: 401 });
  return Response.json(board, { headers: { 'cache-control': 'no-store' } });
}
