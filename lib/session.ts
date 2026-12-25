import 'server-only';
import { createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { rpc } from './db';
import { AppError } from './errors';

const DAY = 60 * 60 * 24;
const names = { family: 'bunutan_family', admin: 'bunutan_admin', me: 'bunutan_me' } as const;

function setting(name: 'SESSION_SECRET' | 'FAMILY_CODE' | 'ADMIN_CODE', dev: string): string {
  const value = process.env[name]?.trim();
  if (value) return value;
  if (process.env.NODE_ENV === 'production') throw new Error(`Set ${name}.`);
  return dev;
}
const secret = () => setting('SESSION_SECRET', 'local-development-only');
const codes = {
  family: () => setting('FAMILY_CODE', 'moral'),
  admin: () => setting('ADMIN_CODE', 'organizer'),
};

const mac = (text: string) => createHmac('sha256', secret()).update(text).digest('base64url');
const same = (a: string, b: string) => timingSafeEqual(Buffer.from(mac(a)), Buffer.from(mac(b)));

async function setCookie(name: string, value: string, days: number) {
  const body = `${Date.now() + days * DAY * 1000}.${value}`;
  (await cookies()).set(name, `${body}.${mac(`${name}.${body}`)}`, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: days * DAY,
  });
}

async function readCookie(name: string): Promise<string | null> {
  const [expires, value, signature] = ((await cookies()).get(name)?.value ?? '').split('.');
  if (!expires || !value || !signature) return null;
  if (!same(signature, mac(`${name}.${expires}.${value}`)) || Number(expires) < Date.now()) return null;
  return value;
}

// Changing a code in the settings signs out everyone who used the old one.
const codeMark = (kind: 'family' | 'admin') => mac(`code.${kind}.${codes[kind]()}`);

export async function isIn(kind: 'family' | 'admin') {
  return (await readCookie(names[kind])) === codeMark(kind);
}

export async function requireIn(kind: 'family' | 'admin') {
  if (!(await isIn(kind))) throw new AppError(kind === 'family' ? 'no_family' : 'no_admin');
}

export async function enter(kind: 'family' | 'admin', code: unknown) {
  if (typeof code !== 'string') throw new AppError('wrong_code');
  const h = await headers();
  const ip = h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',')[0] ?? 'local';
  // Everyone at the party may share one connection, so the family limit is roomier.
  const allowed = await rpc<boolean>('bunutan_take_attempt', {
    p_key: `${kind}:${ip}`, p_max: kind === 'family' ? 60 : 8, p_minutes: 15,
  });
  if (!allowed) throw new AppError('locked_code');
  if (!same(code.trim().toLowerCase(), codes[kind]().toLowerCase())) throw new AppError('wrong_code');
  if (kind === 'admin') await rpc('bunutan_clear_attempts', { p_key: `admin:${ip}` });
  await setCookie(names[kind], codeMark(kind), kind === 'family' ? 60 : 1);
}

export async function leave(kind: keyof typeof names) {
  (await cookies()).delete(names[kind]);
}

const derive = (pin: string, salt: string) =>
  new Promise<string>((resolve, reject) => {
    scrypt(pin, salt, 32, (e, k) => (e ? reject(e) : resolve(k.toString('base64url'))));
  });

type PinRow = { id: string; pinHash: string | null } | null;
const pinMark = (id: string, hash: string) => `${id}_${mac(`pin.${hash}`)}`;

/** First time: sets the PIN. After that: checks it. */
export async function signIn(memberId: string, pin: string) {
  if (!/^\d{4}$/.test(pin)) throw new AppError('bad_pin');
  const row = await rpc<PinRow>('bunutan_pin_hash', { p_member: memberId });
  if (!row) throw new AppError('no_member');
  let hash = row.pinHash;
  if (!hash) {
    const salt = randomBytes(12).toString('base64url');
    hash = `${salt}:${await derive(pin, salt)}`;
    if (!(await rpc<boolean>('bunutan_claim', { p_member: memberId, p_hash: hash }))) throw new AppError('wrong_pin');
  } else {
    const p_key = `pin:${memberId}`;
    if (!(await rpc<boolean>('bunutan_take_attempt', { p_key, p_max: 5, p_minutes: 15 }))) throw new AppError('locked');
    const [salt, expected] = hash.split(':');
    if (!same(await derive(pin, salt), expected)) throw new AppError('wrong_pin');
    await rpc('bunutan_clear_attempts', { p_key });
  }
  await setCookie(names.me, pinMark(memberId, hash), 60);
}

/** The signed-in person's id, or null. Resetting a PIN signs that person out. */
export async function currentMember(): Promise<string | null> {
  const value = await readCookie(names.me);
  const id = value?.slice(0, 36);
  if (!id || !/^[0-9a-f-]{36}$/.test(id)) return null;
  const row = await rpc<PinRow>('bunutan_pin_hash', { p_member: id });
  return row?.pinHash && value === pinMark(id, row.pinHash) ? id : null;
}
