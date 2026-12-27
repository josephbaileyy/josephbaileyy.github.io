// The reader only needs a sparse graph. Activity membership is kept separate
// from mathematical relations and is never used in a dependency path.
export function indexRecord(data) {
  if (data.version !== 1 || !['public', 'preview'].includes(data.scope))
    throw Error('Unknown record');
  for (const id of Object.keys(data.concepts)) {
    if (!/^concept:[a-z][a-z0-9_]*$/.test(id)) throw Error('Invalid concept ID');
  }
  const nodes = new Map(
    Object.entries(data.concepts).map(([id, n]) => [
      id,
      { ...n, id, entries: [], offerings: [], edges: new Map(), together: new Map() },
    ]),
  );
  function join(a, b, e) {
    const edges = nodes.get(a).edges;
    if (!edges.has(b)) edges.set(b, []);
    edges.get(b).push(e);
  }
  for (const e of data.links) {
    if (!['agent_reviewed', 'verified'].includes(e.status)) throw Error('Unreviewed link');
    join(e.source, e.target, e);
    join(e.target, e.source, e);
  }
  const entries = [...data.entries].sort(
    (a, b) =>
      chronology(b.when).localeCompare(chronology(a.when)) || a.title.localeCompare(b.title),
  );
  for (const e of entries) {
    if (e.url && !/^\/papers\/[a-z0-9-]+\.pdf$/.test(e.url)) throw Error('Invalid work URL');
    for (const id of e.concepts) {
      const n = nodes.get(id);
      n.entries.push(e);
      for (const other of e.concepts)
        if (other !== id && !n.edges.has(other)) n.together.set(other, e);
    }
  }
  // An offering is context, never an event or a mathematical edge.
  const offerings = new Map();
  const byId = new Map(entries.map((e) => [e.id, e]));
  for (const o of [...(data.offerings || [])].sort((a, b) =>
    chronology(b.when).localeCompare(chronology(a.when)),
  )) {
    const key = o.when + '-' + o.code.replaceAll(' ', '');
    if (offerings.has(key) || !/^[0-9]{4}-(Winter|Spring|Summer|Autumn)-[A-Z0-9]+$/.test(key))
      throw Error('Invalid course offering');
    const work = o.work.map((id) => byId.get(id));
    const documented = new Set(work.flatMap((e) => e.concepts));
    const members = new Set([...documented, ...o.topics]);
    const offering = { ...o, key, work, documented, members };
    offerings.set(key, offering);
    for (const id of members) nodes.get(id).offerings.push(offering);
  }
  return { nodes, entries, offerings };
}
function chronology(when) {
  return when.replace(
    /Winter|Spring|Summer|Autumn/,
    (s) => ({ Winter: '01', Spring: '04', Summer: '06', Autumn: '09' })[s],
  );
}
export function pathBetween(nodes, start, end) {
  const parents = new Map([[start, null]]);
  for (const id of parents.keys()) {
    if (id === end) {
      const route = [];
      for (let k = id; k; k = parents.get(k)) route.push(k);
      return route.reverse();
    }
    for (const next of nodes.get(id).edges.keys()) if (!parents.has(next)) parents.set(next, id);
  }
  return [];
}
export function matches(n, q) {
  const norm = (s) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{Mark}/gu, '')
      .replaceAll('_', ' ')
      .replaceAll('-', ' ');
  const text = norm(
    [
      n.name,
      ...n.aliases,
      n.domain,
      ...(n.courses || []),
      ...n.offerings.flatMap((o) => [o.code, o.code.replaceAll(' ', ''), o.title, o.when]),
      ...n.entries.map((e) => e.title),
    ].join(' '),
  );
  return norm(q.trim())
    .split(/\s+/)
    .every((word) => text.includes(word));
}
