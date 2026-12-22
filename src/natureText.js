import { language } from './i18n.js'

// Original English strings and the three game translations in a single row.
const copy = `nature|Nature|Природа|自然|자연
story|Story|История|故事|이야기
journal|Journal|Дневник|日志|일지
family|Family|Семья|家族|가족
rain|First rain|Первый дождь|初雨|첫비
wind|Smoke on the ridge|Дым над хребтом|山脊上的烟|능선의 연기
river|Rising waters|Большая вода|河水上涨|불어난 물
cold|Cold snap|Заморозки|寒潮|한파
spring|Early thaw|Ранняя оттепель|提前解冻|이른 해빙
drought|A dry spell|Засуха|干旱|가뭄
rainQ|When should it rain?|Когда пойдёт дождь?|何时降雨？|언제 비가 오면 좋을까요?
rainHint|Rain can refill the spring at Lake. At Heron, it makes fishing and keeping a fire lit harder. You choose the timing. People decide what to do.|Дождь может пополнить родник у Lake. В Heron станет труднее ловить рыбу и поддерживать огонь. Ты выбираешь время дождя. Люди решают сами.|降雨能补充 Lake 的泉水，却让 Heron 的捕鱼和生火更难。你决定降雨时间，人们自己做决定。|비는 Lake의 샘을 채울 수 있지만 Heron에서는 낚시와 불 관리가 어려워져요. 비가 올 때를 정하세요. 사람들은 스스로 행동합니다.
windHint|Lightning will strike the woods. Wind carries smoke and helps fire spread. Delay the gusts and rain may dampen the ground first.|В лес ударит молния. Ветер разносит дым и ускоряет распространение огня. Если порывы придут позже, дождь может успеть смочить землю.|闪电即将击中树林。风会带走烟雾并加快火势蔓延。推迟阵风，雨水也许会先打湿地面。|숲에 번개가 칩니다. 바람은 연기를 옮기고 불을 퍼뜨려요. 돌풍을 늦추면 비가 먼저 땅을 적실 수도 있어요.
riverHint|High water refills springs faster. Fishing and carrying water through strong currents cost more energy.|При высокой воде родники быстрее пополняются. На рыбалку и переноску воды при сильном течении уходит больше сил.|水位升高能加快泉水补给。在急流中捕鱼和取水更耗体力。|수위가 오르면 샘이 빨리 차지만 거센 물살에서 물고기를 잡고 물을 나르기가 힘들어요.
coldHint|Cold slows food spoilage. Hearths die down faster and people far from a fire tire sooner.|В холод еда портится медленнее. Очаги быстрее гаснут, а вдали от огня люди скорее устают.|寒冷能减缓食物腐败。火堆熄灭得更快，远离火堆的人更容易疲劳。|추위는 음식이 상하는 속도를 늦춰요. 불은 빨리 꺼지고 불에서 멀리 있는 사람은 더 빨리 지쳐요.
springHint|A warm day brings new growth on the slopes. Stored food will also spoil faster.|Тёплый день ускорит рост растений на склонах. Еда в запасах тоже будет портиться быстрее.|温暖的一天会促进山坡上植物的生长，但储存的食物也会更快变质。|따뜻해지면 비탈의 식물이 더 자라지만 저장한 음식도 빨리 상해요.
droughtHint|Dry air helps preserve food. People get thirsty sooner and less water reaches the springs.|Сухость помогает сохранить еду. Люди быстрее испытывают жажду, а в родники поступает меньше воды.|干燥有利于保存食物。人们更快口渴，泉水的补给也变少。|건조하면 음식은 오래 가요. 사람들은 빨리 목이 마르고 샘물도 줄어들어요.
goal|Two nights from now, will Heron have more than {0} portions?|Через две ночи у Heron будет больше {0} порций?|两晚后，Heron 会有超过 {0} 份食物吗？|이틀 뒤 Heron에 음식이 {0}인분보다 많을까요?
rule|One shift per season. Watching keeps the natural timing.|Один сдвиг за сезон. Если просто наблюдать, всё идёт своим чередом.|每季只能调整一次。旁观则保持自然节奏。|계절마다 한 번만 바꿀 수 있어요. 지켜보면 자연의 흐름을 따릅니다.
now|Let it happen tonight|Пусть начнётся ночью|今晚自然发生|오늘 밤 그대로 두기
letRain|Let it rain tonight|Пусть ночью пойдёт дождь|让雨今晚降下|오늘 밤 비 내리기
later|Delay by one day|Отложить на сутки|推迟一天|하루 늦추기
laterWind|Delay the gusts by one day|Отложить порывы на сутки|将阵风推迟一天|돌풍을 하루 늦추기
normal|Natural timing|Без вмешательства|自然发生|자연의 흐름
shift|Delayed one day|На сутки позже|推迟一天|하루 늦춤
springWater|Lake · spring|Lake · родник|Lake · 泉水|Lake · 샘
food|Heron · food portions|Heron · порции еды|Heron · 食物份数|Heron · 음식량
wood|Heron · firewood|Heron · дрова|Heron · 柴火|Heron · 땔감
island|Island food|Еда на острове|岛上食物|섬의 식량
water|Water in springs|Вода в родниках|泉水总量|샘물
campfires|Lit hearths|Горящие очаги|燃烧的火堆|불이 켜진 화덕
growth|New growth|Прирост растений|新增植被|새로 자란 식물
thirst|Very thirsty people|Сильная жажда, чел.|严重口渴人数|갈증이 심한 사람
fishMoved|Trout that moved|Переместилось форелей|迁移的鳟鱼|이동한 송어
downhill|Grazers heading downhill|Травоядных направилось вниз|前往低地的食草动物|저지대로 향하는 초식동물
flames|Burning patches|Охвачено огнём|燃烧地块|불타는 구역
burned|Patches burned|Выгорело участков|过火地块|불탄 구역
fled|Animals fleeing smoke|Зверей спугнул дым|被烟惊走的动物|연기를 피해 달아난 동물
lost|Firewood lost|Сгорело дров|损失的柴火|소실된 땔감
nowWet|Rain on the embers|Дождь над углями|雨落余烬|불씨에 내리는 비
nowDry|One more dry day|Ещё один сухой день|又一个晴天|맑은 날이 하루 더
filled|Lake’s spring held {0} units of water before midnight. Now it holds {1}. What will reach Heron by dusk?|До полуночи в роднике у Lake было {0} ед. воды. Сейчас — {1}. Что принесут в Heron к вечеру?|午夜前 Lake 的泉水储量为 {0}，现在为 {1}。傍晚前会有什么送到 Heron？|자정 전 Lake의 샘에는 물이 {0}만큼 있었어요. 지금은 {1}이에요. 해 질 때까지 Heron에 무엇이 도착할까요?
steady|Lake’s spring still holds {0} units of water. What will reach Heron by dusk?|В роднике у Lake по-прежнему {0} ед. воды. Что принесут в Heron к вечеру?|Lake 的泉水储量仍为 {0}。傍晚前会有什么送到 Heron？|Lake의 샘에는 여전히 물이 {0}만큼 있어요. 해 질 때까지 Heron에 무엇이 도착할까요?
delivered|Food brought to Heron today, in portions · Fish {0} · Meat {1} · Plants {2}|Доставлено сегодня в Heron (порции) · Рыба {0} · Мясо {1} · Растения {2}|今天送到 Heron 的食物 · 鱼 {0} 份 · 肉 {1} 份 · 植物 {2} 份|오늘 Heron에 들어온 식량 · 생선 {0}인분 · 고기 {1}인분 · 식물 {2}인분
empty|No food has reached Heron yet today. Will anyone bring some home before dark?|Сегодня в Heron ещё не принесли еды. Успеет ли кто-нибудь до темноты?|今天还没有食物送到 Heron。天黑前有人能带回食物吗？|오늘 Heron에 들어온 식량이 아직 없어요. 해가 지기 전에 누군가 먹을 것을 가져올까요?
tonight|One night to go|Осталась одна ночь|还剩一晚|하룻밤 더
stores|Heron started with {0} portions and now has {1}. The weather changes at midnight. Will the camp finish ahead?|Запасы Heron (порции) · В начале {0} · Сейчас {1}. В полночь погода изменится. Удастся ли превысить начальный запас?|Heron 最初有 {0} 份食物，现在有 {1} 份。午夜天气将变，最终能比开始时多吗？|Heron의 식량은 처음에 {0}인분이었고 지금은 {1}인분이에요. 자정에 날씨가 바뀝니다. 처음보다 더 많이 모을 수 있을까요?
since|Since the season began|С начала сезона|本季至今|이번 계절의 변화
result|After two nights|Две ночи спустя|两晚后|이틀 뒤
twoDays|Heron received {0} fish portions on day one and {1} on day two. Total food in camp went from {2} to {3}.|Рыба в Heron за первые сутки — {0} порц., за вторые — {1}. Запасы всей еды изменились с {2} до {3} порций.|Heron 第一天收到 {0} 份鱼，第二天收到 {1} 份。营地食物总量从 {2} 变为 {3}。|Heron에는 첫날 생선 {0}인분, 다음 날 {1}인분이 들어왔어요. 식량은 {2}에서 {3}인분이 됐어요.
ledger|Where did the food go?|Куда делась еда?|食物去了哪里？|음식은 어디로 갔을까요?
tally|Fish +{0} · Plants +{1} · Meat +{2} · Spoiled −{3} · Other net use, including meals and travel −{4}.|Рыба +{0} · Растения +{1} · Мясо +{2} · Порча −{3} · Прочий расход с учётом питания и походов −{4}.|鱼 +{0} · 植物 +{1} · 肉 +{2} · 腐坏 −{3} · 其他净消耗（含用餐与外出）−{4}。|생선 +{0} · 식물 +{1} · 고기 +{2} · 부패 −{3} · 식사와 이동 등을 포함한 기타 순소비 −{4}.
follow|Follow {0}|Следить за {0}|跟随 {0}|{0} 따라가기
dusk|Watch until dusk|До заката|观察到黄昏|해질 때까지
check|Check the stores|Проверить запасы|检查储备|비축량 확인
finish|See the second night|Ко второй ночи|查看第二晚|둘째 밤 보기
next|Next moment|Дальше|下一刻|다음 순간
choose|Next decision|Следующее решение|下一次选择|다음 결정
soon|Due tomorrow|Ожидается завтра|预计明天|내일 예정
active|Happening now|Сейчас|正在发生|진행 중
over|The weather has passed|Погода сменилась|天气已变|날씨가 바뀌었어요
fire|Flames in the woods|Лес в огне|林中烈火|숲속의 불길
embers|The last embers|Последние угли|最后的余烬|마지막 불씨
smoke|Wind carries the smoke. Rain dampens the fuel. Watch which patches catch and which animals move away.|Ветер несёт дым, дождь смачивает хворост. Следи, куда перекинется огонь и как отреагируют звери.|风吹散烟雾，雨水打湿枯枝。观察哪些地方起火，哪些动物离开。|바람은 연기를 옮기고 비는 땔감을 적셔요. 불이 번지는 곳과 달아나는 동물을 지켜보세요.
scar|The flames are out. The burned patches need time to grow back. These losses affect the whole island.|Огонь погас. На восстановление выгоревших участков нужно время. Потери ресурсов затрагивают весь остров.|火已熄灭。过火地块需要时间恢复。资源损失会影响全岛。|불이 꺼졌어요. 탄 구역이 회복되려면 시간이 필요해요. 자원 손실은 섬 전체에 영향을 줍니다.
noFire|No fire took hold.|Огонь не разгорелся.|没有起火。|불이 붙지 않았어요.
effects|Food across the island changed from {0} to {1}. Births · {2}. Deaths · {3}. These are observations. Many things changed at once.|Запасы на острове изменились с {0} до {1}. Рождений · {2}. Смертей · {3}. Это наблюдения. Одновременно менялось много условий.|岛上食物从 {0} 变为 {1}。出生 {2}，死亡 {3}。这些是观察结果，许多因素同时在变化。|섬의 식량이 {0}에서 {1}(으)로 바뀌었어요. 출생 {2}명, 사망 {3}명. 여러 조건이 함께 변한 관찰 결과예요.
marked|Follow this family|Следить за семьёй|关注这个家族|가족 지켜보기
desc|Children|Дети|子女|자녀
parents|Parents|Родители|父母|부모
alive|Age {0}|Возраст · {0}|{0} 岁|{0}세
died|Died at {0}|Возраст на момент смерти · {0}|去世时 {0} 岁|{0}세에 사망
birth|{0} was born today|Рождение · {0}|{0} 今天出生了|오늘 {0} 탄생
discovery|{0} discovered a new technique · {1}|{0} открывает новый приём · {1}|{0} 发现了新技术 · {1}|{0}의 새 기술 발견 · {1}
born|Watch the birth|К моменту рождения|查看出生|출생 보기
last|Last day|Последний день|最后一天|마지막 날
familyTip|Select a person on the island, then follow their family. Watch how knowledge travels between generations.|Выбери человека на острове и проследи за его семьёй. Посмотри, как знания переходят между поколениями.|选中岛上的人，关注他们的家族。看看知识如何代代相传。|섬에서 사람을 골라 그 가족을 지켜보세요. 지식이 세대를 넘어 어떻게 전해지는지 살펴보세요.
skills|Will a skill outlive its inventor?|Переживёт ли навык изобретателя?|技艺会在发明者去世后流传吗？|발명가가 떠나도 기술은 남을까요?
users|Living practitioners · {0}|Знают приём · {0}|在世掌握者 · {0}|현재 보유자 · {0}
teaches|{0} taught {1}|{0} → {1} · обучение|{0} 教会了 {1}|{0} → {1} 전수
none|No inventions yet|Пока нет изобретений|尚无发明|아직 발명이 없어요
survived|Passed on after the inventor’s death|Сохранилось после смерти изобретателя|发明者去世后仍有人掌握|발명가 사망 뒤에도 전승됨
decisions|Weather history|История погоды|天气记录|날씨 기록
save|Saved on this device|Сохранено на устройстве|已保存在此设备|이 기기에 저장됨
temp|Temporary session · storage unavailable|Временная игра · сохранение недоступно|临时游戏 · 无法保存|임시 세션 · 저장 불가
reset|New story|Начать заново|重新开始|새로 시작
resetAsk|Replace your Nature story on this device?|Заменить историю Природы на этом устройстве?|要替换此设备上的自然故事吗？|이 기기의 자연 이야기를 바꿀까요?
back|Continue|Продолжить|继续|계속
review|Replay|Повтор|回看|다시 보기
latest|Return to present|В настоящее|返回现在|현재로 복귀
playing|Watch|Наблюдать|观看|지켜보기
stop|Pause|Пауза|暂停|일시 정지
clock|History|Хронология|时间线|시간 기록
observe|Observe a year|Наблюдать год|观察一年|1년 관찰
fast|Observe 10 years|Наблюдать 10 лет|观察十年|10년 관찰
unattended|Advance with natural timing. Interventions are skipped. You can pause at any time.|Время пойдёт вперёд без вмешательств. В любой момент можно остановиться.|按自然时间推进，跳过干预，随时可暂停。|개입 없이 자연스럽게 진행합니다. 언제든 멈출 수 있어요.
loading|Opening the island…|Открываем остров…|正在打开岛屿…|섬 여는 중…
resume|Resuming your story…|Восстанавливаем историю…|正在恢复故事…|이야기를 불러오는 중…
complete|End of the story|Конец истории|故事结束|이야기 끝
show|Show story|Показать историю|显示故事|이야기 보기
hide|Hide story|Скрыть историю|隐藏故事|이야기 숨기기
free|Free camera|Свободная камера|自由视角|자유 시점
real|Real time|Реальное время|实时|실시간
legacy|Every year here lasts 48 days. Play up to 100 years. Weather effects are experimental.|В этом сценарии год длится 48 дней. Можно прожить до 100 лет. Погодные эффекты экспериментальные.|此处一年有 48 天，最多体验 100 年。天气效果为实验性设定。|여기서는 1년이 48일이고 최대 100년을 진행합니다. 날씨 효과는 실험적입니다.
text|Text mode|Текстовый режим|文字模式|텍스트 모드
`
export const translations = Object.fromEntries(copy.trim().split('\n').map(line => {
  const [key,...values] = line.split('|')
  return [key, values]
}))
export function t(id, ...args) {
  const text = translations[id][{en:0,ru:1,zh:2,ko:3}[language]]
  return text.replace(/\{(\d+)\}/g, (_,i) => args[i])
}
