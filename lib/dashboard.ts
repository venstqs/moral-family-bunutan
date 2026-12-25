import 'server-only';
import { rpc } from './db';
import type { Board, DashboardData, People } from './types';

/** Callers must check the organizer code first. */
export async function dashboard(names: boolean): Promise<DashboardData> {
  const [board, people] = await Promise.all([
    rpc<Board>('bunutan_board'), rpc<People>('bunutan_dashboard', { p_names: names }),
  ]);
  return { board, people };
}
