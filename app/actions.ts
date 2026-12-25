'use server';

import { rpc } from '@/lib/db';
import { AppError, run } from '@/lib/errors';
import { currentMember, enter, leave, requireIn, signIn } from '@/lib/session';
import type { Me } from '@/lib/types';

const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

async function requireMe() {
  await requireIn('family');
  const id = await currentMember();
  if (!id) throw new AppError('signed_out');
  return id;
}

export async function enterFamily(code: string) {
  return run(async () => {
    await enter('family', code);
    return true;
  });
}

export async function signInAs(memberId: string, pin: string) {
  return run(async () => {
    await requireIn('family');
    if (!uuid.test(String(memberId))) throw new AppError('no_member');
    await signIn(memberId, String(pin));
    return rpc<Me>('bunutan_me', { p_member: memberId });
  });
}

export async function signOut() {
  return run(async () => {
    await leave('me');
    return true;
  });
}

export async function pullTab(ticket: number) {
  return run(async () => {
    const id = await requireMe();
    if (!Number.isInteger(ticket) || ticket < 1 || ticket > 10000) throw new AppError('bad_ticket');
    return rpc<Me>('bunutan_draw', { p_giver: id, p_ticket: ticket });
  });
}

export async function saveWishlist(text: string) {
  return run(async () => {
    const id = await requireMe();
    if (typeof text !== 'string' || text.length > 500) throw new AppError('bad_input');
    await rpc('bunutan_save_wishlist', { p_member: id, p_text: text });
    return rpc<Me>('bunutan_me', { p_member: id });
  });
}
