import { carving } from './illustrations.js'
import { atWork, sleeping, atBed } from './staging.js'
import { language, translate as tr } from './i18n.js'

const say = (en, ru, zh, ko) => ({ en, ru, zh, ko })[language]
export function activities(w) {
  const hunt = [],
    delivery = [],
    camp = [],
    work = []
  for (const p of w.people) {
    if (p.died) continue
    if (p.load) delivery.push(p)
    else if (p.action === 'hunt' && p.hunting != null) hunt.push(p)
    else if (sleeping(p) && atBed(p)) camp.push(p)
    else if (atWork(w, p)) work.push(p)
  }
  hunt.sort((a, b) => Number(atWork(w, b)) - Number(atWork(w, a)))
  const order = ['fish', 'wood', 'butcher', 'forage']
  work.sort((a, b) => order.indexOf(a.action) - order.indexOf(b.action))
  delivery.sort(
    (a, b) =>
      Number(b.cargo === 'meat') - Number(a.cargo === 'meat') || Math.abs(b.load) - Math.abs(a.load),
  )
  const strikes = hunt.filter((p) => atWork(w, p))
  return { hunt: strikes.length ? strikes : hunt, delivery, camp, work }
}

// An observer follows a specific animal ID, its carcass ID and a confirmed
// carrier. No search into a future tick, random draws or simulation writes.
export function followJob(w, p) {
  if (!p) return null
  const job = { actor: p.id, start: w.time }
  if (p.load) return { ...job, stage: 'carry', cargo: p.cargo, load: p.load }
  if (p.action === 'hunt' && p.hunting != null) return { ...job, stage: 'hunt', source: p.hunting }
  if (p.action === 'butcher' && atWork(w, p)) return { ...job, stage: 'cut', carcass: p.work.uid }
  return null
}
export function prepareJob(w, job) {
  if (!job) return
  job.cutters =
    job.carcass == null
      ? []
      : w.people
          .filter(
            (p) =>
              !p.died &&
              p.action === 'butcher' &&
              atWork(w, p) &&
              p.work.uid === job.carcass &&
              p.work.hours === 2,
          )
          .map((p) => p.id)
}
export function followResult(w, job) {
  if (!job || w.time - job.start > 48 || job.stage === 'done') return null
  const actor = w.people[job.actor]
  if (job.stage === 'carry') {
    if (!actor || actor.died) return null
    if (actor.load === job.load && actor.cargo === job.cargo) return job
    if (!actor.load && actor.action === 'home' && atBed(actor)) return { ...job, stage: 'done' }
    return null
  }
  if (job.stage === 'hunt') {
    const remains = w.carcasses.find((c) => c.source === job.source)
    if (!remains) {
      if (
        actor &&
        !actor.died &&
        actor.hunting === job.source &&
        actor.action === 'hunt' &&
        w.animals.some((a) => a.uid === job.source && !a.dead && !(a.flee > w.time))
      )
        return job
      return null
    }
    job = { ...job, carcass: remains.uid, stage: 'cut' }
    if (
      !actor.died &&
      actor.memory?.some((e) => e.at === w.time && e.text.startsWith('Successful hunt'))
    )
      return job
  }
  const carrier = job.cutters
    ?.map((id) => w.people[id])
    .find((p) => p && !p.died && p.load > 0 && p.cargo === 'meat' && p.action === 'butcher')
  if (carrier)
    return { ...job, stage: 'carry', actor: carrier.id, cargo: carrier.cargo, load: carrier.load }
  if (!w.carcasses.some((c) => c.uid === job.carcass && c.available)) return null
  const cutting = (p) =>
    p && !p.died && atWork(w, p) && p.action === 'butcher' && p.work.uid === job.carcass
  const worker = cutting(actor) ? actor : w.people.find(cutting)
  return worker ? { ...job, actor: worker.id } : null
}
export function stageLabel(job) {
  return {
    hunt: say('Stalk', 'Выслеживание', '追踪', '추적'),
    cut: tr('Butchery'),
    carry: say('Carry', 'Переноска', '搬运', '운반'),
    done: say('Unload', 'Разгрузка', '卸货', '짐 풀기'),
  }[job.stage]
}
export function deliveryLabel(w, p, load, cargo) {
  if (cargo === 'aid') return w.tribes[p.tribe].name + ' · ' + tr('Food delivered')
  return (
    w.tribes[p.tribe].name +
    ' · ' +
    say('Unloading', 'Разгрузка', '卸下', '내리는 중') +
    ' ' +
    Math.abs(load) +
    ' × ' +
    tr(cargo || 'stores')
  )
}
export function jobButtons(node, watch) {
  const labels = {
    hunt: () => tr('Hunting'),
    delivery: () => say('Deliveries', 'Доставка', '运送', '운반'),
    camp: () => say('Shelters', 'Шалаши', '营地', '움막'),
    work: () => say('At work', 'За работой', '劳作', '작업'),
  }
  const buttons = {}
  for (const key in labels) {
    const b = document.createElement('button')
    b.dataset.job = key
    b.innerHTML = carving({camp:'camps',work:'work',delivery:'delivery',hunt:'hunt'}[key],17)+'<span></span><b></b>'
    b.onclick = () => watch(key)
    node.append(b)
    buttons[key] = b
  }
  return (w, hidden) => {
    node.hidden = hidden
    if (hidden) return
    const offered = activities(w)
    for (const [key, b] of Object.entries(buttons)) {
      b.hidden = !offered[key].length
      b.querySelector('span').textContent = labels[key]()
      b.querySelector('b').textContent = offered[key].length
      b.title = labels[key]() + ' · ' + offered[key].length
      b.setAttribute('aria-label', b.title)
    }
    node.hidden = !node.querySelector('#ideas:not([hidden])') && !Object.values(offered).some((g) => g.length)
  }
}
