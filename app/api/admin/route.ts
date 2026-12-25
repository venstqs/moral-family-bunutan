import { dashboard } from '@/lib/dashboard';
import { isIn } from '@/lib/session';

export async function GET(request: Request) {
  if (!(await isIn('admin'))) return Response.json({ error: 'no_admin' }, { status: 401 });
  const names = new URL(request.url).searchParams.get('names') === '1';
  return Response.json(await dashboard(names), { headers: { 'cache-control': 'no-store' } });
}
