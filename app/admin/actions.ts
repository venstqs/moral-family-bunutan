'use server';

import { rpc } from '@/lib/db';
import { AppError, run } from '@/lib/errors';
import { parseFamily } from '@/lib/parse';
import { enter, leave, requireIn } from '@/lib/session';
import type { Board, Me, Result } from '@/lib/types';

/** Checks the organizer code, makes the change, and returns the fresh board. */
const change = (fn: () => Promise<unknown>): Promise<Result<Board>> =>
  run(async () => {
    await requireIn('admin');
    await fn();
    return rpc<Board>('bunutan_board');
  });

const checkName = (v: unknown) => {
  const s = typeof v === 'string' ? v.trim() : '';
  if (!s || s.length > 60) throw new AppError('bad_input');
  return s;
};
const kindOf = (v: unknown) => (v === 'cluster' ? 'cluster' : 'member');

export async function enterAdmin(code: string) {
  return run(async () => {
    await enter('admin', code);
    return true;
  });
}

export async function leaveAdmin() {
  return run(async () => {
    await leave('admin');
    return true;
  });
}

export async function saveEvent(p: Record<string, string>) {
  return change(async () => {
    if (p.event_date && !/^\d{4}-\d{2}-\d{2}$/.test(p.event_date)) throw new AppError('bad_input');
    await rpc('bunutan_save_event', { p });
  });
}

export async function setOpen(open: boolean) {
  return change(() => rpc('bunutan_set_open', { p_open: open === true }));
}

export async function addPeople(text: string) {
  return change(async () => {
    const list = parseFamily(String(text).slice(0, 20000));
    if (!list.length) throw new AppError('bad_input');
    for (const c of list) {
      checkName(c.name);
      c.members.forEach(checkName);
    }
    await rpc('bunutan_add_people', { p: list });
  });
}

export async function rename(kind: 'cluster' | 'member', id: string, to: string) {
  return change(async () => rpc('bunutan_rename', { p_kind: kindOf(kind), p_id: id, p_name: checkName(to) }));
}

export async function remove(kind: 'cluster' | 'member', id: string) {
  return change(() => rpc('bunutan_remove', { p_kind: kindOf(kind), p_id: id }));
}

export async function resetPin(id: string) {
  return change(() => rpc('bunutan_reset_pin', { p_member: id }));
}

export async function resetDraw() {
  return change(() => rpc('bunutan_reset_draw'));
}

/** Who one person gives to, so the organizer can help without seeing every pair. */
export async function peekAt(id: string) {
  return run(async () => {
    await requireIn('admin');
    const person = await rpc<Me | null>('bunutan_me', { p_member: id });
    if (!person?.bunot) throw new AppError('no_member');
    return `${person.bunot.name}, ${person.bunot.cluster}`;
  });
}
