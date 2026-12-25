import { Bunutan } from '@/components/Bunutan';
import { Gate } from '@/components/Gate';
import { rpc } from '@/lib/db';
import { currentMember, isIn } from '@/lib/session';
import type { Board, Me } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function Page() {
  if (!(await isIn('family'))) return <Gate kind="family" />;
  const [board, id] = await Promise.all([rpc<Board>('bunutan_board'), currentMember()]);
  const me = id ? await rpc<Me>('bunutan_me', { p_member: id }) : null;
  return <Bunutan initialBoard={board} initialMe={me} />;
}
