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
      { ...n, id, entries: [], edges: new Map(), together: new Map() },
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
  return { nodes, entries };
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
export function field(n) {
  if (/probability|statistics|information_theory/.test(n.domain)) return 'Probability';
  if (/learning|comput|algorithm/.test(n.domain)) return 'Computing';
  if (
    /quantum|physics|field_theory|optics|astronomy|scattering|relativity|perturbation/.test(
      n.domain,
    )
  )
    return 'Physics';
  if (/group|ring|module|algebra|representation/.test(n.domain)) return 'Algebra';
  if (/analysis|differential_equations|topology/.test(n.domain)) return 'Analysis';
  return 'Other';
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
    [n.name, ...n.aliases, n.domain, ...(n.courses || []), ...n.entries.map((e) => e.title)].join(
      ' ',
    ),
  );
  return norm(q.trim())
    .split(/\s+/)
    .every((word) => text.includes(word));
}
