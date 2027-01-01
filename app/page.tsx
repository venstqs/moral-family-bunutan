import { Bunutan } from '@/components/Bunutan';
import { Closed } from '@/components/Closed';
import { Gate } from '@/components/Gate';
import { rpc } from '@/lib/db';
import { nextParty, seasonOver } from '@/lib/season';
import { currentMember, isIn } from '@/lib/session';
import type { Board, Me } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const [board, id] = await Promise.all([rpc<Board>('bunutan_board'), currentMember()]);
  const now = Date.now();
  const date = board.event.event_date;
  // Between parties everyone sees the countdown, so pass it nothing private.
  if (date && seasonOver(date, now)) return <Closed date={nextParty(date, now)} serverNow={now} pulled={board.tickets.length} />;
  if (!(await isIn('family'))) return <Gate kind="family" />;
  const me = id ? await rpc<Me>('bunutan_me', { p_member: id }) : null;
  return <Bunutan initialBoard={board} initialMe={me} />;
}
