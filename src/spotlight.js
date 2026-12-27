import { effects } from './magic.js'
import { atBed, atWork, sleeping } from './staging.js'
import { stageLabel, deliveryLabel } from './storyline.js'
import { language, translate as tr } from './i18n.js'
import { icon } from './icons.js'
import { dominant, mixed } from './ancestry.js'
import { age, actions } from './world.js'

// People who have actually reached their work site come first. The list
// describes this hour only, without searching future hours or advancing time.
const priorities = ['hunt', 'fish', 'wood', 'butcher', 'forage']
export function subjects(w) {
  const groups = Array.from({ length: priorities.length + 3 }, () => [])
  for (const p of w.people) {
    if (p.died) continue
    const site =
      p.work?.at === w.time &&
      p.work.action === p.action &&
      (p.action !== 'hunt' || p.hunting != null)
    const rank = site ? priorities.indexOf(p.action) : -1
    groups[
      rank >= 0
        ? rank
        : priorities.length + (p.load ? 0 : ['sleep', 'infant'].includes(p.action) ? 2 : 1)
    ].push(p)
  }
  const available = groups.slice(0, -1).flat()
  return available.length ? available : groups.at(-1)
}

export function nextSubject(w, id) {
  const group = subjects(w)
  const current = group.findIndex((p) => p.id === id)
  if (current < 0) return group[0]
  const others = group.slice(current + 1).concat(group.slice(0, current))
  return others.find((p) => p.action !== group[current].action) ?? others[0] ?? group[current]
}

const say = (en, ru, zh, ko) => ({ en, ru, zh, ko })[language]

