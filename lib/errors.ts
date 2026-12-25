import type { Result } from './types';

const messages: Record<string, string> = {
  closed: 'The draw is not open right now. Ask the organizer to open it.',
  bad_ticket: 'That parol is not on the wires anymore. Pick another one.',
  ticket_taken: 'Someone just pulled that parol. Pick another one.',
  no_name_left: 'No name from another cluster is left. Ask the organizer to check the family list.',
  no_member: 'That name is no longer on the family list.',
  would_break_draw: 'Not saved. With that change, someone would have to pull a name from their own cluster. Reset the draw first, or add people to other clusters too.',
  cannot_open: 'The draw cannot open yet. No cluster can have more people than all the other clusters combined.',
  name_used: 'That name is already in use there. Add a nickname or initial.',
  in_draw: 'Not removed. Someone there has already pulled, or been pulled. Reset the draw first.',
  signed_out: 'Pick your name and enter your PIN again.',
  no_family: 'Enter the family code again.',
  no_admin: 'Enter the organizer code again.',
  wrong_code: 'That code does not match. Check it and try again.',
  wrong_pin: 'That PIN does not match. After 5 tries it locks for 15 minutes.',
  bad_pin: 'Use exactly 4 digits.',
  locked: 'Too many tries. Wait 15 minutes, or ask the organizer to reset the PIN.',
  locked_code: 'Too many tries. Wait 15 minutes and try again.',
  bad_input: 'Something in the form is missing or too long. Names can have up to 60 characters.',
};

export class AppError extends Error {
  constructor(public code: string) { super(code); }
}

export async function run<T>(fn: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    const text = e instanceof Error ? e.message : String(e);
    const code = e instanceof AppError ? e.code : text.match(/bunutan:(\w+)/)?.[1];
    if (code && messages[code]) return { ok: false, code, error: messages[code] };
    console.error(e);
    return { ok: false, code: 'unknown', error: 'The site could not reach the family list. Check your connection and try again.' };
  }
}
