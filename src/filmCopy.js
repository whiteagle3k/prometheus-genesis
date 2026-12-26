import { language, translate as tr } from './i18n.js'
import { techniqueName } from './cultureLabels.js'
import { catalog } from './innovation.js'
import { actions, beasts } from './world.js'
import { atBed, sleeping } from './staging.js'

const say = (en, ru, zh, ko) => ({ en, ru, zh, ko })[language]
const speciesName = a => beasts[a?.kind] ? tr(beasts[a.kind]) : ''
const initial = s => s[0].toUpperCase() + s.slice(1)

// A handoff caption may contain two names. The pin always refers to the
// subject actually in front of the camera, including a particular animal.
export function subjectName(shot) {
  const subject = shot?.subject
  if (subject?.type === 'animal') return speciesName(subject) + ' #' + subject.uid
  return subject?.name || ''
}

function delivery({ subject, camp, cargo, load, kind }) {
  // A load can include water (negative), aid or fractional portions. Reaching
  // camp does not imply the whole load fit in the stores.
  const key = cargo || subject.cargo || (load < 0 ? 'water' : 'stores')
  const item = key === 'stolen' && language === 'en' ? 'stolen food'
    : key === 'marine' ? say('coastal catch', 'морской улов', '海货', '바다에서 잡은 먹거리')
    : tr(key)
  const home = camp?.name || say('camp', 'лагерь', '营地', '야영지')
  if (kind === 'done')
    return say(
      `The ${item} reached ${home}.`,
      `${initial(item)} теперь в лагере ${home}.`,
      `${item}送到了 ${home}。`,
      `${home}에 도착한 ${item}.`,
    )
  return say(
    `Taking the ${item} back to ${home}.`,
    `${initial(item)} уже на пути в ${home}.`,
    `正把${item}送回 ${home}。`,
    `${home} 야영지로 가는 길. 이번 짐은 ${item}.`,
  )
}

function wildlife(w, { subject: a, partner, kind }) {
  if (a.flee > w.time) {
    if (a.humanFlight === a.flee) return tr('Moving away from people')
    if (a.campFlight === a.flee) return tr('Moving away from camp')
    if (a.kind === 7 || a.kind === 8)
      return say('Even a predator backs away.', 'Даже хищник порой отступает.', '猎手也会退避。', '때로는 포식자도 물러서요.')
    return say('A dash for safety.', 'Рывок к укрытию.', '正飞奔避险。', '안전한 곳으로 내달려요.')
  }
  const prey = speciesName(partner)
  if (kind === 'wolf' && prey)
    return say(
      `Chasing the ${prey.toLowerCase()}. Who can keep up?`,
      `${prey} уходит от погони. Кто быстрее?`,
      `紧追${prey}。谁跑得更快？`,
      `${prey} 추격전. 누가 더 빠를까요?`,
    )
  if (a.waterhole != null)
    return say('On the way to water.', 'Путь к водопою.', '正赶往水源。', '물을 마시러 가요.')
  if (a.migrating === 'summer')
    return say('Climbing to summer pasture.', 'Путь к летним пастбищам.', '正向山上的夏季牧场迁移。', '여름 풀밭을 찾아 산을 올라요.')
  if (a.migrating === 'winter')
    return say('Downhill for winter.', 'На зимовку в долину.', '正下山过冬。', '겨울을 나러 산을 내려가요.')
  if (a.transfer) return tr('Seeking a new home range')
  if (a.scoutUntil) return tr(w.time < a.scoutUntil ? 'Hunting alone' : 'Returning to the pack')
  if (a.mate) return say('A search for a mate.', 'В поисках пары.', '正在寻找配偶。', '짝을 찾아 나섰어요.')
  if (w.weather) return say('Under the rain.', 'Под дождём.', '雨中一幕。', '빗속의 한 장면.')
  return w.time % 24 < 6 || w.time % 24 >= 21
    ? say('After dark on the island.', 'Остров после заката.', '夜幕下的岛屿。', '해가 진 섬의 모습.')
    : say('A moment in the wild.', 'Из жизни дикой природы.', '岛上野生动物的一刻。', '섬에서 만난 야생의 한때.')
}