// Separate the simulation result from the evidence behind the topic.
// Each card also carries a printable reference for offline and sandbox viewers.
const museum = 'https://humanorigins.si.edu/'
const facts = {
  expedition: [
    'Why sleep so far from home? Bones with cut marks at Navalmaíllo in Spain suggest short hunting stops. Hunters may have carried some meat elsewhere. The two-person shelter here is our reconstruction.',
    'Зачем ночевать так далеко от дома? По костям со следами разделки в испанском Навальмаильо учёные предположили, что охотники ненадолго останавливались здесь и могли уносить часть мяса. Шалаш на двоих мы придумали для игры.',
    '为什么要在离家这么远的地方过夜？西班牙纳瓦尔迈略遗址带切痕的兽骨显示，猎人可能曾短暂停留，并把部分肉带到别处。这里的双人棚屋是游戏中的设想。',
    '왜 집에서 멀리 떨어져 밤을 보낼까요? 스페인 나발마이요에서 나온 칼자국이 있는 뼈를 보면 사냥꾼들이 잠시 머물며 고기 일부를 다른 곳으로 가져갔을 수 있어요. 두 명이 자는 움막은 게임에서 상상한 모습이에요.',
    'Moclán et al. · Navalmaíllo · 2021',
    'https://www.sciencedirect.com/science/article/abs/pii/S0277379121003498',
  ],
  relocation: [
    'Should everyone follow the herd? Stanislav Drobyshevsky suggests that moving herds and dwindling local food could prompt people to move. Here a scout has to bring news home first. Will the food still be there?',
    'Стоит ли всем идти за стадом? Станислав Дробышевский предполагает, что люди могли переселяться вслед за копытными или при истощении местных запасов. В игре разведчик сначала должен принести весть домой. Останется ли там еда к приходу всей группы?',
    '大家都该跟着兽群走吗？斯坦尼斯拉夫·德罗贝舍夫斯基认为，兽群迁移和当地食物减少都可能促使人们搬迁。游戏里，探路人得先回营报信。等大家到了，食物还在吗？',
    '모두가 동물 무리를 따라가야 할까요? 스타니슬라프 드로비솁스키는 동물 무리가 이동하거나 주변에 먹을 것이 줄면 사람들도 이주했을 수 있다고 봐요. 게임에서는 먼저 정찰자가 돌아와 소식을 전해야 해요. 모두 도착할 때까지 먹을 것이 남아 있을까요?',
    'S. V. Drobyshevsky · Культура палеоантропов',
    'https://antropogenez.ru/zveno-single/64/',
  ],
  stalk: [
    'How close can a hunter get before the animal bolts? From the shape of Neanderthal joints, Vlasenko and Drobyshevsky proposed a quiet approach and a short rush. Bones alone cannot tell us how often it worked.',
    'Как близко можно подобраться, пока зверь не сорвался с места? По строению суставов неандертальцев Власенко и Дробышевский предположили, что те могли подкрадываться к добыче и делать короткий рывок. Как часто это удавалось, кости не расскажут.',
    '猎物逃跑前，猎人能靠多近？弗拉先科和德罗贝舍夫斯基根据尼安德特人的关节形态推测，他们可能先悄悄接近猎物，再短距离冲刺。仅凭骨骼无法知道成功率。',
    '동물이 달아나기 전에 얼마나 가까이 갈 수 있을까요? 블라센코와 드로비솁스키는 네안데르탈인의 관절 모양을 보고 살금살금 다가간 뒤 짧게 돌진했을 수 있다고 봤어요. 뼈만으로는 얼마나 자주 성공했는지 알 수 없어요.',
    'A. N. Vlasenko & S. V. Drobyshevsky · Moscow University Anthropology Bulletin 4, 2010 · 50–56',
    'https://bulletin.antropos.msu.ru/files/v4%202010%20p%2050_56.pdf#page=7',
  ],
  magic: [
    'These minerals are fictional. Each pulse spends one shard and part of the stored sunlight. A person may learn the method, teach a neighbour or get burned trying.',
    'Эти минералы вымышлены. При каждом разряде расходуется один осколок и часть накопленной солнечной энергии. Можно освоить приём, передать его соседу или обжечься во время опыта.',
    '这些矿物是虚构的。每次放能都消耗一片碎晶和部分储存的太阳能。人们可以掌握方法、教给邻居，也可能在尝试时被烫伤。',
    '이 광물은 가상입니다. 방출할 때마다 조각 하나와 저장된 태양 에너지 일부를 씁니다. 방법을 배워 이웃에게 가르치거나 실험 중에 화상을 입을 수도 있습니다.',
    'EvoSim · Magic',
  ],
  sapiens: [
    'Look at the forehead. Skhūl V, an early Homo sapiens, had a high forehead and a rounded skull, with strong brow ridges.',
    'Посмотри на лоб. У раннего сапиенса Схул V высокий лоб и округлый череп сочетаются с заметными надбровными дугами.',
    '看看额头。早期智人斯虎尔五号的额头高，头骨圆，眉脊也很明显。',
    '이마를 보세요. 초기 현생 인류인 스쿨 5호는 이마가 높고 머리뼈가 둥글며 눈썹뼈도 뚜렷해요.',
    'Smithsonian · Skhūl V',
    museum + 'evidence/human-fossils/fossils/skh%C5%ABl-v',
  ],
  neanderthal: [
    'Turn the face sideways. A sloping forehead, prominent brow and a large nasal opening survive in the Neanderthal skull from La Ferrassie.',
    'Поверни лицо в профиль. На черепе неандертальца из Ла-Ферраси видны покатый лоб, выраженное надбровье и большое носовое отверстие.',
    '转到侧面。拉费拉西的尼安德特人头骨保留着后倾的额头、突出的眉脊和宽大的鼻孔骨缘。',
    '옆으로 돌려 보세요. 라 페라시 네안데르탈인의 머리뼈에는 경사진 이마와 두드러진 눈썹뼈, 큰 코뼈 구멍이 남아 있어요.',
    'Smithsonian · La Ferrassie',
    museum + 'evidence/human-fossils/fossils/la-ferrassie',
  ],
  denisovan: [
    'Dental plaque held a clue. Scientists recovered Denisovan mitochondrial DNA from the Harbin skull. We still have few examples to guide the face.',
    'Подсказку дал зубной камень на черепе из Харбина. В нём нашли митохондриальную ДНК денисовцев. Для восстановления лица образцов пока мало.',
    '线索来自牙结石。科学家从哈尔滨头骨的牙结石中提取了丹尼索瓦人的线粒体DNA。可供复原面貌的标本依然很少。',
    '치석이 단서였어요. 하얼빈 머리뼈의 치석에서 데니소바인의 미토콘드리아 DNA를 찾았어요. 얼굴을 복원할 표본은 아직 적어요.',
    'Cell · Fu et al. · 2025',
    'https://pubmed.ncbi.nlm.nih.gov/40920634/',
  ],
  blended: [
    'One bone revealed a daughter of a Neanderthal mother and a Denisovan father. Here we blend shapes by ancestry. An individual face is much harder to predict.',
    'По одной кости узнали о дочери неандерталки и денисовца. В игре мы смешиваем черты предков. В жизни предсказать форму лица гораздо сложнее.',
    '一块骨头揭示了一个女孩的身世。母亲是尼安德特人，父亲是丹尼索瓦人。游戏按祖源混合特征，实际面貌更难预测。',
    '뼈 한 조각으로 네안데르탈인 어머니와 데니소바인 아버지의 딸을 알아냈어요. 게임에서는 조상에 따라 특징을 섞지만 실제 얼굴은 예측하기 어려워요.',
    'Nature · Slon et al. · 2018',
    'https://www.nature.com/articles/s41586-018-0455-x',
  ],
  hunt: [
    'Wooden spears turned up beside butchered horse bones at Schöningen in Germany. The bones tell us what was cut up. They can’t tell us who landed the first hit.',
    'В Шёнингене в Германии нашли деревянные копья рядом с костями разделанных лошадей. По костям видно, кого разделали. А вот кто первым попал в цель, они не расскажут.',
    '在德国舍宁根，考古学家在带有切割痕迹的马骨旁发现了木矛。骨头能告诉我们人们分割了什么动物，却说不出谁先击中了猎物。',
    '독일 쇠닝겐에서 해체한 말의 뼈와 함께 나무 창이 발견됐어요. 어떤 동물을 해체했는지는 알 수 있지만 누가 먼저 맞혔는지는 알 수 없죠.',
    'Smithsonian · Schöningen · Oldest Wooden Spear',
    museum + 'evidence/behavior/getting-food/oldest-wooden-spear',
  ],
  fish: [
    'Fish teeth can record heat. At Gesher Benot Ya’aqov, changes in the crystals of ancient teeth suggest people cooked fish about 780,000 years ago. How they caught it is another question.',
    'Рыбьи зубы хранят следы нагрева. По кристаллам в зубах из Гешер-Бенот-Яаков учёные предположили, что рыбу готовили уже около 780 тысяч лет назад. А вот как её ловили — другой вопрос.',
    '鱼牙能留下受热的痕迹。在格舍尔贝诺特雅各布遗址，鱼牙晶体的变化表明，约78万年前人们可能已经会烹鱼了。怎么抓的？那是另一个问题。',
    '물고기의 이빨에는 열의 흔적이 남아요. 게셰르 베노트 야아코브에서 나온 이빨의 결정은 약 78만 년 전 물고기를 익혀 먹었다는 단서예요. 어떻게 잡았을까요?',
    'Nature Ecology & Evolution · DOI 10.1038/s41559-022-01910-z',
    'https://www.nature.com/articles/s41559-022-01910-z',
  ],
  butcher: [
    'A scratch on a rib can be evidence. On an antelope rib from Kenya, researchers identified cuts made with a sharp stone around 625,000 years ago.',
    'Царапина на ребре может стать уликой. На ребре антилопы из Кении учёные нашли следы острого камня, оставленные около 625 тысяч лет назад.',
    '肋骨上的划痕也是线索。研究人员在肯尼亚发现的羚羊肋骨上，辨认出了约62.5万年前锋利石器留下的切痕。',
    '갈비뼈의 작은 흠집도 단서가 돼요. 케냐에서 발견한 영양의 갈비뼈에서 약 62만 5천 년 전 날카로운 돌로 자른 흔적이 보였어요.',
    'Smithsonian · Adventures in the Rift Valley',
    museum + 'research/east-african-research-projects/adventures-rift-valley-interactive',
  ],
  forage: [
    'How do you spot a prehistoric nutcracker? At Gesher Benot Ya’aqov, researchers found stones with small pits alongside seven kinds of nuts. A hard shell can leave a mark.',
    'Как узнать древний орехокол? В Гешер-Бенот-Яаков рядом с орехами семи видов нашли камни с маленькими ямками. Даже скорлупа может оставить след.',
    '怎样认出史前的坚果夹？在格舍尔贝诺特雅各布遗址，研究人员发现了七种坚果和带有小凹坑的石头。硬壳也会留下痕迹。',
    '선사 시대의 호두까기는 어떻게 알아볼까요? 게셰르 베노트 야아코브에서 일곱 종류의 견과류와 작은 홈이 파인 돌이 발견됐어요. 단단한 껍질도 흔적을 남겨요.',
    'PNAS · Goren-Inbar et al. · PMID 11854536',
    'https://pubmed.ncbi.nlm.nih.gov/11854536/',
  ],
  camp: [
    'What survives when a campfire goes out? Even stone tools can change in the heat. Archaeologists look for clusters of burnt objects to locate old hearths.',
    'Что остаётся, когда костёр погас? От жара меняются даже каменные орудия. Скопления обожжённых предметов помогают археологам найти древние очаги.',
    '篝火熄灭后还剩什么？连石器都会受热改变。考古学家可以通过聚在一起的烧灼物寻找古老的火塘。',
    '모닥불이 꺼지면 무엇이 남을까요? 돌도 열을 받으면 달라져요. 고고학자들은 불탄 물건이 모인 곳에서 옛 화덕을 찾아요.',
    'Smithsonian · Hearths & Shelters',
    museum + 'evidence/behavior/hearths-shelters',
  ],
}
function fishingScore(attempts,caught,grayling){
  const fish=grayling ? say('Grayling','Хариус','茴鱼','사루기') : say('Trout','Форель','鳟鱼','송어')
  return fish+' × '+caught+' · '+say('Strikes','Удары','出矛','시도')+' × '+attempts
}

