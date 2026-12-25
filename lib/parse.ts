export type ClusterInput = { name: string; members: string[] };

const clean = (s: string) =>
  s.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').replace(/\s+/g, ' ').trim();

/**
 * Reads a pasted family list. Two styles work, and can be mixed:
 *   Lolo Ben: Ana, Carlo, Dina
 * or a cluster name with its people on the lines below, and a blank line between clusters.
 */
export function parseFamily(text: string): ClusterInput[] {
  const out: ClusterInput[] = [];
  let current: ClusterInput | null = null;
  const start = (name: string) => {
    current = out.find((c) => c.name.toLowerCase() === name.toLowerCase()) ?? null;
    if (!current) out.push((current = { name, members: [] }));
    return current;
  };
  const add = (c: ClusterInput, names: string[]) => {
    for (const n of names.map(clean)) {
      if (n && !c.members.some((m) => m.toLowerCase() === n.toLowerCase())) c.members.push(n);
    }
  };
  for (const raw of text.split(/\r?\n/)) {
    const line = clean(raw);
    if (!line) { current = null; continue; }
    const colon = line.indexOf(':');
    if (colon > 0) add(start(line.slice(0, colon).trim()), line.slice(colon + 1).split(','));
    else if (!current) start(line);
    else add(current, line.split(','));
  }
  return out;
}
