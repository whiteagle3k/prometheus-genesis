// Build from the current snapshot only. Do not retain references across a seek.
// A parent can appear through several branches. Store each person only once.
export function pedigree(w, scope, focus, camp, aspect = 1.65) {
  const people = new Map(w.people.filter((p) => p.born <= w.time).map((p) => [p.id, p]))
  const children = new Map()
  for (const p of people.values())
    for (const id of p.parents) {
      if (!people.has(id)) continue
      if (!children.has(id)) children.set(id, [])
      children.get(id).push(p.id)
    }
  const included = new Set()
  const add = (id) => {
    if (people.has(id)) included.add(id)
  }
  const parents = (id) => people.get(id)?.parents ?? []
  const kids = (id) => children.get(id) ?? []
  const direct = (id) => [...parents(id), ...kids(id)]
  function walk(start, links) {
    const seen = new Set(),
      stack = [start]
    while (stack.length) {
      const id = stack.pop()
      if (seen.has(id) || !people.has(id)) continue
      seen.add(id)
      add(id)
      for (const next of links(id)) stack.push(next)
    }
    return seen
  }
  if (scope === 'person') {
    walk(focus, parents)
    const descendants = walk(focus, kids)
    for (const id of descendants) parents(id).forEach(add)
    // Include half siblings and their other parent without bringing in
    // cousins or the whole population through a chain of marriages.
    for (const id of parents(focus))
      for (const sibling of kids(id)) {
        add(sibling)
        parents(sibling).forEach(add)
      }
  } else if (scope === 'camp') {
    for (const p of people.values())
      if (p.tribe === camp || p.birthCamp === camp) {
        add(p.id)
        direct(p.id).forEach(add)
      }
  } else for (const id of people.keys()) add(id)
  const list = Array.from(included, (id) => people.get(id)).sort(
    (a, b) => a.generation - b.generation || a.id - b.id,
  )
  // Bring parents with no known ancestors down beside a deeper co-parent.
  // The earliest child bounds a parent's row even with multiple partners.
  const ranks = new Map(list.map((p) => [p.id, p.generation]))
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i]
    let r = Infinity
    for (const id of kids(p.id)) if (included.has(id)) r = Math.min(r, ranks.get(id) - 1)
    if (Number.isFinite(r)) ranks.set(p.id, r)
  }
  const blocks = new Map(),
    nodes = new Map(),
    edges = []
  for (const p of list) {
    const key = scope === 'world' ? p.tribe : scope === 'camp' ? camp : -1
    if (!blocks.has(key)) blocks.set(key, { camp: key, rows: new Map(), width: 0 })
    const b = blocks.get(key),
      level = ranks.get(p.id)
    if (!b.rows.has(level)) b.rows.set(level, [])
    const row = b.rows.get(level)
    row.push(p)
    b.width = Math.max(b.width, row.length * 144 + 26)
  }
  const regions = [...blocks.values()].sort((a, b) => a.camp - b.camp)
  const cols = Math.max(
    1,
    Math.min(regions.length, Math.round(Math.sqrt(regions.length * aspect * 0.7))),
  )
  const widths = Array(cols).fill(0)
  for (const [i, b] of regions.entries()) {
    b.height = b.rows.size * 152 + 38
    widths[i % cols] = Math.max(widths[i % cols], b.width)
  }
  let top = 0,
    bottom = 0,
    width = 0
  for (const [i, b] of regions.entries()) {
    if (i && i % cols === 0) top = bottom + 50
    b.y = top
    b.x = widths.slice(0, i % cols).reduce((x, n) => x + n + 62, 0)
    bottom = Math.max(bottom, b.y + b.height)
    width = Math.max(width, b.x + b.width)
    let y = top + 103
    for (const level of [...b.rows.keys()].sort((a, b) => a - b)) {
      const row = b.rows.get(level)
      // Keep siblings together even when the IDs were shuffled at creation.
      row.sort(
        (a, b) =>
          (a.parents[0] ?? a.id) - (b.parents[0] ?? b.id) ||
          (a.parents[1] ?? a.id) - (b.parents[1] ?? b.id) ||
          a.born - b.born ||
          a.id - b.id,
      )
      // Seat co-parents next to each other when both are on this row.
      const available = new Map(row.map((p) => [p.id, p]))
      const ordered = []
      for (const p of row) {
        if (!available.delete(p.id)) continue
        ordered.push(p)
        for (const child of kids(p.id)) {
          if (!included.has(child)) continue
          for (const q of parents(child)) {
            if (available.has(q)) {
              ordered.push(available.get(q))
              available.delete(q)
            }
          }
        }
      }
      let x = b.x + b.width / 2 - (row.length - 1) * 72
      for (const p of ordered) {
        nodes.set(p.id, { p, x, y, block: b })
        x += 144
      }
      y += 152
    }
    delete b.rows
  }
  for (const node of nodes.values())
    for (const id of node.p.parents) {
      const parent = nodes.get(id)
      if (parent) edges.push({ parent, child: node, cross: parent.p.tribe !== node.p.tribe })
    }
  // Bundle shared sibling links. Keep long, split and cross-camp links
  // separate so a highlighted line can never imply a different parent.
  const groups = new Map(),
    links = []
  for (const n of nodes.values()) {
    const pair = n.p.parents.map((id) => nodes.get(id)).filter(Boolean)
    if (
      pair.length !== 2 ||
      pair.some((a) => a.block !== n.block || a.p.tribe !== n.p.tribe || n.y - a.y !== 152)
    )
      continue
    const key = n.p.parents.join(',')
    if (!groups.has(key)) groups.set(key, { pair, offspring: [] })
    groups.get(key).offspring.push(n)
    n.grouped = true
  }
  for (const edge of edges) if (!edge.child.grouped) links.push(edge)
  return { nodes, edges, links, groups, regions, width, height: bottom }
}
