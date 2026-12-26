import { displayDistance } from './observation.js'
import { tutorial, schedule } from './fixtures.js'
import { view } from './view.js'
import { audioButtons } from './sound.js'
import { age, actions, tick } from './world.js'
import { face, icon } from './icons.js'
import { html } from './names.js'
import { language, translate as tr } from './i18n.js'
import { moment } from './spotlight.js'
import {
  matchWorld as island,
  match,
  fixture,
  lineup,
  commit,
  distanceHome,
  beforeHour,
  scoreHour,
} from './race.js'

const say = (en, ru, zh, ko) => ({ en, ru, zh, ko })[language]
export const raceTitle = () => say('Race to dusk', 'До заката', '日落竞赛', '일몰 경주')
const you = () => say('You', 'Ты', '你', '나')
const rival = () => say('Bot', 'Бот', '对手', '봇')
const exit = () => say('Leave match', 'Выйти из матча', '退出比赛', '경기 나가기')
const button = (key, name, attrs = '') => `<button data-race="${key}" ${attrs}>${name}</button>`
const time = (t) => String(t).padStart(2, '0') + ':00'
const troop = (p) => html(p.name)
const job = (p) => p.errand?.kcal ? p.errand.kcal + ' kcal' : (p.load ? Math.abs(p.load) + ' × ' + tr(p.cargo || 'water') : tr(actions[p.action]))
const goal = () =>
  say(
    'One point per food portion brought home by 20:00.',
    'За каждую порцию еды, которую принесут до 20:00, даём очко.',
    '20点前每送回一份食物得一分。',
    '20시까지 가져온 음식 한 몫당 1점이에요.',
  )