export function moment(w, p) {
  if(p.action==='fish' && p.lastFishing?.at===w.time){
    const {caught,passes,grayling}=p.lastFishing
    return ['fish',fishingScore(passes.length,caught,grayling)]
  }
  if(p.fieldTrip && ['home','fetch','butcher'].includes(p.action))
    return ['camp',tr(p.reason)]
  if(p.retrieve && p.action==='fetch')return ['hunt',tr('Recovering a spear')]
  if (p.errand && ['request', 'return', 'home'].includes(p.action)) {
    const m = p.errand
    if(m.cache && !m.back) return ['camp',tr('Walking to a food cache')]
    const text = m.kcal ? m.kcal + ' kcal' : tr(m.back ? 'Returning to camp' : 'Requesting food')
    return ['camp', text + ' → ' + w.tribes[m.back ? p.tribe : m.host].name]
  }
  if (w.magic && (p.action === 'study' || p.action === 'kindle')) {
    const source = w.deposits.find((d) => d.lastUser === p.id && d.pulse === w.time)
    return ['magic', source ? tr(effects[source.kind]) : tr(actions[p.action])]
  }
  const memory = p.memory?.filter((e) => e.at === w.time) ?? []
  if (memory.some((e) => e.text.startsWith('Successful hunt · ')))
    return [
      'hunt',
      say(
        'Dinner’s down. Who carries it home?',
        'Добыча есть! Кто потащит ужин домой?',
        '打到了！谁把晚饭扛回去？',
        '잡았다! 저녁거리는 누가 들고 갈까요?',
      ),
      'caught',
    ]
  if (memory.some((e) => e.text.endsWith(' escaped')))
    return [
      'hunt',
      say('Dinner just ran away.', 'Ужин убежал.', '晚饭跑了。', '저녁거리가 달아났어요.'),
      'escaped',
    ]
  if (memory.some((e) => e.text === 'Caught a brown trout'))
    return [
      'fish',
      say(
        'One trout. Two portions.',
        'Одна форель. Две порции.',
        '一条鳟鱼，两份食物。',
        '송어 한 마리로 두 끼!',
      ),
    ]
  const moving = w.tribes[p.tribe].relocation
  if (moving && (p.action === 'settle' || p.action === 'sleep'))
    return ['relocation',tr(moving.returning ? 'Returning to camp' : p.action === 'sleep' ? 'Resting on the trail' : 'Camp on the move')]
  if (p.expedition && (p.action === 'explore' || p.action === 'sleep'))
    return ['expedition',tr(p.reason)]
  if (p.action === 'hunt' && p.reason === 'Following tracks') return ['stalk',tr(p.reason)]
  if (p.action === 'home' && !p.load)
    return [
      'camp',
      say('Unloading at camp', 'Разгрузка у стоянки', '营地卸货', '야영지에서 짐 풀기') +
        ' · ' +
        w.tribes[p.tribe].name,
    ]
  if (p.load)
    return [
      { meat: 'butcher', fruit: 'forage', fish: 'fish' }[p.cargo] || 'camp',
      Math.abs(p.load) +
        ' × ' +
        tr(p.cargo || (p.load < 0 ? 'water' : 'food')) +
        ' → ' +
        w.tribes[p.tribe].name,
    ]
  if (p.action === 'hunt' && p.hunting != null) {
    const prey = w.animals.find((a) => !a.dead && a.uid === p.hunting)
    if (prey)
      return [
        'hunt',
        tr(prey.profile.name) +
          ' · ' +
          say('What happens next?', 'Поймают или сбежит?', '能逃掉吗？', '도망칠까요?'),
        'guess',
      ]
  }
  if (p.action === 'fish')
    return [
      'fish',
      say(
        'Can a spear beat a trout?',
        'Что быстрее, копьё или форель?',
        '鱼快还是矛快？',
        '창과 송어 중 누가 더 빠를까요?',
      ),
    ]
  if (p.action === 'butcher' && atWork(w, p)) {
    const c = w.carcasses.find((c) => c.uid === p.work.uid)
    if (c)
      return [
        'butcher',
        say('Cutting meat', 'Разделка туши', '分割猎物', '고기 손질') +
          ' · ' +
          c.available +
          ' / ' +
          c.capacity +
          ' ' +
          tr('portions'),
      ]
  }
  if (p.action === 'butcher')
    return [
      'butcher',
      say(
        'How many hands does dinner take?',
        'Сколько рук нужно для одного ужина?',
        '一顿晚饭要几个人动手？',
        '저녁 한 끼에 몇 명의 손이 필요할까요?',
      ),
    ]
  if (p.action === 'forage')
    return [
      'forage',
      say(
        'Could you make a meal without hunting?',
        'Можно ли поужинать без охоты?',
        '不打猎也能吃饱吗？',
        '사냥 없이도 배를 채울 수 있을까요?',
      ),
    ]
  if (p.action === 'sleep') {
    if (!sleeping(p))
      return [
        'camp',
        say('Walking back to shelter', 'Идёт к шалашу', '走回住处', '움막으로 돌아가는 중'),
      ]
    return [
      'camp',
      atBed(p)
        ? say('Asleep inside the shelter', 'Спит в шалаше', '在棚屋里睡觉', '움막 안에서 자는 중')
        : say('Resting on the trail', 'Привал в пути', '途中休息', '길에서 휴식 중'),
    ]
  }
  if (p.action === 'explore' && p.visit != null)
    return ['camp', w.tribes[p.tribe].name + ' → ' + w.tribes[p.visit].name]
  return ['camp', w.tribes[p.tribe].name + ' · ' + tr(actions[p.action])]
}

