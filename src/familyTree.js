import { pedigree } from './pedigree.js'
import { translate as tr } from './i18n.js'
import { face, icon } from './icons.js'
import { html } from './names.js'
import { age } from './world.js'
import { yearHours } from './species.js'

export function familyTree(inspect) {
  const dialog = document.createElement('dialog')
  dialog.id = 'familyTree'
  dialog.setAttribute('aria-labelledby', 'kinTitle')
  document.body.append(dialog)
  const el = (s) => dialog.querySelector(s)
  let w, scope, camp, focus, graph, stage, layer, canvas, picker
  let scale = 1,
    tx = 0,
    ty = 0,
    fitScale = 1
  const points = new Map()
  const button = (key, title, content) =>
    '<button data-kin="' +
    key +
    '" title="' +
    tr(title) +
    '" aria-label="' +
    tr(title) +
    '">' +
    content +
    '</button>'
  const color = (id) =>
    /^#[\da-f]{6}$/i.test(w.tribes[id]?.color) ? w.tribes[id].color : '#eec887'
  const campName = (id) => html(w.tribes[id]?.name ?? '—')
  const years = (p) =>
    age(w, p)
      ? tr('{0} yr', age(w, p))
      : tr('{0} mo', Math.floor((((p.died ?? w.time) - p.born) * 12) / yearHours(w)))
  const personName = (p) => html((p.star ? '★ ' : '') + p.name)
  const onResize = new ResizeObserver(() => {
    if (dialog.open && graph) rebuild()
  })
  function open(world, mode, id, tribe, date) {
    onResize.disconnect()
    points.clear()
    w = world
    scope = mode
    camp = tribe
    focus = id
    dialog.innerHTML =
      '<div class="kinTop"><div><h2 id="kinTitle">' +
      tr('Family tree') +
      '</h2><small>' +
      date +
      '</small></div>' +
      '<div class="kinModes">' +
      [
        ['person', 'Person'],
        ['camp', 'Camp'],
        ['world', 'World'],
      ]
        .map(([key, title]) => button(key, title, tr(title)))
        .join('') +
      '</div>' +
      button('close', 'Close', icon('close')) +
      '</div>' +
      '<div class="kinFilters"><select aria-label="' +
      tr('Camp') +
      '"><option value="">' +
      tr('All camps') +
      '</option>' +
      w.tribes.map((c) => '<option value="' + c.id + '">' + html(c.name) + '</option>').join('') +
      '</select>' +
      '<div><input type="search" autocomplete="off" placeholder="' +
      tr('Find a person') +
      '" aria-label="' +
      tr('Find a person') +
      '"><div class="kinMatches" hidden></div></div><small id="kinCount"></small></div>' +
      '<div class="kinStage"><canvas aria-hidden="true"></canvas><div class="kinLayer"></div></div>' +
      '<div class="kinTools">' +
      button('out', 'Zoom out', icon('minus')) +
      button('fit', 'Fit tree', icon('home')) +
      button('in', 'Zoom in', icon('plus')) +
      '</div>' +
      '<div class="kinInfo"></div>'
    stage = el('.kinStage')
    layer = el('.kinLayer')
    canvas = el('canvas')
    picker = el('select')
    picker.onchange = () => {
      clearSearch()
      scope = picker.value === '' ? 'world' : 'camp'
      if (scope === 'camp') {
        camp = Number(picker.value)
        focus = null
      }
      rebuild()
    }
    const search = el('input')
    search.oninput = () => {
      const val = search.value.trim().toLowerCase()
      const matches = el('.kinMatches')
      matches.hidden = !val
      if (!val) return
      matches.innerHTML =
        w.people
          .filter(
            (p) => p.born <= w.time && (p.name.toLowerCase().includes(val) || '#' + p.id === val),
          )
          .slice(0, 30)
          .map(
            (p) =>
              '<button data-find="' +
              p.id +
              '"><b>' +
              personName(p) +
              '</b><small>' +
              campName(p.tribe) +
              ' · ' +
              years(p) +
              ' · #' +
              p.id +
              '</small></button>',
          )
          .join('') || '<small>' + tr('No matches') + '</small>'
    }
    search.onkeydown = (e) => {
      if (e.key === 'Enter' && search.value.trim()) el('[data-find]')?.click()
      if (e.key === 'Escape' && search.value) {
        e.preventDefault()
        clearSearch()
      }
    }
    stage.onwheel = (e) => {
      e.preventDefault()
      const r = stage.getBoundingClientRect()
      zoom(
        Math.exp(-Math.max(-1, Math.min(1, e.deltaY * 0.0025))),
        e.clientX - r.left,
        e.clientY - r.top,
      )
    }
    stage.onpointerdown = startDrag
    stage.onpointermove = drag
    stage.onpointerup = stage.onpointercancel = (e) => points.delete(e.pointerId)
    // Touch browsers implicitly capture the card first. Transferring that
    // capture to the canvas must not terminate the active drag.
    stage.onlostpointercapture = (e) => {
      if (e.target === stage) points.delete(e.pointerId)
    }
    dialog.showModal()
    rebuild()
    onResize.observe(stage)
  }
  const clearSearch = () => {
    el('input').value = ''
    el('.kinMatches').hidden = true
  }
  function rebuild() {
    graph = pedigree(w, scope, focus, camp, stage.clientWidth / Math.max(1, stage.clientHeight))
    if (!graph.nodes.has(focus)) {
      let fallback
      for (const { p } of graph.nodes.values()) {
        if (fallback == null) fallback = p.id
        if (!p.died && (scope !== 'camp' || p.tribe === camp)) {
          fallback = p.id
          break
        }
      }
      focus = fallback
    }
    for (const b of dialog.querySelectorAll('.kinModes button')) {
      b.setAttribute('aria-pressed', String(b.dataset.kin === scope))
      b.disabled = b.dataset.kin === 'person' && focus == null
    }
    picker.value = scope === 'world' ? '' : String(camp)
    el('#kinCount').textContent = tr('People') + ' · ' + graph.nodes.size
    details()
    fit()
  }
  function details() {
    const p = w.people[focus]
    const foot = el('.kinInfo')
    if (!p) {
      foot.textContent = tr('The camp is empty.')
      return
    }
    const label =
      (p.died ? '† ' + tr('Deceased') + ' · ' : '') +
      years(p) +
      ' · ' +
      tr(p.sex ? 'F' : 'M') +
      ' · ' +
      campName(p.tribe)
    foot.innerHTML =
      '<div class="kinWho" style="--c:' +
      color(p.tribe) +
      '">' +
      face(p, age(w, p)) +
      '<div><b>' +
      personName(p) +
      '</b><small>' +
      label +
      '</small></div></div>' +
      '<small class="kinKey">' +
      tr('Parents above · Children below') +
      '<br>' +
      tr('Dashed lines connect camps') +
      '</small>' +
      button('center', 'Center selection', icon('eye')) +
      button('inspect', 'Open profile', tr('Open profile') + icon('next', 16))
  }
  function fit() {
    fitScale = Math.min(
      (stage.clientWidth - 18) / (graph.width || 1),
      (stage.clientHeight - 18) / (graph.height || 1),
      1.25,
    )
    scale = Math.max(0.001, fitScale)
    tx = (stage.clientWidth - graph.width * scale) / 2
    ty = (stage.clientHeight - graph.height * scale) / 2
    draw()
  }
  function center() {
    const n = graph.nodes.get(focus)
    if (!n) return
    scale = Math.max(scale, 0.96)
    tx = stage.clientWidth / 2 - n.x * scale
    ty = stage.clientHeight / 2 - n.y * scale
    draw()
  }
  function zoom(factor, x = stage.clientWidth / 2, y = stage.clientHeight / 2) {
    const next = Math.max(fitScale * 0.65, Math.min(2.6, scale * factor))
    tx = x - ((x - tx) * next) / scale
    ty = y - ((y - ty) * next) / scale
    scale = next
    draw()
  }
  function draw() {
    const width = stage.clientWidth,
      height = stage.clientHeight
    const dpr = Math.min(devicePixelRatio, 2)
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
    }
    const ctx = canvas.getContext('2d')
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, width, height)
    ctx.translate(tx, ty)
    ctx.scale(scale, scale)
    for (const b of graph.regions) {
      if (scope === 'person') continue
      ctx.fillStyle = '#142d39ab'
      ctx.strokeStyle = color(b.camp) + '77'
      ctx.lineWidth = 1.2 / scale
      ctx.beginPath()
      ctx.roundRect(b.x, b.y, b.width, b.height, 22)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = color(b.camp)
      ctx.font = '600 ' + Math.min(45, Math.max(16, 12 / scale)) + 'px system-ui'
      ctx.fillText(w.tribes[b.camp].name, b.x + 18, b.y + 31, b.width - 36)
    }
    // Draw highlighted links last. No edge is inferred from proximity or a bond.
    const hot = new Set([focus])
    for (const { pair, offspring } of graph.groups.values()) {
      const x = (pair[0].x + pair[1].x) / 2,
        y = pair[0].y + 76
      const parentSelected = pair.some((n) => n.p.id === focus)
      const childSelected = offspring.some((n) => n.p.id === focus)
      function branch(n, parent) {
        const active = n.p.id === focus || (parent ? childSelected : parentSelected)
        if (active) hot.add(n.p.id)
        ctx.strokeStyle = active ? '#ffcd79' : '#92b9c9ad'
        ctx.lineWidth = active ? 2.3 / scale : Math.max(1 / scale, 1.8)
        const z = parent ? -1 : 1
        ctx.beginPath()
        ctx.moveTo(n.x, y + z * 31)
        ctx.bezierCurveTo(n.x, y + z * 8, x, y + z * 20, x, y)
        ctx.stroke()
      }
      for (const n of pair) branch(n, true)
      for (const n of offspring) branch(n, false)
      ctx.beginPath()
      ctx.arc(x, y, Math.max(4, 2 / scale), 0, Math.PI * 2)
      ctx.fillStyle = parentSelected || childSelected ? '#ffcd79' : '#b0c9d2'
      ctx.fill()
    }
    for (const active of [false, true])
      for (const { parent: a, child: b, cross } of graph.links) {
        if ((a.p.id === focus || b.p.id === focus) !== active) continue
        if (active) hot.add(a.p.id).add(b.p.id)
        ctx.lineWidth = active ? 2.6 / scale : Math.max(1 / scale, 1.8)
        ctx.strokeStyle = active ? '#ffcd79' : cross ? '#89dbd9a1' : '#92b9c9ad'
        ctx.setLineDash(cross ? [6 / scale, 5 / scale] : [])
        ctx.beginPath()
        const y = a.y + 45,
          z = b.y - 45
        ctx.moveTo(a.x, y)
        if (a.block !== b.block || z - y > 110) {
          const offset = b.x >= a.x ? 1 : -1
          ctx.bezierCurveTo(a.x, y + 56, a.x + offset * 70, y + 8, a.x + offset * 70, y + 32)
          ctx.lineTo(b.x - offset * 70, z - 32)
          ctx.bezierCurveTo(b.x - offset * 70, z - 8, b.x, z - 56, b.x, z)
        } else ctx.bezierCurveTo(a.x, (y + z) / 2, b.x, (y + z) / 2, b.x, z)
        ctx.stroke()
      }
    ctx.setLineDash([])
    const keep = new Set()
    layer.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + scale + ')'
    const compact = scale < 0.33
    for (const n of graph.nodes.values()) {
      const { x, y, p } = n
      if (
        tx + (x + 70) * scale < 0 ||
        tx + (x - 70) * scale > width ||
        ty + (y + 50) * scale < 0 ||
        ty + (y - 50) * scale > height
      )
        continue
      if (compact) {
        ctx.beginPath()
        ctx.arc(x, y, 38, 0, Math.PI * 2)
        ctx.fillStyle = p.died ? '#485965' : color(p.tribe)
        ctx.fill()
        if (hot.has(p.id)) {
          ctx.strokeStyle = '#ffcd79'
          ctx.lineWidth = 3 / scale
          ctx.stroke()
        }
        continue
      }
      let item = n.item
      if (!item) {
        item = n.item = document.createElement('button')
        item.dataset.node = p.id
        item.style.cssText = 'left:' + (x - 63) + 'px;top:' + (y - 45) + 'px;--c:' + color(p.tribe)
        item.title = p.name + ' · ' + w.tribes[p.tribe].name + ' · #' + p.id
        item.innerHTML =
          face(p, age(w, p)) +
          '<b>' +
          personName(p) +
          '</b><small>' +
          (p.died ? '† ' : '') +
          years(p) +
          ' · ' +
          tr(p.sex ? 'F' : 'M') +
          '</small>'
        item.classList.toggle('kinPast', !!p.died)
      }
      item.classList.toggle('kinHot', hot.has(p.id))
      item.setAttribute('aria-pressed', String(p.id === focus))
      if (!item.isConnected) layer.append(item)
      keep.add(item)
    }
    for (const item of [...layer.children]) if (!keep.has(item)) item.remove()
  }
  let moved = false
  function startDrag(e) {
    if (e.button !== 0) return
    if (!points.size) moved = false
    points.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (points.size > 1) moved = true
  }
  function drag(e) {
    const prev = points.get(e.pointerId)
    if (!prev) return
    const dx = e.clientX - prev.x,
      dy = e.clientY - prev.y
    if (!moved && Math.hypot(dx, dy) < 4) return
    moved = true
    stage.setPointerCapture(e.pointerId)
    const other = [...points.values()].find((q) => q !== prev)
    if (other) {
      const r = stage.getBoundingClientRect()
      zoom(
        Math.hypot(other.x - e.clientX, other.y - e.clientY) /
          Math.max(1, Math.hypot(other.x - prev.x, other.y - prev.y)),
        other.x - r.left,
        other.y - r.top,
      )
    } else {
      tx += dx
      ty += dy
      draw()
    }
    prev.x = e.clientX
    prev.y = e.clientY
  }
  dialog.onclick = (e) => {
    const b = e.target.closest('button')
    if (!e.target.closest('.kinFilters')) clearSearch()
    if (stage.contains(e.target)) {
      if (moved && e.detail) return
      let id = b?.dataset.node
      if (id == null && scale < 0.33) {
        const r = stage.getBoundingClientRect()
        const x = (e.clientX - r.left - tx) / scale,
          y = (e.clientY - r.top - ty) / scale
        for (const n of graph.nodes.values())
          if (Math.hypot(x - n.x, y - n.y) < 63) {
            id = n.p.id
            break
          }
      }
      if (id == null) return
      focus = +id
      if (scope !== 'camp') {
        camp = w.people[focus].tribe
        picker.value = scope === 'world' ? '' : String(camp)
      }
      details()
      if (scale < 0.6) center()
      else draw()
      return
    }
    if (!b) return
    if (b.dataset.find != null) {
      focus = Number(b.dataset.find)
      camp = w.people[focus].tribe
      clearSearch()
      rebuild()
      center()
      return
    }
    switch (b.dataset.kin) {
      case 'close':
        dialog.close()
        break
      case 'inspect':
        dialog.close()
        inspect(focus)
        break
      case 'in':
        zoom(1.38)
        break
      case 'out':
        zoom(1 / 1.38)
        break
      case 'fit':
        fit()
        break
      case 'center':
        center()
        break
      case 'person':
      case 'camp':
      case 'world':
        scope = b.dataset.kin
        if (focus != null) camp = w.people[focus].tribe
        rebuild()
    }
  }
  dialog.onclose = () => {
    if (dialog.open) return
    onResize.disconnect()
    points.clear()
    dialog.replaceChildren()
    graph = w = stage = layer = canvas = picker = null
  }
  return {
    open,
    get visible() {
      return dialog.open
    },
  }
}
