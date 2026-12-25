export type BoardMember = { id: string; name: string; hasPin: boolean; hasPulled: boolean };
export type BoardCluster = { id: string; name: string; members: BoardMember[] };
export type EventInfo = {
  title: string; event_date: string | null; event_time: string; place: string;
  budget: string; note: string; is_open: boolean;
};
export type Board = { event: EventInfo; tickets: number[]; feasible: boolean; clusters: BoardCluster[] };
export type Bunot = { name: string; cluster: string; wishlist: string; ticket: number };
export type Me = { id: string; name: string; cluster: string; wishlist: string; bunot: Bunot | null };
/** What the organizer sees per member id. givesTo is a member id, and stays null until names are asked for. */
export type People = Record<string, { pulledAt: string | null; ticket: number | null; hasWishlist: boolean; givesTo: string | null }>;
export type DashboardData = { board: Board; people: People };
export type Result<T> = { ok: true; data: T } | { ok: false; error: string; code: string };