export function spotlight(hud, handle, next, displayBust, pin, hasScenes) {
  const box = document.createElement('section')
  box.id = 'story'
  box.className = 'glass'
  box.innerHTML = `<strong id="huntQuestion"></strong>
    <small id="huntQuiz" hidden><b></b> · <span></span></small>
    <div><button id="guessYes" aria-describedby="huntQuestion huntQuiz"></button>
    <button id="guessNo" aria-describedby="huntQuestion huntQuiz"></button>
    <button id="evidence">${icon('book', 16)}<span></span></button></div>`
  const quiz = box.querySelector('#huntQuiz')
  const watch = document.createElement('button')
  watch.id = 'watchNow'
  watch.className = 'glass'
  watch.onclick = () => next(true)
  const another = document.createElement('button')
  another.id = 'nextStory'
  another.innerHTML = icon('step', 18)
  another.onclick = () => next(false)
  handle.insertBefore(another, handle.lastChild)
  const portrait = document.createElement('button')
  portrait.id = 'portrait'
  portrait.innerHTML = icon('people', 16) + '<span></span>'
  handle.insertBefore(portrait, another)
  const fact = document.createElement('dialog')
  fact.id = 'fact'
  fact.setAttribute('aria-labelledby', 'factTitle')
  fact.innerHTML = '<h2 id="factTitle"></h2><p></p><cite></cite><button type="button"></button>'
  fact.querySelector('button').onclick = () => fact.close()
  const stories=document.createElement('button')
  stories.id='stories'
  stories.onclick=()=>window.parent.postMessage({type:'evosim:stories',
    key:({hunt:'spear',fish:'cooking',camp:'hearth',wood:'axe',butcher:'axe',forage:'bread',
      expedition:'travois',relocation:'wheel'})[topic]??'wheel'},location.origin)
  fact.append(stories)
  hud.append(watch, box)
  document.body.appendChild(fact)
  const [yes, no, more] = box.querySelectorAll('button')
  const path = document.createElement('button')
  path.id = 'jobPath'
  path.onclick = pin
  box.append(path)
  let prediction, topic, actor, interrupted
  for (const [button, guess] of [
    [yes, 'caught'],
    [no, 'escaped'],
  ])
    button.onclick = () => {
      interrupted = null
      prediction = { actor, guess, prey: actor.hunting }
      for (const b of [yes, no]) b.setAttribute('aria-pressed', String(b === button))
    }
  let years, release, hour
  fact.onclose = () => {
    release?.()
    release = null
    fact.classList.remove('bust')
  }
  portrait.onclick = () => {
    fact.classList.add('bust')
    const canvas = document.createElement('canvas')
    canvas.tabIndex = 0
    const hint = say('Drag to rotate', 'Потяни, чтобы повернуть', '拖动旋转', '드래그하여 회전')
    canvas.setAttribute('aria-label', hint)
    fact.querySelector('p').before(canvas)
    const source =
      facts[mixed(actor) ? 'blended' : ['sapiens', 'neanderthal', 'denisovan'][dominant(actor)]]
    openCard(source, actor.name + ' · ' + hint)
    fact.querySelector('p').textContent +=
      ' ' +
      say(
        'Hair, colouring and clothing are imagined.',
        'Причёска, оттенки кожи и одежда — художественная версия.',
        '发型、肤色和服装是艺术想象。',
        '머리 모양과 피부색, 옷은 상상해서 표현했어요.',
      )
    release = displayBust(canvas, actor, years, hour)
  }
  more.onclick = () =>
    openCard(
      facts[topic],
      topic === 'magic'
        ? tr('Magic')
        : say('What survived?', 'Что сохранилось?', '留下了什么？', '무엇이 남았을까요?'),
    )
  function openCard(source, title) {
    fact.querySelector('h2').textContent = title
    fact.querySelector('p').textContent = source[['en', 'ru', 'zh', 'ko'].indexOf(language)]
    const cite = fact.querySelector('cite')
    cite.textContent = source[4]
    // The hosted frame is sandboxed. Keep its references readable as text.
    if (source[5] && window.self === window.top) {
      const link = document.createElement('a')
      link.href = source[5]
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      link.textContent = source[4] + ' ↗'
      cite.replaceChildren(link)
    }
    fact.querySelector('button').textContent = tr('Close')
    stories.textContent=tr('Invention stories')+' →'
    stories.hidden=fact.classList.contains('bust') || location.pathname!=='/view/demo' ||
      localStorage.getItem('evosim-native')!=='1'
    fact.showModal()
  }
  // Restrict swiping to the caption, leaving 3D orbit and pinch untouched.
  let start
  box.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return
    box.setPointerCapture(e.pointerId)
    start = { id: e.pointerId, x: e.clientX, y: e.clientY }
  })
  box.addEventListener('pointerup', (e) => {
    if (start?.id === e.pointerId && Math.max(start.y - e.clientY, start.x - e.clientX) > 34) next()
    start = null
  })
  box.addEventListener('pointercancel', () => (start = null))
  const headline=box.querySelector('strong')
  let baseTitle=''
  function thrown(p,stage){
    if(box.hidden || p!==actor || !stage)return
    quiz.hidden=yes.hidden=no.hidden=true
    const text=stage==='caught'?tr('Game down. Time to bring it home.') : tr('The prey escaped.')
    if(prediction)box.dataset.result=prediction.guess===stage?'hit':'miss'
    if(headline.textContent!==text)headline.textContent=text
  }
  function survey(p,step){
    if(box.hidden || p!==actor || topic!=='camp' || !path.hidden)return
    const action=!step ? '' : !step.still ? say('Scouting','Разведка','探索中','정찰 중') :
      step.ground>.1 ? say('Checking the ground','Изучает землю','查看地面','땅을 살피는 중') :
      say('Looking around','Осматривается','观察四周','주변을 살피는 중')
    const text=step ? action+' · '+tr('{0} m',step.metres) : baseTitle
    if(headline.textContent!==text)headline.textContent=text
  }
  function fishing(p,cast){
    if(box.hidden || p!==actor || (!cast && topic!=='fish'))return
    const text=!cast ? baseTitle : cast.t<0 ?
      say('Taking aim','Целится','正在瞄准','조준 중') :
      cast.attempts ? fishingScore(cast.attempts,cast.caught,cast.grayling) :
      say('Watching the shallows','Следит за мелководьем','观察浅水区','얕은 물을 살피는 중')
    if(headline.textContent!==text)headline.textContent=text
  }
  function show(w, p, hidden, overview, job) {
    portrait.hidden = box.hidden = another.hidden = hidden || !p || !!p.died
    watch.hidden = hidden || !overview || !w.tribes.some((t) => t.size)
    const label=tr(hasScenes?.()?'Choose a scene':'Watch a person')
    if (!watch.hidden && watch.textContent !== label) watch.innerHTML = icon('eye', 17) + label
    if (box.hidden) {
      prediction = interrupted = null
      return
    }
    const [key, title, stage] = moment(w, p)
    path.hidden = !job
    const pathKey = job && [job.stage,job.source,job.carcass,p.name,language].join()
    if (job && path.dataset.key !== pathKey) {
      path.dataset.key = pathKey
      const inStory = job.source != null || job.carcass != null
      const steps = inStory ? ['hunt', 'cut', 'carry', 'done'] : ['carry', 'done']
      path.replaceChildren()
      for (const s of steps) {
        const label = document.createElement('span')
        if (s === job.stage) label.className = 'current'
        label.textContent = stageLabel({ stage: s })
        path.append(label)
      }
      const lock = document.createElement('b')
      lock.textContent = say('Stay with ', 'Следить за ', '跟随 ', '고정 · ') + p.name
      path.append(lock)
    }
    topic = key === 'hunt' && stage === 'guess' && w.fieldcraft?.hunting &&
      (p.reason === 'Moving into ambush' || p.reason?.startsWith('Stalking · ')) ? 'stalk' : key
    actor = p
    hour = w.time
    years = age(w, p)
    portrait.querySelector('span').textContent = say('Portrait', 'Портрет', '肖像', '초상화')
    if (
      prediction?.actor !== p ||
      (prediction.resolvedAt != null && prediction.resolvedAt !== w.time)
    )
      prediction = null
    if (prediction && (!stage || (stage === 'guess' && prediction.prey !== p.hunting))) {
      interrupted = { actor: p, at: w.time, switched: stage === 'guess' }
      prediction = null
    }
    let response = ''
    if (interrupted?.actor === p && interrupted.at === w.time) {
      response = interrupted.switched
        ? say('New target. ', 'Смена цели. ', '换目标了。', '새 목표예요. ')
        : say('Hunt interrupted. ', 'Охота прервалась. ', '狩猎中断。', '사냥 중단. ')
    } else if (prediction && stage !== 'guess') {
      prediction.resolvedAt = w.time
      response =
        prediction.guess === stage
          ? say('Called it! ', 'Точно! ', '猜对了！', '정답! ')
          : say('Plot twist! ', 'Вот это поворот! ', '反转！', '반전! ')
    }
    const result = prediction && stage !== 'guess' ? (prediction.guess === stage ? 'hit' : 'miss') : ''
    if (box.dataset.result !== result) box.dataset.result = result
    const text = response + (job?.stage === 'done' ? deliveryLabel(w, p, job.load, job.cargo) : title)
    baseTitle=text
    if (headline.textContent !== text) {
      headline.textContent = text
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !document.body.classList.contains('accelerated'))
        headline.animate([{opacity:0.25,transform:'translateY(4px)'},{opacity:1,transform:'none'}],180)
    }
    quiz.hidden = yes.hidden = no.hidden = stage !== 'guess'
    if (!quiz.hidden && quiz.lang !== language) {
      quiz.lang = language
      quiz.querySelector('b').textContent = say('Quick quiz', 'Викторина', '趣味问答', '깜짝 퀴즈')
      quiz.querySelector('span').textContent = say(
        'Your guess won’t change the hunt.',
        'Ответ не влияет на охоту.',
        '你的答案不会改变狩猎结果。',
        '답은 사냥 결과에 영향을 주지 않아요.',
      )
      yes.title = no.title = say(
        'Guess for fun or just watch. No cost, no prizes.',
        'Угадай или просто смотри. Участие бесплатное, призов нет.',
        '猜一猜，或者看看就好。无需付费，也没有奖品。',
        '가볍게 맞혀 보거나 그냥 지켜보세요. 참가비나 상품은 없어요.',
      )
      yes.textContent = say('Caught', 'Поймают', '会抓住', '잡는다')
      no.textContent = say('Escapes', 'Сбежит', '会逃走', '도망간다')
    }
    yes.setAttribute('aria-pressed', String(prediction?.guess === 'caught'))
    no.setAttribute('aria-pressed', String(prediction?.guess === 'escaped'))
    more.querySelector('span').textContent =
      topic === 'magic' ? tr('Magic') : say('Real finds', 'Находки', '考古发现', '실제 유물')
    another.title = tr('Next person')
    another.setAttribute('aria-label', another.title)
  }
  return {
    show, fishing, thrown, survey,
    get reading() {
      return fact.open
    },
  }
}