const replayTitle = () => say('Top delivery', 'Лучшая доставка', '最佳运送', '최고의 배달')
const newIsland = () => say('New match', 'Новый матч', '再来一局', '새 경기')
export function racePanel(done) {
  const el = document.body.appendChild(document.createElement('dialog'))
  el.id = 'race'
  el.setAttribute('aria-label', raceTitle())
  el.innerHTML =
    '<canvas></canvas><div class="raceHead"></div><div class="raceAudio glass">'+audioButtons()+'</div><div class="raceNews" role="status"></div><div class="raceFoot glass"></div>'
  const q = (s) => el.querySelector(s),
    top = q('.raceHead'),
    foot = q('.raceFoot'),
    news = q('.raceNews')
  const canvas = q('canvas')
  const nextSeed = schedule()
  let w,
    scene,
    game,
    pair,
    phase,
    picks,
    chosen,
    boost,
    watch,
    actor,
    progress = 0,
    clock = 0,
    paused = false,
    fast = false,
    streak = 0,
    highlight,
    replay
  const names = (i) => html(w.tribes[game ? game.camps[i] : pair[i]].name)
  const emblem = (p, side) => `<span class="raceFace side${side}">${face(p, age(w, p))}</span>`
  function focus(p) {
    actor = p
    scene.focus(p, true)
  }
  function reset(seed) {
    w = island(seed)
    scene ??= view(
      canvas,
      () => {},
      () => {},
      w,
    )
    scene.before(w)
    progress = clock = 0
    game = highlight = replay = null
    phase = 'team'
    pair = fixture(w)
    focus(lineup(w, match(w, pair[0])).ours[0])
    announce('')
    render()
  }
  function choose() {
    phase = 'pick'
    boost = false
    picks = lineup(w, game)
    chosen = picks.ours[0]
    watch = 0
    focus(chosen)
    render()
  }
  function start() {
    commit(w, game, chosen.id, boost)
    phase = 'play'
    watch = 0
    paused = false
    focus(chosen)
    announce('')
    render()
  }
  function stars() {
    return phase === 'pick' ? [chosen, picks.bot] : game.rounds.at(-1).stars.map((id) => w.people[id])
  }
  function follow(i) {
    watch = i
    focus(stars()[i])
    render()
  }
  function board() {
    if (phase === 'replay')
      return `<strong class="glass">${icon('rewind')} ${say('Replay', 'Повтор', '回放', '다시 보기')} · ${time(replay.time)}</strong>`
    const leg = game.rounds.at(-1)
    const teams = stars().map((p, i) => {
      const mult = phase === 'pick' ? ((i === 0 ? boost : picks.triple) ? 3 : 2) : leg.mult[i]
      const title = (i === 0 ? you() : rival()) + ' · ' + names(i)
      return button(
        'watch' + i,
        emblem(p, i) +
          `<span>${title}<b>${troop(p)} ×${mult}</b></span><strong>${game.scores[i]}</strong>`,
        `class="side${i}" aria-pressed="${watch === i}"`,
      )
    })
    const n = phase === 'pick' ? game.rounds.length + 1 : game.rounds.length
    return `<div class="versus glass">${teams[0]}<div><b>${time(w.time)}</b><small>${n} / 3</small></div>${teams[1]}<i style="width:${((w.time - 8) / 12) * 100}%"></i></div>`
  }
  function announce(message) {
    news.innerHTML = message
    news.hidden = !message
  }
  const roundName = () => say('Round', 'Раунд', '回合', '라운드')
  function receipts(index) {
    const leg = game.rounds[index]
    const events = game.events.filter((e) => e.at > leg.end - 4 && e.at <= leg.end)
    const group = (side) => {
      const list = events.filter((e) => e.side === side)
      const points = list.reduce((n, e) => n + e.points, 0)
      const pick = w.people[leg.stars[side]]
      const bonus = list.filter((e) => e.id === pick.id).reduce((n, e) => n + e.points - e.kept, 0)
      return `<section class="side${side}"><b>${side ? rival() : you()} · ${names(side)}　+${points}</b>
      <small>${troop(pick)} ×${leg.mult[side]} · ${say('Bonus', 'Бонус', '加分', '보너스')} +${bonus}</small>
      ${
        list
          .map((e) =>
            button(
              'event' + game.events.indexOf(e),
              '<small>' +
                time(e.at) +
                '</small><span>' +
                troop(w.people[e.id]) +
                ' · ' +
                tr(e.kind) +
                '</span><b>' +
                e.kept +
                (e.factor > 1 ? ' ×' + e.factor : '') +
                ' → +' +
                e.points +
                '</b>' +
                icon('rewind', 14),
            ),
          )
          .join('') ||
        '<small>' + say('No delivery', 'Без доставки', '未送达', '배달 실패') + '</small>'
      }
      </section>`
    }
    foot.innerHTML = `<div class="raceRow"><h2>${roundName()} ${index + 1} · ${leg.points.join(' – ')}</h2>${button('results', say('Results', 'Итоги', '结果', '결과'))}</div>
    <div class="receipts">${group(0)}${group(1)}</div>`
    foot.scrollTop = 0
  }
  function render() {
    const close = button('leave', icon('close'), `class="raceExit glass" aria-label="${exit()}"`)
    top.innerHTML =
      (game ? board() : `<strong class="glass">${icon('fire')}${raceTitle()}</strong>`) + close
    el.dataset.phase = phase
    if (phase === 'replay') {
      foot.innerHTML = `<div class="raceRow"><span><b>${troop(actor)} · ${names(highlight.side)}</b><small>${time(highlight.at)} · ${highlight.kept} ${tr(highlight.kind)} ×${highlight.factor} → +${highlight.points}</small></span>${button('results', say('Results', 'Итоги', '结果', '결과'))}</div>`
    } else if (phase === 'team') {
      foot.innerHTML = `<h2>${say('Pick your camp', 'Выбери свою стоянку', '选择营地', '야영지를 골라요')}</h2>
      <p>${goal()} ${say('Beat the bot over three rounds.', 'Обойди бота за три раунда.', '三回合击败对手。', '세 라운드 동안 봇을 이겨 보세요.')}</p>
      <div class="raceRow">${pair
        .map((id, i) => {
          const members = lineup(w, match(w, id)).ours
          return button(
            'camp' + i,
            emblem(members[0], i) +
              `<span><b>${names(i)}</b><small>${troop(members[0])} · ${job(members[0])}</small></span>`,
            `class="side${i}"`,
          )
        })
        .join('')}</div>`
    } else if (phase === 'pick') {
      const until = time(w.time + 4)
      const prior = game.rounds.at(-1)
      const gap = game.scores[1] - game.scores[0]
      const lead =
        gap >= 0
          ? say('To lead', 'До лидерства', '反超还需', '역전까지') + ' +' + (gap + 1)
          : say('You lead', 'Ты впереди', '你领先', '내가 앞서요') + ' +' + -gap
      const recap = prior
        ? `<small class="legResult">${roundName()} ${game.rounds.length} · ${prior.points.join(' – ')}　${lead}</small>`
        : ''
      foot.innerHTML =
        recap +
        `<h2>${say('Who can deliver by ', 'Кто успеет до ', '谁能赶在', '누가 ') + until + say('?', '?', ' 前送到？', '까지 올까요?')}</h2>
     <p>${game.spent[0] ? say('Triple used. Your pick scores double.', 'Бонус ×3 уже использован. Выбранный житель приносит двойные очки.', '三倍已用，所选成员得分翻倍。', '3배는 썼어요. 선택한 사람은 2배예요.') : say('Your pick scores double. Triple once per match.', 'У выбранного жителя очки ×2. Один раз за матч можно ×3.', '所选成员得分翻倍。每场可用一次三倍。', '선택한 사람은 2배, 경기당 한 번은 3배예요.')}</p>
     <div class="raceRow">${picks.ours.map((p, i) => button('pick' + i, emblem(p, 0) + `<span><b>${troop(p)}</b><small>${job(p)}</small><small>↦ ${displayDistance(w, distanceHome(w, p))} · ${names(0)}</small></span>`, `aria-pressed="${p === chosen}"`)).join('')}</div>
     <div class="raceRow">${game.spent[0] ? '' : button('boost', icon('fire', 18) + '×3', `aria-pressed="${boost}"`)}
     ${button('run', say('Choose ', 'Выбрать · ', '选择 ', '선택 · ') + troop(chosen) + ' ×' + (boost ? 3 : 2) + ' ' + icon('arrow', 18), 'class="racePlay"')}</div>`
    } else if (phase === 'play') {
      const [topic, caption, stage] = moment(w, actor)
      const label = stage === 'guess' || (topic === 'forage' && !actor.load) ? job(actor) : caption
      foot.innerHTML = `<div class="raceRow">${button('pause', paused ? '▶' : 'Ⅱ', `aria-label="${tr(paused ? 'Resume' : 'Pause')}"`)}<span><b>${troop(actor)} · ${html(label)}</b><small>${say('Tap either score to follow', 'Коснись счёта для слежения', '点击分数跟随选手', '점수를 누르면 따라가요')} · → ${time(game.rounds.at(-1).end)}</small></span>${button('speed', fast ? '2×' : '1×')}</div>`
    } else {
      const [a, b] = game.scores
      const title =
        a > b
          ? say('You won!', 'Победа!', '你赢了！', '승리!')
          : a < b
            ? say('The bot won', 'Бот победил', '对手获胜', '봇 승리')
            : say('A draw', 'Ничья', '平局', '무승부')
      const best = game.events
        .filter((e) => e.side === Number(a < b))
        .sort((x, y) => y.points - x.points)[0]
      highlight = best
      const summary = best
        ? button(
            'replay',
            icon('rewind', 16) + replayTitle() + ' · ' + troop(w.people[best.id]) + ' +' + best.points,
          )
        : ''
      foot.innerHTML = `<h2>${title}　${a} – ${b}</h2><p>${summary}　${say('Win streak', 'Побед подряд', '连胜', '연승')} · ${streak}</p>
     <div class="raceRow raceRounds">${game.rounds.map((leg, i) => button('leg' + i, `<small>${roundName()} ${i + 1}　›</small><b>${leg.points.join(' – ')}</b>`)).join('')}</div>
     <div class="raceRow">${button('leave', exit())}${button('again', newIsland() + ' ' + icon('arrow', 18), 'class="racePlay"')}</div>`
    }
  }
  function advance() {
    const before = beforeHour(w, game)
    scene.before(w)
    const lead = Math.sign(game.scores[0] - game.scores[1])
    tick(w)
    const events = scoreHour(w, game, before)
    const delta = game.scores[0] - game.scores[1]
    const leg = game.rounds.at(-1)
    const miss =
      w.time === leg.end && !game.events.some((e) => e.at > leg.end - 4 && e.id === leg.stars[0])
    const change = lead !== Math.sign(delta)
    const line =
      delta > 0
        ? say('You lead', 'Ты впереди', '你领先', '내가 앞서요')
        : delta < 0
          ? say('Bot leads', 'Бот впереди', '对手领先', '봇이 앞서요')
          : say('Level', 'Поровну', '平分', '동점')
    announce(
      (change ? '<b>' + line + '</b>' : '') +
        (miss
          ? '<span class="side0">' +
            troop(w.people[leg.stars[0]]) +
            ' · ' +
            say('No delivery', 'Без доставки', '未送达', '배달 실패') +
            ' · +0</span>'
          : '') +
        events
          .map(
            (e) =>
              `<span class="side${e.side}">${troop(w.people[e.id])} · ${tr(e.kind)} · ${e.kept}${e.factor > 1 ? ' ×' + e.factor : ''}　<b>+${e.points}</b></span>`,
          )
          .join(''),
    )
    if (w.time === leg.end) {
      progress = 0
      if (game.rounds.length < 3) return choose()
      phase = 'end'
      streak = delta > 0 ? streak + 1 : 0
    }
    render()
  }
  // Recreate only the completed play on a disposable world. No calls to
  // scoreHour, no extra points and no advance beyond the match.
  function review() {
    replay = island(w.origin)
    while (replay.time < highlight.at - 2) tick(replay)
    scene.before(replay)
    phase = 'replay'
    foot.scrollTop = 0
    progress = 0
    announce('')
    focus(replay.people[highlight.id])
    render()
  }
  function results() {
    announce('')
    foot.scrollTop = 0
    phase = 'end'
    progress = 0
    replay = null
    scene.before(w)
    follow(watch)
  }
  function close() {
    el.close()
    scene?.dispose()
    canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext()
    el.remove()
    done()
  }
  el.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  el.onclick = (e) => {
    const key = e.target.closest('button')?.dataset.race
    if (!key) return
    const i = Number(key.at(-1))
    if (key === 'leave') return close()
    if (key.startsWith('leg') && phase === 'end') return receipts(i)
    if (key.startsWith('event') && phase === 'end') {
      highlight = game.events[Number(key.slice(5))]
      return review()
    }
    if (key === 'replay' && phase === 'end' && highlight) return review()
    if (key === 'results' && phase === 'replay') return results()
    if (key === 'again' && phase === 'end') return reset(nextSeed())
    if (key.startsWith('camp') && phase === 'team') {
      game = match(w, pair[i])
      return choose()
    }
    if (key.startsWith('watch')) return follow(i)
    if (phase === 'pick') {
      if (key.startsWith('pick')) {
        chosen = picks.ours[i]
        return follow(0)
      }
      if (key === 'boost') boost = !boost
      if (key === 'run') return start()
    }
    if (phase === 'play') {
      if (key === 'pause') paused = !paused
      if (key === 'speed') fast = !fast
    }
    render()
  }
  el.showModal()
  reset(tutorial)
  return (dt) => {
    if (phase === 'play' && !paused) {
      clock += dt * (fast ? 2 : 1)
      progress += (dt * (fast ? 2 : 1)) / 2.25
      if (progress >= 1) {
        progress--
        advance()
      }
    }
    if (phase === 'replay') {
      clock += dt
      progress += dt / 2
      if (progress >= 1) {
        if (replay.time === highlight.at) results()
        else {
          progress--
          scene.before(replay)
          tick(replay)
          render()
        }
      }
    }
    const offset =
      (foot.offsetHeight -
        top.offsetHeight -
        (innerWidth < 700 && innerHeight > 500 ? news.offsetHeight : 0)) /
      2
    // Hold on the unloading motion through the end of the replay.
    const frame = replay?.time === highlight?.at && replay ? progress * 0.55 : progress
    scene.draw(replay ?? w, frame, dt, clock, actor.id, 0, offset, true, undefined, false,
      phase==='replay' || (phase==='play' && !paused))
  }
}
