import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

type Args = Record<string, unknown>;
type Rpc = (fn: string, args: Args) => Promise<unknown>;

const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

let supabase: SupabaseClient | undefined;

const supabaseRpc: Rpc = async (fn, args) => {
  supabase ??= createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data;
};

// Without Supabase keys, `npm run dev` runs the same SQL in an embedded Postgres
// stored in .local-db, filled with made-up sample names.
// LOCAL_DB=memory:// gives a throwaway one for testing.
const shared = globalThis as unknown as { bunutanLocal?: Promise<Rpc> };

async function openLocal(): Promise<Rpc> {
  const { PGlite } = await import('@electric-sql/pglite');
  const { readdir, readFile } = await import('node:fs/promises');
  const { join } = await import('node:path');
  const db = new PGlite(process.env.LOCAL_DB ?? join(process.cwd(), '.local-db'));
  const rpc: Rpc = async (fn, args) => {
    const keys = Object.keys(args);
    const list = keys.map((k, i) => `${k} => $${i + 1}`).join(', ');
    const { rows } = await db.query<{ v: unknown }>(`select public.${fn}(${list}) as v`, keys.map((k) => args[k]));
    return rows[0]?.v;
  };
  const { rows } = await db.query<{ t: string | null }>("select to_regclass('public.bunutan_event')::text as t");
  if (!rows[0].t) {
    await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
    const dir = join(process.cwd(), 'supabase/migrations');
    for (const file of (await readdir(dir)).sort()) await db.exec(await readFile(join(dir, file), 'utf8'));
    const { sampleFamily, sampleEvent } = await import('./sample');
    await rpc('bunutan_add_people', { p: sampleFamily });
    await rpc('bunutan_save_event', { p: sampleEvent });
    await rpc('bunutan_set_open', { p_open: true });
  }
  return rpc;
}

export async function rpc<T>(fn: `bunutan_${string}`, args: Args = {}): Promise<T> {
  if (url && key) return (await supabaseRpc(fn, args)) as T;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Set SUPABASE_URL and SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY).');
  }
  shared.bunutanLocal ??= openLocal();
  return (await (await shared.bunutanLocal)(fn, args)) as T;
}
