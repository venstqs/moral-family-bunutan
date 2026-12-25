import { Admin } from '@/components/Admin';
import { Gate } from '@/components/Gate';
import { rpc } from '@/lib/db';
import { isIn } from '@/lib/session';
import type { Board } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Organizer, Moral Family Bunutan' };

export default async function Page() {
  if (!(await isIn('admin'))) return <Gate kind="admin" />;
  return <Admin initial={await rpc<Board>('bunutan_board')} />;
}