function activity(w, { subject: p, kind, partner, camp, tech }) {
  if (kind === 'teach' && partner && catalog(w)[tech]) {
    const skill = techniqueName(w,tech)
    return say(
      `${partner.name} passes on a skill · ${skill}`,
      `${partner.name} передаёт приём «${skill}»`,
      `${partner.name} 传授了「${skill}」。`,
      `${partner.name}에게 배운 기술 · ${skill}`,
    )
  }
  if (p.memory?.some(e => e.at === w.time && e.text.endsWith(' escaped')))
    return say('Dinner got away.', 'Ужин убежал.', '晚饭跑了。', '저녁거리가 달아났어요.')
  if (kind === 'hunt') {
    if (p.reason?.startsWith('Waiting for others'))
      return say('Waiting for the others to get closer.', 'Ждёт, пока подойдут остальные.', '等待同伴靠近。', '동료들이 다가오기를 기다려요.')
    const prey = speciesName(partner)
    if (partner?.flee > w.time)
      return say('Dinner is getting away.', 'Ужин удирает.', '晚饭要跑了。', '저녁거리가 달아나요.')
    if (prey) return say(
      `${prey} ahead. Can the hunter get close enough?`,
      `Впереди ${prey.toLowerCase()}. Удастся подобраться ближе?`,
      `前方是${prey}。猎人能靠得够近吗？`,
      `${prey} 발견. 사냥에 나선 사람은 얼마나 다가갈 수 있을까요?`,
    )
  }
  if (kind === 'cut') {
    if (p.action !== 'butcher')
      return say('Game on the ground. Who takes it home?', 'Добыча есть. Кто понесёт ужин домой?', '猎物倒下了。谁把晚饭带回去？', '사냥감이 쓰러졌어요. 누가 들고 갈까요?')
    return say('Cutting the meat into loads.', 'Тушу делят на части для переноски.', '把肉切成方便携带的小块。', '나르기 좋게 고기를 나눠요.')
  }
  if (kind === 'fish' && !p.load)
    return w.weather
      ? say('Rain ripples hide the fish.', 'За рябью от дождя трудно разглядеть рыбу.', '雨点打乱了水面，鱼更难找了。', '빗방울에 물결이 일어 물고기가 잘 안 보여요.')
      : say('A spear poised over the water.', 'Острога замерла над водой.', '鱼叉悬在水面上。', '물 위에서 작살을 겨눠요.')
  if (sleeping(p)) return atBed(p)
    ? say('Asleep under the shelter roof.', 'Спит под крышей шалаша.', '在棚屋里睡着了。', '움막 안에서 잠들었어요.')
    : say('Resting on the trail.', 'Привал в пути.', '在路上歇脚。', '길에서 잠시 쉬어요.')
  if (p.action === 'sleep') return tr('Returning to camp')
  if (p.action === 'wood')
    return say('Gathering branches for the hearth.', 'Собирает ветки для очага.', '正为火塘捡树枝。', '불을 피울 나뭇가지를 모아요.')
  if (p.action === 'fire')
    return say('Keeping the embers alive.', 'Не даёт углям погаснуть.', '照看余烬，让火种不灭。', '불씨가 꺼지지 않게 돌봐요.')
  if (p.action === 'forage')
    return say('Searching for food among the plants.', 'Ищет съедобные растения.', '在草木间寻找食物。', '풀숲에서 먹거리를 찾아요.')
  if (p.action === 'invent')
    return say('Testing a new idea.', 'Испытывает новый приём.', '正在试验新方法。', '새로운 방법을 시험해 봐요.')
  return [camp?.name, actions[p.action] && tr(actions[p.action])].filter(Boolean).join(' · ')
}

// Only describe the director's current shot. No simulation writes or previews.
// The caller renders both strings as text, including player-supplied names.
export function caption(w, shot) {
  if (!shot?.subject) return { title: '', detail: '' }
  const { kind, subject } = shot
  if (kind === 'fire') return {
    title: say('Wildfire', 'Лесной пожар', '林火', '산불'),
    detail: w.weather
      ? say('Rain soaks the wood. Will the flames spread?', 'Дождь мочит хворост. Перекинется ли огонь дальше?', '雨水打湿了树枝，火势还会蔓延吗？', '비에 나뭇가지가 젖어요. 불길이 더 번질까요?')
      : say('Smoke traces the wind across the slope.', 'По дыму видно, куда дует ветер.', '烟雾沿着山坡勾出风向。', '비탈을 타고 흐르는 연기가 바람의 방향을 알려 줘요.'),
  }
  if (kind === 'camp') return {
    title: subject.name,
    detail: subject.fire > 0
      ? say('The hearth is burning.', 'В очаге горит огонь.', '火塘里的火正燃着。', '화덕에 불이 타올라요.')
      : say('The hearth is cold.', 'Очаг погас.', '火塘已经冷了。', '화덕이 식었어요.'),
  }
  if (kind === 'wolf' || kind === 'wild') return {
    title: speciesName(subject),
    detail: wildlife(w, shot),
  }
  return {
    title: kind === 'cut' && shot.hunter && shot.hunter.id !== subject.id
      ? `${shot.hunter.name} → ${subject.name}` : subject.name,
    detail: kind === 'carry' || kind === 'done' ? delivery(shot) : activity(w, shot),
  }
}
