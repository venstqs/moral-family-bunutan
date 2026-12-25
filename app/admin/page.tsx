import { Admin } from '@/components/Admin';
import { Gate } from '@/components/Gate';
import { dashboard } from '@/lib/dashboard';
import { isIn } from '@/lib/session';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Organizer, Moral Family Bunutan' };

export default async function Page() {
  if (!(await isIn('admin'))) return <Gate kind="admin" />;
  return <Admin initial={await dashboard(false)} />;
}
