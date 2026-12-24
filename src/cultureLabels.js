import { translate as tr } from './i18n.js'
import { actions } from './world.js'
import { catalog } from './innovation.js'

export const gloss = key => key.split(' + ').map(part =>
  part.split(' → ').map(k => tr(actions[k] ?? k)).join(' → ')).join(' + ')

export function techniqueName(w, id) {
  const item = catalog(w)[id]
  return item.steps ? gloss(item.task) + ' · ' + gloss(item.steps.join(' → ')) : tr(item.name)
}

export function effect(item) {
  if (!item.steps) return tr(item.effect)
  const n = item.merit
  const amount = v => Number(v.toFixed(3))
  switch (item.task) {
    case 'wood': return tr('Extra branches per trip · {0}', Math.round(2*n))
    case 'fire': return tr('Extra hearth hours per log · {0}', amount(3*n))
    case 'fish': return tr('Fishing skill bonus · {0}', amount(0.1*n))
    case 'hunt': return tr('Spear skill bonus · {0}', amount(0.075*n))
    case 'forage': return tr('Extra plant portions · {0}', Math.round(2*n)) + ' · ' + tr('Energy saved per work hour · {0}', amount(n))
    default: return tr('Energy saved per work hour · {0}', amount(n))
  }
}
