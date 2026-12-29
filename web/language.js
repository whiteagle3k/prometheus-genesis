// The page renderer only translates authored UI text. Personal data is
// explicitly excluded, and option values and exported records stay canonical.
const vocabulary = `Blog|Блог|博客|블로그
Research blog|Блог исследований|研究博客|연구 블로그
Latest study|Новое исследование|最新研究|최신 연구
Field notes|Полевые записи|田野笔记|현장 기록
All reports|Все отчёты|所有报告|모든 보고서
Read report|Читать отчёт|阅读报告|보고서 읽기
Newer reports|Новые отчёты|较新的报告|최신 보고서
Older reports|Предыдущие отчёты|较早的报告|이전 보고서
Report pages|Страницы архива|报告页码|보고서 페이지
Each report describes one version of the simulation. Earlier findings may change as we test new assumptions.|В каждом отчёте описана одна версия симуляции. По мере проверки новых гипотез выводы могут меняться.|每份报告都描述了一个模拟版本。随着新假设的验证，早期结论可能会发生变化。|각 보고서는 시뮬레이션의 한 버전을 설명합니다. 새로운 가설을 검증하면 이전의 결론이 바뀔 수 있습니다.
Close|Закрыть|关闭|닫기
Invention stories|Истории изобретений|发明故事|발명 이야기
Language|Язык|语言|언어
Simulation detail|Детализация симуляции|模拟精度|시뮬레이션 정밀도
Detailed · hourly|Подробно · по часам|详细 · 每小时|상세 · 시간별
Seasonal · experimental|По сезонам · эксперимент|按季节 · 实验性|계절별 · 실험용
Follow individual people and animals. Includes 3D checkpoints and a census each season.|Наблюдайте за отдельными людьми и животными. Каждый сезон сохраняются перепись и снимок мира в 3D.|追踪每个人和动物。每季提供三维存档和人口普查。|사람과 동물을 개별 추적합니다. 계절마다 3D 저장본과 인구 통계를 제공합니다.
Track people, families and inheritance. Food and wildlife are estimated by season. Census and CSV only.|Учитываются люди, родство и наследование. Пища и численность животных оцениваются по сезонам. Только перепись и CSV.|追踪个人、亲属和遗传。按季节估算食物和动物数量。仅提供普查和 CSV。|개인, 가족과 유전을 추적합니다. 식량과 야생동물은 계절별로 추산합니다. 통계와 CSV만 제공합니다.
Solo only. Start with three generations. Magic, inventions and Gemini are off. Survival can differ substantially from hourly runs.|Только одиночный режим. На старте три поколения. Магия, изобретения и Gemini отключены. Выживаемость может сильно отличаться от почасового расчёта.|仅限单人模式。初始有三代人。关闭魔法、发明和 Gemini。存活率可能与每小时模拟有很大差异。|혼자서만 사용합니다. 세 세대로 시작합니다. 마법, 발명과 Gemini는 꺼집니다. 생존율이 시간별 모델과 크게 다를 수 있습니다.
Choose how to simulate this long run. Detailed runs can take days.|Выберите детализацию для долгого прогона. Подробный расчёт может занять несколько суток.|请选择长期模拟的精度。详细模拟可能需要数天。|장기 시뮬레이션의 정밀도를 선택하세요. 상세 계산은 며칠이 걸릴 수 있습니다.
Bot matches use hourly simulation.|В игре с ботом используется почасовой расчёт.|与机器人比赛时使用每小时模拟。|봇 대결은 시간별로 계산합니다.
Long hourly runs can take days. Check the estimate after the first season.|Подробный расчёт может занять несколько суток. Оценка времени появится после первого сезона.|详细模拟可能需要数天。第一季结束后将显示预计时间。|장기 상세 계산에는 며칠이 걸릴 수 있습니다. 첫 계절 후 예상 시간이 표시됩니다.
Server report|Отчёт сервера|服务器报告|서버 보고서
Peak population|Пик численности|人口峰值|최대 인구
First empty census|Первая перепись без жителей|首次无人普查|첫 인구 0명 조사
Charts show selected seasons. The CSV includes all seasons.|На графиках показаны отдельные сезоны. В CSV есть все сезоны.|图表展示选定季节。CSV 包含所有季节。|차트는 일부 계절을 보여줍니다. CSV에는 모든 계절이 포함됩니다.
You can close this tab. The server saves progress automatically.|Можно закрыть вкладку. Сервер сохраняет прогресс автоматически.|可以关闭此标签页。服务器自动保存进度。|탭을 닫아도 됩니다. 서버가 진행 상황을 자동 저장합니다.
Deaths from hunger|Смерти от голода|饥饿死亡人数|아사자
Disease outbreaks|Вспышки болезней|疾病暴发|질병 발생
Conflicts|Конфликты|冲突|충돌
Seasons with a food shortage|Сезоны с нехваткой пищи|缺粮季节|식량 부족 계절
Moves between camps|Переходы между стоянками|营地间迁移|야영지 간 이동
Living world|Живой мир|鲜活世界|살아 있는 세계
A fresh world every time|Каждый раз новый мир|每次都是新世界|매번 새로운 세계
Gemini decision replay|Посмотреть решения Gemini|回放 Gemini 决策|Gemini 결정 다시 보기
Recorded Gemini decisions|Записанные решения Gemini|已记录的 Gemini 决策|기록된 Gemini 결정
Learned locally|По примерам|参考过往案例|사례 학습
Mammoth hunt|Охота на мамонта|猛犸象狩猎|매머드 사냥
Guided hunt|Учебная охота|狩猎教学|사냥 안내
Residents weigh local needs and observations. Living worlds add personal goals and camp priorities. Only designated solo trials can consult Gemini Decision 2.|Жители учитывают свои потребности и то, что видят вокруг. В живых мирах добавляются личные цели и нужды стоянки. Gemini Decision 2 доступна только в специально настроенных одиночных экспериментах.|居民根据需求和周围的情况作决定。鲜活世界还会考虑个人目标和营地目标。只有指定的单人实验可以使用 Gemini Decision 2。|주민은 필요와 주변 상황에 따라 결정합니다. 살아 있는 세계에서는 개인 목표와 야영지 우선순위도 고려합니다. 지정된 개인 실험만 Gemini Decision 2를 쓸 수 있습니다.
New camps|Новые стоянки|新营地|새 야영지
Event archive|Архив событий|事件档案|사건 기록
All events|Все события|全部事件|전체 사건
Migration|Переселения|迁徙|이주
Watch event|Посмотреть событие|观看事件|사건 보기
Earlier events|Ранее|更早的事件|이전 사건
Most recent|К последним событиям|最近事件|최신 사건
No matching events|Подходящих событий нет|没有匹配的事件|일치하는 사건 없음
Indexing new events…|Индексируем новые события…|正在索引新事件…|새 사건 색인 중…
EvoSim home|Главная EvoSim|EvoSim 主页|EvoSim 홈
Research ↗|Исследования ↗|研究 ↗|연구 ↗
Open EvoSim ↗|Открыть EvoSim ↗|打开 EvoSim ↗|EvoSim 열기 ↗
Early human life and evolution in 3D|Жизнь и эволюция древних людей в 3D|远古人类的生活与演化 3D 模拟|3D로 보는 고대 인류의 삶과 진화
Research notebook|Исследования|研究笔记|연구 노트
Sources|Источники|资料来源|출처
Explore the studies, datasets and reference materials behind the simulation. Each link lists where we used it.|Здесь собраны исследования, данные и справочные материалы. У каждой ссылки указано, где мы её использовали.|查阅模拟所依据的研究、数据集和参考资料。每个链接均列出引用位置。|시뮬레이션에 사용된 연구, 데이터 및 참고 자료를 살펴보세요. 각 링크에 인용 위치가 표시됩니다.
Title, author or DOI|Название, автор или DOI|标题、作者或 DOI|제목, 저자 또는 DOI
Topic|Тема|主题|주제
All topics|Все темы|所有主题|모든 주제
Links|Ссылки|链接|링크
Used in|Где использовано|引用位置|인용 위치
No matching sources|Ничего не найдено|没有匹配的资料|일치하는 자료가 없습니다
Could not load sources|Не удалось загрузить источники|无法加载资料|자료를 불러올 수 없습니다
Household nutrition|Питание семьи|家庭营养|가족 영양
Food and energy|Пища и энергия|食物与能量|식량과 에너지
Social networks|Социальные связи|社会网络|사회적 관계
Island communities|Островные сообщества|岛屿社群|섬 공동체
Wildlife|Дикие животные|野生动物|야생 동물
Human evolution|Эволюция человека|人类演化|인류 진화
Geography|География|地理|지리
Modelling|Моделирование|建模|모델링
Game design|Геймдизайн|游戏设计|게임 디자인
Software and assets|Программы и материалы|软件与素材|소프트웨어 및 자료
Childcare|Уход за детьми|儿童照护|아동 돌봄
Will food reach the camp in time?|Успеют ли доставить еду на стоянку?|食物能及时送到营地吗？|식량이 제때 야영지에 도착할까요?
Compare 200 years on 12 islands in two climates. Can stored food and help from neighbours keep a camp alive through a shortage? Follow the wolf packs, too.|Сравните 200 лет жизни на 12 островах в двух климатах. Помогут ли запасы и поддержка соседей пережить голод? Проследите и за судьбой волчьих стай.|对比两种气候下 200 年间 12 座岛屿上的变化。储粮和邻居的帮助能让营地渡过饥荒吗？再看看狼群的命运如何。|두 가지 기후에서 200년 동안 12개 섬에 어떤 변화가 생기는지 비교해 보세요. 비축한 식량과 이웃의 도움으로 기근을 견딜 수 있을까요? 늑대 무리의 운명도 살펴보세요.
Sleep and recovery|Сон и восстановление|睡眠与恢复|수면과 회복
Who keeps a camp together?|Кто удерживает стоянку от распада?|谁让营地保持团结？|누가 야영지를 하나로 모을까요?
Compare 50 years of visits, camp mergers and leadership under three sets of rules on the same twelve islands.|Сравните, как за 50 лет на одних и тех же 12 островах при трёх наборах правил люди ходили в гости, объединяли стоянки и выбирали лидеров.|比较相同的十二座岛屿在三套规则下五十年间的互访、营地合并与领袖更替。|같은 열두 섬에서 세 가지 규칙에 따라 50년간 이어진 방문, 야영지 합류, 지도자 교체를 비교해 보세요.
Can cooperation prevent famine?|Может ли взаимопомощь предотвратить голод?|合作能防止饥荒吗？|협력으로 기근을 막을 수 있을까요?
Explore 200 years on twelve paired islands with new rules for food, movement and care.|Сравните 200 лет на двенадцати парах островов с новыми правилами добычи пищи, переездов и опеки.|在十二对岛屿上比较食物、迁移和照护新规则下的两百年。|열두 쌍의 섬에서 식량 조달, 이주, 돌봄 규칙을 바꾼 200년을 비교하세요.
Who makes it through winter?|Кто переживёт зиму?|谁能熬过寒冬？|누가 겨울을 이겨낼까요?
Compare survival by age, births and the cost of feeding families on twelve islands.|Сравните выживаемость по возрастам, число рождений и затраты на питание семей на двенадцати островах.|比较十二座岛上各年龄层的生存情况、出生人数和家庭食物成本。|열두 섬의 연령별 생존율, 출생 수와 가족 부양 비용을 비교하세요.
What happens when the hunters leave?|Что происходит, когда охотники уходят?|猎人离开后会发生什么？|사냥꾼들이 떠나면 어떻게 될까요?
Compare ten years on twelve islands with people, without people and without either people or wolves.|Сравните 12 островов за десять лет. Что изменится, если убрать сначала людей, а затем и волков?|比较十二座岛屿在有人类、无人类以及无人类也无狼的情况下十年间的变化。|사람이 있는 섬, 사람이 없는 섬, 사람과 늑대가 모두 없는 섬에서 10년 동안 일어난 변화를 비교하세요.
How much food lasts through winter?|Сколько еды хватает на зиму?|过冬需要多少食物？|겨울을 나려면 식량이 얼마나 필요할까요?
Follow twelve islands for ten years. Compare diets, food stores and the fate of wolf packs.|Десять лет на двенадцати островах. Сравните рацион, запасы еды и судьбы волчьих стай.|观察十二座岛屿的十年变化，比较饮食、食物储备和狼群的命运。|열두 섬의 10년을 따라가며 식단과 식량 비축량, 늑대 무리의 운명을 비교하세요.
Who survives winter?|Кто переживёт зиму?|谁能熬过冬天？|누가 겨울을 이겨낼까요?
Trace herd losses, food deliveries and wolf families. Test the cost of digging separately over ten years.|Проследите за потерями стад, доставкой пищи и волчьими семьями. Отдельно проверьте затраты на копание за десять лет.|追踪兽群损失、食物运送和狼群家庭，单独检验十年间挖掘的能量消耗。|초식동물의 감소, 식량 운반과 늑대 가족을 살펴보세요. 10년간 땅을 파는 데 드는 에너지도 따로 확인해 보세요.
Hunting pressure|Охотничья нагрузка|狩猎压力|사냥 압력
What happens when hunters lose sight of their prey? Track herd memory, changing diets, wolf packs and human survival on twelve islands.|Что происходит, когда охотники теряют добычу из виду? Сравните память стад, смену рациона, судьбу волчьих стай и выживаемость людей на двенадцати островах.|当猎人看不到猎物时会发生什么？在十二座岛上观察兽群记忆、饮食变化、狼群和人类的生存情况。|사냥꾼이 사냥감을 놓치면 어떻게 될까요? 열두 섬에서 무리의 기억, 식단 변화, 늑대 무리와 사람들의 생존을 살펴보세요.
Compare hunting grounds|Сравнить охотничьи угодья|比较猎场|사냥터 비교
Herds and habitat|Стада и среда обитания|兽群与栖息地|동물 무리와 서식지
Follow the herds|Проследить за стадами|追踪兽群|무리 따라가기
Can a herd replace what hunters take? Compare births, migration, plant harvests, drying and competition with wolves.|Успевают ли стада восстановиться после охоты? Сравните рождаемость, миграции, сбор растений, сушку мяса и конкуренцию с волками.|兽群能弥补狩猎造成的损失吗？比较出生、迁徙、植物采集、肉类风干以及与狼群的竞争。|사냥으로 줄어든 개체 수가 회복될까요? 출생, 이동, 식물 채집, 고기 건조와 늑대와의 경쟁을 비교해 보세요.
From hunt to hearth|От охоты до очага|从狩猎到炉火|사냥에서 화덕까지
Trace the food|Проследить путь еды|追踪食物|식량 경로 보기
How much of a kill reaches a meal? Follow the meat, compare wolf hunts and see when help arrives from another camp.|Сколько мяса удаётся съесть после охоты? Проследите путь добычи, сравните охоту волков и узнайте, когда придёт помощь от соседей.|猎物有多少能成为食物？追踪肉的去向，比较狼群的捕猎情况，看看邻近营地的援助何时到达。|사냥한 고기를 얼마나 먹을 수 있을까요? 고기의 이동 경로를 추적하고 늑대의 사냥을 비교하며 이웃 야영지의 도움이 언제 도착하는지 살펴보세요.
Island food webs|Пищевые сети островов|岛屿食物网|섬의 먹이 그물
Can people and wolves share a herd without exhausting it? Compare food storage, calf survival and hunting on twelve islands.|Могут ли люди и волки охотиться на одно стадо, сохраняя его численность? Сравните хранение пищи, выживаемость оленят и охоту на двенадцати островах.|人类和狼能否捕猎同一鹿群而不使其枯竭？比较十二个岛屿上的食物储存、幼鹿存活率和狩猎情况。|사람과 늑대가 같은 사슴 무리를 사냥하면서도 개체 수를 유지할 수 있을까요? 열두 섬의 식량 저장, 새끼 사슴 생존율과 사냥을 비교해 보세요.
Explore food webs|Изучить пищевые сети|探索食物网|먹이 그물 살펴보기
Food and survival|Пища и выживание|食物与生存|식량과 생존
Which changes help a camp survive? Compare wolf travel, hunting, fishing, food stores and childcare across twelve islands.|Какие изменения помогают стоянке выжить? Сравните перемещения волков, охоту, рыбалку, запасы и заботу о детях на двенадцати островах.|哪些变化能帮助营地生存？比较十二个岛上的狼群移动、狩猎、捕鱼、食物储备和育儿。|어떤 변화가 야영지의 생존에 도움이 될까요? 열두 섬의 늑대 이동, 사냥, 낚시, 식량 비축과 돌봄을 비교해 보세요.
Sharing a valley|Одна долина|共享山谷|함께 사는 계곡
What happens when people stop hunting deer? Compare milk supply, wolf movements and shared fishing traps across twelve islands.|Что будет, если люди перестанут охотиться на оленей? Сравните доступность молока, перемещения волков и общие рыболовные ловушки на двенадцати островах.|如果人们停止猎鹿，会发生什么？比较十二个岛上的母乳供应、狼群移动和共用捕鱼陷阱。|사람들이 사슴 사냥을 멈추면 어떻게 될까요? 열두 섬의 모유 공급, 늑대의 이동, 공동 어살을 비교해 보세요.
Explore the valley|Изучить долину|探索山谷|계곡 탐색
Families on the move|Семьи в пути|迁徙中的家庭|이동하는 가족들
Can a family reach food in time? Follow children, deer herds, wolves and fishing crews on twelve islands.|Успеет ли семья добраться до еды? Проследите за детьми, стадами оленей, волками и рыбаками на двенадцати островах.|一家人能及时找到食物吗？追踪十二座岛屿上的孩子、鹿群、狼和捕鱼队。|가족들은 제때 먹거리를 찾을 수 있을까요? 열두 섬의 아이들과 사슴 무리, 늑대, 어부들을 관찰하세요.
Compare family journeys|Сравнить переходы семей|比较家庭迁徙|가족의 여정 비교
Who gets the next meal?|Кому достанется еда?|谁能吃到下一餐？|다음 끼니는 누구에게 돌아갈까요?
Follow deer, wolves and families for ten years. Compare hunting, camp avoidance and access to carcasses one at a time.|Проследите за оленями, волками и семьями за десять лет. По отдельности оцените влияние охоты, обхода стоянок и доступа к тушам.|追踪鹿群、狼群和家庭十年的变化。分别比较狩猎、避开营地和获取猎物尸体的影响。|10년간 사슴과 늑대, 가족들을 관찰하세요. 사냥, 야영지 회피, 사체 접근의 영향을 하나씩 비교하세요.
Explore shared hunting grounds|Изучить общие угодья|探索共享猎场|공동 사냥터 살펴보기
Explore winter survival|Изучить зимовку|探索越冬情况|겨울 생존 살펴보기
What does a meal cost?|Сколько стоит добыть еду?|一餐需要付出多少代价？|한 끼를 구하는 데 드는 비용은?
Compare digging time, hunting, fishing and child care. Track the spring birth pulse and the prey wolves can reach.|Сравните затраты на добычу корней, охоту, рыбалку и уход за детьми. Проследите за весенним рождением поросят и доступностью добычи для волков.|比较挖掘、狩猎、捕鱼和育儿的投入，追踪春季幼崽出生高峰和狼可捕获的猎物。|뿌리 채집, 사냥, 낚시와 육아를 비교하고 봄철 새끼 출생과 늑대의 먹이 접근성을 살펴보세요.
Compare food returns|Сравнить отдачу от добычи пищи|比较觅食回报|채집 수익 비교
Who can reach the food?|Кому доступна еда?|谁能获得食物？|누가 먹을 것을 구할 수 있을까요?
Follow fish, game, milk and gifts between camps. Compare wolf packs in good months and during their final month.|Посмотрите, кому достаются рыба, дичь, молоко и помощь соседей. Сравните удачные месяцы волчьих стай с последним месяцем их жизни.|追踪鱼、猎物、母乳和营地之间的馈赠。比较狼群收获丰厚的月份与最后一个月。|물고기, 사냥감, 모유와 야영지 간의 나눔을 살펴보세요. 늑대 무리가 풍족했던 달과 마지막 달을 비교하세요.
Explore food access|Исследовать доступ к пище|探索食物获取|식량 접근성 살펴보기
Why did this camp go hungry?|Почему эта стоянка голодала?|这个营地为何挨饿？|이 야영지는 왜 굶주렸을까요?
Inspect the last 30 days of each hunger death. Compare food, work and wildlife across twelve islands.|Изучите последние 30 дней жизни каждого погибшего от голода. Сравните запасы, труд и животных на двенадцати островах.|查看每位饿死者最后30天的记录，比较十二座岛上的食物、劳动和野生动物。|아사자마다 마지막 30일의 기록을 살펴보고 열두 섬의 식량, 노동, 야생 동물을 비교하세요.
Open the casebook|Открыть журнал наблюдений|打开观察记录|관찰 일지 열기
Compare winter diets|Сравнить зимний рацион|比较冬季饮食|겨울 식단 비교
Explore river food and hunting|Изучить рыбалку и охоту|探索捕鱼与狩猎|낚시와 사냥 살펴보기
Can a camp save too much food?|Может ли стоянка запасти слишком много еды?|营地会储存过多食物吗？|야영지에 식량을 너무 많이 비축할 수도 있을까요?
Track food from the river and forest to the cache. See what people eat, what spoils and when families move.|Проследите путь еды от реки и леса до тайника. Узнайте, что люди едят, что портится и когда семьи переезжают.|追踪食物从河流和森林到储藏点的旅程。了解人们吃什么、什么食物会腐坏，以及家庭何时迁移。|강과 숲에서 저장소까지 식량의 이동을 따라가세요. 사람들이 무엇을 먹고, 어떤 음식이 상하며, 가족들이 언제 이동하는지 살펴보세요.
Follow the food|Проследить путь еды|追踪食物|식량 추적하기
Explore the lean years|Изучить голодные годы|探索饥荒年代|식량 부족기 살펴보기
Where did the food go?|Куда делась еда?|食物去哪儿了？|식량은 어디로 갔을까요?
Follow the last 30 days of a life and compare how twelve islands weathered 200 winters.|Проследите за последними 30 днями жизни человека и сравните, как 12 островов пережили 200 зим.|回顾一个人生命的最后30天，比较十二座岛屿如何度过200个冬天。|한 사람의 마지막 30일을 살펴보고 열두 섬이 200번의 겨울을 어떻게 보냈는지 비교하세요.
Investigate hunger|Разобрать причины голода|调查饥饿原因|굶주림 원인 살펴보기
Compare the camps|Сравнить стоянки|比较营地|야영지 비교
How far can a camp reach?|Как далеко можно уйти от стоянки?|营地的活动范围有多大？|야영지에서 얼마나 멀리 갈 수 있을까요?
Track seasonal moves along three rivers and compare hunger on twelve islands at two scales over 200 years.|Проследите сезонные переселения у трёх рек и сравните голод на двенадцати островах разного масштаба за 200 лет.|追踪三条河流沿岸的季节性迁移，比较十二座岛屿在两种面积下两百年间的饥荒情况。|세 강을 따라 계절별 이동을 살펴보고 열두 섬의 면적을 달리해 200년 동안의 기아를 비교하세요.
Migration map|Карта переселений|迁移地图|이동 지도
Methods and findings|Методика и результаты|方法与结果|연구 방법 및 결과
Camp study|Исследование стоянок|营地研究|야영지 연구
Would you risk the hunt?|Вы бы рискнули пойти на охоту?|你会冒险狩猎吗？|위험을 무릅쓰고 사냥하시겠어요?
Watch two encounters with wild boar. Compare each decision with and without advice, then follow twelve islands for 200 years.|Две встречи с кабаном. Сравните решения с подсказкой и без неё, а затем проследите за жизнью 12 островов на протяжении 200 лет.|观察两次与野猪的遭遇。比较有无建议时的决定，再看看十二座岛屿在两百年间的变化。|멧돼지와 마주친 두 사람을 지켜보세요. 조언이 있을 때와 없을 때의 선택을 비교하고 열두 섬의 200년을 살펴보세요.
Explore the field study|Открыть исследование|查看研究|연구 살펴보기
Follow Yari|Следить за Яри|跟随雅里|야리 따라가기
Follow Unkas|Следить за Ункасом|跟随翁卡斯|운카스 따라가기
Can knowledge survive its makers?|Переживут ли знания своих создателей?|知识能在创造者离世后延续吗？|지식은 창안자가 세상을 떠난 뒤에도 남을까요?
Compare 200 years on 12 islands with earlier rules, adaptive culture and Gemini Decision 2.|Сравните 200 лет на 12 островах по прежним правилам, с развитием культуры и с Gemini Decision 2.|比较12个岛屿在原有规则、适应性文化和 Gemini Decision 2 下的200年历程。|12개 섬에서 기존 규칙, 적응하는 문화, Gemini Decision 2로 진행한 200년을 비교하세요.
Compare generations|Сравнить поколения|比较世代|세대 비교
Evidence and assumptions|Данные и допущения|证据与假设|근거와 가정
Compare survival|Сравнить выживаемость|比较生存情况|생존 양상 비교
Follow Kiran to the river|С Кираном к реке|跟随基兰前往河边|키란을 따라 강으로
Energy reserves|Запасы энергии в организме|体内能量储备|체내 에너지 비축량
Trips to food caches|Походы за припасами|取回储粮|비축 식량 회수
Predicting shortages|Прогноз нехватки еды|预测食物短缺|식량 부족 예측
Sharing food and joining camps|Взаимопомощь и объединение стоянок|食物共享与营地合并|식량 나눔과 야영지 통합
Wolf survival|Выживание волков|狼的生存|늑대의 생존
Why packs disappear|Почему исчезают стаи|狼群为何消失|늑대 무리가 사라지는 이유
Can a camp remember its way through a lean season?|Поможет ли память стоянки пережить голодный сезон?|营地的记忆能帮助人们熬过缺粮季吗？|야영지의 기억이 식량 부족기를 넘기는 데 도움이 될까요?
Follow 12 islands for 200 years in two climates. See how gathering trips, shared knowledge, protected patches and food storage change survival.|На 12 островах в двух климатах за 200 лет сравните, как сбор пищи, обмен знаниями, резервные участки и запасы влияют на выживание.|观察两种气候下 12 座岛屿的 200 年历程。看看采集、知识共享、预留采集地和食物储藏如何影响生存。|두 기후에서 12개 섬의 200년을 살펴보세요. 채집과 지식 공유, 채집지 보존과 식량 저장이 생존에 미치는 영향을 비교하세요.
Compare climates|Сравнить климатические условия|比较气候|기후 비교
Seasonal knowledge|Знания о сезонах|季节知识|계절 지식
Food storage|Хранение пищи|食物储藏|식량 저장
Climate scenarios|Климатические сценарии|气候情景|기후 시나리오
Can small prey sustain a wolf pack?|Может ли мелкая добыча прокормить волчью стаю?|小型猎物能养活一个狼群吗？|작은 사냥감으로 늑대 무리가 살아갈 수 있을까요?
Explore 12 islands over 200 years. Track what pups catch and see how seasonal food and new arrivals affect the camps.|Проследите за жизнью 12 островов на протяжении 200 лет. Узнайте, что ловят волчата и как сезонная пища и появление новых жителей влияют на стоянки.|观察 12 座岛屿 200 年间的变化。看看幼狼捕获了哪些猎物，以及季节性食物和新成员如何影响营地。|12개 섬의 200년을 살펴보세요. 새끼 늑대가 무엇을 사냥하고 계절별 먹거리와 새 주민이 야영지에 어떤 영향을 미치는지 확인하세요.
Compare 12 islands|Сравнить 12 островов|比较 12 座岛屿|섬 12곳 비교
Hunting and small prey|Охота и мелкая добыча|狩猎与小型猎物|사냥과 작은 사냥감
Herd recovery|Восстановление стад|兽群恢复|초식동물 개체 수 회복
Seasonal foods|Сезонная пища|季节性食物|계절별 먹거리
Camp networks|Связи между стоянками|营地间的联系|야영지 간 교류
How long can two wolf packs survive?|Как долго продержатся две волчьи стаи?|两个狼群能存活多久？|늑대 두 무리는 얼마나 오래 살아남을까?
Follow two islands for 200 years of 365 days each. Compare changes to wolf behaviour and seasonal camp moves, separately and together.|Наблюдайте за двумя островами в течение 200 лет по 365 дней. Сравните, как влияют поведение волков и сезонные переходы людей по отдельности и вместе.|在两个岛屿上观察 200 年，每年 365 天。比较狼群行为和营地季节性迁移各自及共同的影响。|한 해 365일, 200년 동안 두 섬을 관찰하세요. 늑대의 행동과 계절별 야영지 이동이 각각 어떤 영향을 주는지, 함께 바꾸면 어떻게 되는지 비교해 보세요.
Compare four scenarios|Сравнить четыре сценария|比较四种情景|네 가지 시나리오 비교
Wolf studies|Исследования о волках|狼群研究|늑대 연구
Camp mobility studies|Исследования о перемещениях стоянок|营地迁移研究|야영지 이동 연구
Follow the herd or move the camp?|Пойти за стадом или перенести стоянку?|跟踪兽群还是迁移营地？|동물 무리를 따라갈까, 야영지를 옮길까?
Two islands, six starting camps each. Compare hunting parties and whole families on the move, with crystals on and off.|Два острова, на каждом по шесть стоянок. Сравните вылазки охотников и переходы целых семей с кристаллами и без них.|两座岛屿，起初各有六处营地。对比启用和关闭水晶时，猎队外出和举家迁移的结果。|두 섬에 각각 여섯 야영지가 있어요. 수정을 켜고 끄면서 사냥꾼만 떠날 때와 온 가족이 이주할 때를 비교해 보세요.
Population over 200 short years|Численность за 200 коротких лет|200 个短年内的人口变化|짧은 해 200년 동안의 인구 변화
Three generations|Три поколения|三代同堂|삼대 가족
Parents and children|Родители и дети|父母与子女|부모와 자녀
Shared childcare|Общая забота о детях|共同育儿|공동 육아
Child meals and foster care|Детский паёк и опека|儿童口粮与寄养|어린이 식량과 위탁 돌봄
Original calorie model|Исходная модель калорий|原始热量模型|기존 열량 모델
Nursing and camp visits|Вскармливание и визиты между стоянками|哺乳与营地互访|수유와 야영지 교류
Camp visits and outside arrivals|Визиты и прибытие извне|营地互访与外来人口|야영지 교류와 외부 이주
Camp visits and shared travel food|Визиты и общий паёк в пути|营地互访与共享路粮|야영지 교류와 이동 식량 공유
Camp visits and packed child meals|Визиты и детский паёк в пути|营地互访与儿童路粮|야영지 교류와 어린이 이동 식량
Experimental rules include nursing up to age three. Only outside arrivals allow new people from beyond the island.|В экспериментальных вариантах кормление грудью длится до трёх лет. Только в варианте с прибытием извне на остров могут переселиться люди из других мест.|实验规则包含三岁前的哺乳。只有选择外来人口时，岛外居民才可迁入。|실험 규칙은 세 살까지 수유를 포함합니다. 외부 이주를 선택한 경우에만 섬 밖에서 사람들이 들어올 수 있습니다.
Methods|Методы|方法|방법
Data|Данные|数据|데이터
Field guide|Путеводитель|探索指南|탐험 안내
My worlds|Мои миры|我的世界|내 세계
Log in|Войти|登录|로그인
Join free|Регистрация|免费注册|무료 가입
EvoSim · Experimental model|EvoSim · Экспериментальная модель|EvoSim · 实验模型|EvoSim · 실험 모델
Privacy|Конфиденциальность|隐私|개인정보
Late Pleistocene · about 75,000 years ago|Поздний плейстоцен · около 75 000 лет назад|晚更新世 · 约 7.5 万年前|후기 플라이스토세 · 약 7만 5천 년 전
Simulating life|Симуляция жизни|模拟远古人类的|인류의 삶과 진화
and evolution|и эволюции|生活与演化|시뮬레이션
On a fictional island, 72 hunter-gatherers live in six camps. Homo sapiens and Neanderthals decide for themselves when to hunt, share food or move.|На вымышленном острове 72 жителя и шесть стоянок. Сапиенсы и неандертальцы сами решают, где охотиться и с кем делиться едой.|在一座虚构的岛屿上，72 名智人和尼安德特人分住在六个营地。他们自己决定何时狩猎、与谁分享食物、迁往何处。|가상의 섬에서 호모 사피엔스와 네안데르탈인 72명이 여섯 야영지에 살고 있어요. 언제 사냥하고 누구와 음식을 나누고 어디로 옮길지 스스로 결정해요.
Anthropology and ethnography in 3D|Антропология и этнография в 3D|用 3D 探索人类学与民族志|3D로 보는 인류학과 민족지
You control the camera and time. Follow a hunt or trace a trait across generations.|Вы управляете камерой и временем. Следите за охотой или за тем, как дети наследуют черты родителей.|你可以控制镜头和时间。跟随一次狩猎，或看看孩子从父母那里继承了哪些特征。|카메라와 시간은 여러분이 조절해요. 사냥을 따라가거나 아이들이 부모에게서 어떤 특성을 물려받는지 살펴보세요.
No sign-up needed|Без регистрации|无需注册即可观察|가입 없이 관찰하기
Optional game · control the weather|Игра · меняйте погоду|可选游戏模式 · 改变天气|선택형 게임 모드 · 날씨 바꾸기
What helps a camp survive?|Что помогает стоянке выжить?|什么能帮助营地延续下去？|야영지가 살아남으려면 무엇이 필요할까요?
Explore how food, family ties and shared skills shape survival over generations. Each run stays in the Stone Age. Watch now uses 365-day years and includes fictional minerals.|Узнайте, как запасы еды, родственные связи и передача навыков влияют на выживание охотников и собирателей. Все события происходят в каменном веке. В режиме «Смотреть» год длится 365 дней, а среди минералов есть вымышленные.|探索食物、亲属关系和技能传承如何影响世代生存。模拟始终处于石器时代。初始场景中每年有 365 天，部分矿物是虚构的。|식량과 친족 관계, 기술 전수가 여러 세대의 생존에 어떤 영향을 주는지 알아보세요. 시뮬레이션은 석기 시대 안에서 진행돼요. 첫 시나리오에서는 한 해가 365일이고 가상의 광물도 등장해요.
Explore the research|Изучить источники|查看研究文献|연구 자료 보기
Try a different starting point|Другие условия и сценарии|尝试不同的初始条件|다른 조건으로 시작하기
Watch now|Смотреть|立即观看|관찰하기
Play as Nature|Играть за Природу|扮演大自然|자연으로 플레이
Play as Nature · Choices stay in this browser when storage is available|Природа · Если браузер разрешает, решения сохраняются здесь|扮演大自然 · 如果浏览器允许，本次选择会保存在此浏览器中|자연으로 플레이 · 브라우저에서 저장을 허용하면 선택이 여기에 저장돼요
Play as Nature can save your game time and weather choices in this browser. Anyone using the same browser profile can resume the story. Clearing site data removes the bookmark.|В режиме «Природа» браузер может сохранить игровое время и ваши решения о погоде. Любой, кто пользуется этим профилем браузера, сможет продолжить историю. При очистке данных сайта закладка удалится.|“扮演大自然”模式可将游戏时间和天气选择保存在此浏览器中。使用同一浏览器配置文件的其他人也能继续这段故事。清除网站数据会删除此书签。|자연 모드에서는 게임 시간과 날씨에 대한 선택을 이 브라우저에 저장할 수 있어요. 같은 브라우저 프로필을 사용하는 사람은 누구나 이야기를 이어갈 수 있어요. 사이트 데이터를 지우면 북마크도 삭제돼요.
First words and inventions|Первые слова и изобретения|最初的词语和发明|첫 단어와 발명
Compare historical counts|Сверить с историческими данными|比较历史人口数据|역사적 인구 자료 비교
A century of inventions|Сто лет изобретений|百年发明史|발명의 한 세기
Guest trial|Гостевая игра|访客试玩|게스트 체험
Fate · 10 crystals|Судьба · 10 кристаллов|命运 · 10 颗水晶|운명 · 수정 10개
Choose who to protect. Leaving or reloading resets your progress and crystals.|Решите, кого защитить. При выходе или перезагрузке страницы прогресс и кристаллы сбрасываются.|选择你要保护的人。离开或刷新页面会重置进度和水晶。|보호할 사람을 선택하세요. 나가거나 새로고침하면 진행 상황과 수정이 초기화됩니다.
Race to dusk · vs bot|До заката · против бота|日落竞赛 · 对战机器人|일몰 경주 · 봇 대결
Set up a world|Создать мир|设置世界|세계 설정
Explore in 3D|Открыть в 3D|探索 3D 世界|3D로 탐험
Three rivers|Три реки|三条河|세 강
High range|Горный хребет|高山|높은 산맥
Deep inlets|Глубокие заливы|深湾|깊은 만
Observe|Наблюдайте|观察|관찰
Follow a family|История семьи|跟随一个家庭|가족 이야기
Predict what happens after someone joins a different camp.|Предскажите, что произойдёт при переходе человека в другую группу.|预测一个人加入另一个营地后会发生什么。|다른 야영지로 옮긴 사람에게 무슨 일이 일어날지 예상해 보세요.
Compete|Соревнуйтесь|竞赛|경쟁
Face a bot|Матч с ботом|挑战机器人|봇과 대결
Same weather, same population budget. Choose your starting groups.|При одинаковой погоде и численности выберите состав групп.|天气和总人数相同。自行安排初始分组。|날씨와 총인원은 같습니다. 초기 집단을 구성해 보세요.
Investigate|Исследуйте|研究|연구
Check the evidence|Проверьте данные|核对证据|근거 확인
Compare runs and look for the cost of survival in the island records.|Сравните результаты прогонов и узнайте, чего стоило выживание на острове.|比较多次模拟，从岛屿记录中了解生存的代价。|실행 결과를 비교하고 섬의 기록에서 생존의 대가를 찾아보세요.
Follow a wolf pack, trace a family or see how a greeting spreads.|Проследите за волчьей стаей, изучите родословную или узнайте, как передаётся приветствие.|观察狼群追猎，追溯家族，或了解第一声问候。|늑대 무리의 추격을 보고 가족의 뿌리와 첫인사를 찾아보세요.
Try the quiz. Pick an answer, watch in 3D and come back to check. You spend nothing and the scene plays out on its own.|Мини-викторина. Выберите ответ, посмотрите сцену в 3D и вернитесь, чтобы проверить догадку. Вы ничего не тратите и не влияете на события.|来做个小测验吧。选好答案，观看 3D 场景，再回来核对。答题不消耗任何资源，也不会改变结果。|퀴즈를 풀어 보세요. 답을 고른 뒤 3D 장면을 보고 돌아와 정답을 확인하세요. 답을 골라도 자원이 줄거나 결과가 달라지지 않아요.
Explored|Проверено|已核对|확인한 답
Open in 3D|Открыть в 3D|打开 3D 场景|3D로 보기
← Field guide|← Путеводитель|← 探索指南|← 탐험 안내
Check answer|Проверить|核对答案|정답 확인
Try again|Ещё раз|再试一次|다시 풀기
Correct!|Верно!|答对了！|맞았어요!
A surprise!|А вот и сюрприз!|没想到吧！|뜻밖의 결과네요!
Island or history?|Что известно из истории?|模拟与史实|시뮬레이션과 역사
These scenes use selected starting conditions. Other worlds can turn out differently.|Для этих сцен мы подобрали начальные условия. В других мирах события могут сложиться иначе.|这些场景使用特定的初始条件。其他世界的结果可能不同。|각 장면에는 미리 고른 초기 조건을 사용했습니다. 다른 세계에서는 결과가 달라질 수 있어요.
Whose camp? Whose ancestors?|Чья стоянка? Чьи предки?|谁的营地？谁的祖先？|누구의 야영지, 누구의 조상일까요?
A traveler joins another camp. What changes on the day he moves?|Путник переходит в соседнюю группу. Что изменится в день переезда?|一位旅人加入了另一个营地。搬家当天，什么发生了变化？|한 여행자가 다른 무리에 합류합니다. 옮긴 날 무엇이 바뀔까요?
His ancestors|Его предки|他的祖先|조상
His home|Место жительства|他的住处|사는 곳
His home changes. Follow him until a child is born and compare the two parents’ origins.|Меняется место жительства. Дождитесь рождения ребёнка и сравните происхождение родителей.|变的是住处。跟随他直到孩子出生，再比较双亲的出身。|사는 곳이 바뀝니다. 아이가 태어날 때까지 지켜보고 부모의 뿌리를 비교해 보세요.
Follow the traveler, then look for his child.|Проследите за путником, затем найдите его ребёнка.|跟随旅人，再寻找他的孩子。|여행자를 따라간 뒤 그의 아이를 찾아보세요.
The final sprint|Последний рывок|最后冲刺|마지막 질주
The pack closes in on an Alpine ibex. Who wins this chase?|Стая настигает горного козла. Кто победит в этой погоне?|狼群逼近一只阿尔卑斯北山羊。谁会赢？|늑대 무리가 알프스산양을 뒤쫓습니다. 누가 이길까요?
The ibex|Горный козёл|北山羊|산양
The wolves|Волки|狼群|늑대 무리
The ibex escapes. Even a failed hunt costs energy. Choose “Next chase” to follow another hunt.|Козёл ускользнул. Даже неудачная охота требует энергии. Нажмите «Следующая погоня», чтобы увидеть другую охоту.|北山羊逃脱了。即使捕猎失败也会消耗能量。选择“下一次追猎”观看另一场捕猎。|아이벡스가 탈출했어요. 사냥에 실패해도 에너지는 소모됩니다. “다음 추격”을 눌러 다른 사냥을 지켜보세요.
Watch the gap between the wolf and the ibex until the scene pauses.|Следите за расстоянием между волком и козлом до паузы.|观察狼和北山羊之间的距离，直到画面暂停。|화면이 멈출 때까지 늑대와 아이벡스 사이의 거리를 지켜보세요.
Did you say “to”?|Ты сказал «to»?|你说的是“to”吗？|방금 “to”라고 했어?
Tar uses “to” for prey. When he recognizes Erma’s call, how many people in camp know the signal?|У Тара звук «to» означает добычу. Сколько человек на стоянке уже знают этот сигнал, когда Тар узнаёт его в голосе Эрмы?|Tar 用“to”指代猎物。等他听懂 Erma 的呼声时，营地里有几个人会用这个信号？|Tar는 사냥감을 가리킬 때 “to”라는 소리를 내요. Tar가 Erma의 외침을 알아들을 때쯤 야영지에서 이 신호를 아는 사람은 몇 명일까요?
Two|Двое|两人|두 명
Four|Четверо|四人|네 명
Tar and Dala use it first. Veya learns it from Dala. Erma makes four.|Сначала сигнал знают Тар и Дала. Вея учится у Далы. Вместе с Эрмой их уже четверо.|最先使用这个信号的是 Tar 和 Dala。Veya 跟 Dala 学会了，再加上 Erma，正好四人。|처음에는 Tar와 Dala가 이 신호를 써요. Veya가 Dala에게 배우고 Erma까지 합류하면 모두 네 명이에요.
Choose “Next event” twice. Count the speakers at each stop.|Дважды нажмите «Дальше». На каждой остановке считайте, сколько человек знают сигнал.|点两次“下一件事”，每次停下时数一数有几个人会用这个信号。|“다음 사건”을 두 번 눌러 보세요. 장면이 멈출 때마다 이 신호를 쓰는 사람 수를 세어 보세요.
The sixth branch|Шестая ветка|第六根树枝|여섯 번째 나뭇가지
Oya can tie six branches together with bark cord. How many does she collect the first time she uses it?|Шнуром из коры Оя может связать шесть веток. Сколько она соберёт, когда впервые воспользуется шнуром?|Oya 可以用树皮绳捆起六根树枝。第一次用这条绳子时，她收集了几根？|Oya는 나무껍질 끈으로 나뭇가지 여섯 개를 묶을 수 있어요. 처음 이 끈을 쓸 때 나뭇가지를 몇 개나 모을까요?
One branch|Одну|一根|한 개
Six branches|Шесть|六根|여섯 개
Just one. The cord increases carrying capacity from five to six. It cannot make more wood.|Всего одну. С верёвкой можно унести шесть веток вместо пяти, но самих веток больше не стало.|只有一根。绳子让携带上限从五根变成六根，却不能凭空变出树枝。|하나뿐이에요. 밧줄 덕분에 다섯 개 대신 여섯 개를 들 수 있지만 나뭇가지가 늘어나지는 않아요.
Compare carrying capacity with the actual load.|Сравните, сколько можно унести и сколько удалось собрать.|比较携带上限和实际采集量。|운반 한도와 실제로 모은 양을 비교하세요.
Losa is Shamar’s grandmother. Which parent links them in the family tree?|Лоса — бабушка Шамара. Через кого из родителей проходит эта ветвь родословной?|Losa 是 Shamar 的祖母或外祖母。家谱中哪位家长把两人连在一起？|Losa는 Shamar의 할머니입니다. 가계도에서 두 사람을 잇는 부모는 누구일까요?
Veya|Вея|Veya|Veya
Tar|Тар|Tar|Tar
Follow Shamar to Veya, then to Losa. Switch to the camp view and look for Veya’s sibling.|От Шамара ветка ведёт к Вее, затем к Лосе. Откройте дерево стоянки и найдите ещё одного ребёнка Лосы.|从 Shamar 经 Veya 到 Losa。切换到营地视图，找找 Veya 的兄弟姐妹。|Shamar에서 Veya를 거쳐 Losa로 이어집니다. 야영지 보기에서 Veya의 형제자매를 찾아보세요.
Trace two links up from Shamar to Losa.|Пройдите две связи вверх от Шамара к Лосе.|从 Shamar 向上找两代，找到 Losa。|Shamar에서 두 세대를 거슬러 올라가 Losa를 찾으세요.
Dinner before dark|Ужин до темноты|天黑前的晚餐|해 지기 전 저녁거리
Your runner has a full load of fish. When does your team score?|Ваш участник набрал полную корзину рыбы. Когда команда получит очки?|你的队员装满了一筐鱼。什么时候队伍才能得分？|선수가 물고기를 가득 담았습니다. 언제 팀에 점수가 들어올까요?
At the river|У реки|在河边|강가에서
At the store|У хранилища|送进仓库时|저장소에서
Only food delivered and kept counts. A lighter load close to camp can beat a big catch far away.|Очки дают только за еду, которая попала в запасы. Сосед с парой рыбок может обойти рыбака с полным уловом на дальнем берегу.|只有送达并存下的食物才计分。离营地近的小收获可能胜过远处的大丰收。|배달해서 저장한 식량만 점수가 됩니다. 가까운 곳에서 조금만 잡아도 먼 곳의 큰 수확을 이길 수 있어요.
Pick a camp and a runner. Watch the score at delivery.|Выберите стоянку и участника. Следите за счётом при доставке.|选择营地和队员。送达时留意比分。|야영지와 선수를 고르고 배달 순간의 점수를 확인하세요.
Field guide / First expedition|Путеводитель / Первая экспедиция|探索指南 / 第一次探险|탐험 안내 / 첫 탐험
Whose camp?|Чья стоянка?|谁的营地？|누구의 야영지일까요?
Whose ancestors?|Чьи предки?|谁的祖先？|누구의 조상일까요?
Imagine a traveler who moves to a neighboring group. Would moving change where their grandparents came from?|Человек переходит в соседнюю группу. Изменит ли это происхождение его бабушек и дедушек?|如果一个人搬到邻近群体，这会改变祖父母的出身吗？|이웃 집단으로 옮기면 조부모의 출신지도 달라질까요?
Open the 3D explorer. Select|Откройте 3D-мир. Выберите|打开 3D 探索器，选择|3D 탐험에서
Field lab|Полевую лабораторию|野外实验室|현장 실험실
in setup, or press|в настройках или нажмите|，或按|을 선택하거나
in a world.|во время игры.|进入实验。|키를 누르세요.
Predict the family's origins, then compare your guess with the family tree. The lesson uses a seed selected for these events.|Предскажите происхождение семьи и сверьтесь с родословной. Для урока подобрано зерно с такими событиями.|预测家庭的起源，然后与家谱对照。课程使用了能出现这些事件的种子。|가족의 기원을 예측하고 가계도와 대조하세요. 수업에는 해당 사건이 일어나는 시드를 골랐습니다.
Try another seed in your private workspace. Check whether every world follows the same path.|Попробуйте другое зерно в личном кабинете. Одинакова ли история во всех мирах?|在个人空间里尝试另一个种子，观察每个世界是否走上同一条路。|개인 공간에서 다른 시드를 사용해 보세요. 모든 세계가 같은 길을 따를까요?
One real child had a Neanderthal mother and a Denisovan father.|У одного из известных науке детей мать была неандерталкой, отец — денисовцем.|科学家发现，一个孩子的母亲是尼安德特人，父亲是丹尼索瓦人。|한 아이의 어머니는 네안데르탈인이고 아버지는 데니소바인이었습니다.
Read the study|Читать исследование|阅读研究|논문 읽기
. Our island is an imagined meeting place. The simulation cannot show where the child lived.|. На нашем острове встреча вымышлена. Модель не покажет, где жил этот ребёнок.|。我们的岛屿是假想的相遇地点，模拟无法确定孩子住在哪里。|. 이 섬은 가상의 만남 장소입니다. 시뮬레이션으로 실제 거주지를 알 수는 없습니다.
Open field lab in 3D|Перейти в лабораторию|打开 3D 实验室|3D 실험실 열기
More to try|Что ещё попробовать|更多探索|더 알아보기
Press|Нажмите|按|단축키
to change the pace,|для изменения скорости,|调整速度，按|속도 조절,
to inspect evolution or|для изучения эволюции или|查看演化，按|진화 관찰,
to compare two futures in Sandbox. In the Fate guest trial you start with 10 crystals. Earn more by completing goals and spend them on decisions without a preview. Leaving or reloading resets your progress and crystals.|для сравнения двух вариантов в песочнице. В гостевой игре «Судьба» вы начинаете с 10 кристаллов. Выполняйте задания, чтобы заработать ещё, и тратьте их на решения без предпросмотра. При выходе или перезагрузке страницы прогресс и кристаллы сбрасываются.|在沙盒中比较两种未来。在「命运」访客试玩中，你开始时有 10 颗水晶。完成目标可以获得更多水晶，消耗水晶就能做出无法预览后果的决定。离开或刷新页面会重置进度和水晶。|샌드박스에서 두 미래를 비교합니다. 운명 게스트 체험에서는 수정 10개로 시작합니다. 목표를 달성해 수정을 더 얻고 결과를 미리 볼 수 없는 결정에 사용하세요. 나가거나 새로고침하면 진행 상황과 수정이 초기화됩니다.
EvoSim / Methods & data|EvoSim / Методы и данные|EvoSim / 方法与数据|EvoSim / 방법과 데이터
Test the|Проверьте|检验|모델을
model.|модель.|模型。|검증하세요.
EvoSim simulates the life and evolution of Late Pleistocene hunter-gatherers. Explore the evidence behind the model and compare how different starting conditions affect survival.|EvoSim моделирует жизнь и эволюцию охотников и собирателей позднего плейстоцена. Изучите научные источники и сравните, как начальные условия влияют на выживание.|EvoSim 模拟晚更新世狩猎采集群体的生活与演化。查阅模型所依据的研究，比较不同初始条件对生存的影响。|EvoSim은 후기 플라이스토세 수렵 채집인의 삶과 진화를 시뮬레이션해요. 모델의 연구 근거를 살펴보고 초기 조건에 따라 생존이 어떻게 달라지는지 비교해 보세요.
Explore datasets|К данным|浏览数据集|데이터 보기
How it works|Как это работает|工作原理|작동 원리
Archive 01 / 50 model years|Архив 01 / 50 модельных лет|档案 01 / 50 模拟年|기록 01 / 모형 시간 50년
Population at year 50|Население через 50 лет|第 50 年人口|50년 후 인구
Control|Контроль|对照组|대조군
Field trial|Полевой опыт|实地试验|현장 실험
Read the field notes|Полевые записи|阅读实地记录|현장 기록 보기
Inheritance and growth|Наследование и рост|遗传与生长|유전과 성장
Resources and predators|Ресурсы и хищники|资源与捕食者|자원과 포식자
Island populations|Островные популяции|岛屿种群|섬의 개체군
Terrain and Earth data|Рельеф и данные о Земле|地形和地球数据|지형과 지구 데이터
Literature review|Обзор литературы|文献综述|문헌 검토
Calibration|Калибровка|校准|보정
Research archive / Downloads|Архив исследований / Загрузки|研究档案 / 下载|연구 기록 / 다운로드
Paired trials|Парные эксперименты|配对试验|짝지은 실험
Three seeds, each with a control and a field trial. The trial changes travel and carrying costs, feeding, pregnancy and soil depletion together. Both versions use matched weather within each pair.|Три зерна, в каждой паре контроль и опыт. В опыте вместе изменены затраты на движение и перенос грузов, питание, беременность и истощение почвы. Погода внутри пары совпадает.|三个种子各有一组对照和一组试验。试验同时改变行走和运输成本、喂养、妊娠及土壤消耗。每对试验天气相同。|세 시드마다 대조군과 실험군을 구성했습니다. 이동과 운반 비용, 급식, 임신, 토양 고갈을 함께 바꿨습니다. 각 쌍의 날씨는 동일합니다.
Trial|Опыт|试验|실험군
Δ people|Δ человек|人数变化|인구 차이
These are the final populations after 50 model years in an earlier ruleset. One pair cannot tell us which change mattered. The current model may give different results.|Показана численность через 50 лет в прежней модели. По одной паре нельзя выделить вклад каждого изменения. Текущая версия может дать другие результаты.|这是旧版规则下模拟 50 年后的人口。单组配对无法确定哪项变化起了作用。当前模型的结果可能不同。|이전 규칙으로 50년을 실행한 뒤의 인구입니다. 한 쌍만으로 각 변화의 영향을 구분할 수 없습니다. 현재 모델은 결과가 다를 수 있습니다.
Download trial data ↓ JSON|Данные опыта ↓ JSON|下载试验数据 ↓ JSON|실험 데이터 ↓ JSON
Who changes the food web?|Кто меняет пищевые связи?|谁改变了食物网？|누가 먹이 그물을 바꿀까요?
Compare species counts in a closed island simulation with and without people. Filter the annual records by seed and scenario. Which land animals decline even when there are no hunters?|Сравните численность видов на изолированном острове с людьми и без них. Отберите записи по зерну и сценарию. Какие животные исчезают даже без охотников?|比较封闭岛屿上有人和无人时的物种数量。按种子和场景筛选年度记录。即使没有猎人，哪些陆地动物也会减少？|사람이 있을 때와 없을 때 섬의 종별 개체 수를 비교하세요. 시드와 시나리오로 연간 자료를 골라 보세요. 사냥꾼이 없어도 줄어드는 동물은 무엇인가요?
Download island records ↓ CSV|Записи острова ↓ CSV|下载岛屿记录 ↓ CSV|섬 기록 ↓ CSV
Demography|Демография|人口学|인구학
Read the calibration notes before comparing survival rates across models.|Прочтите заметки о калибровке перед сравнением выживаемости.|比较不同模型的生存率前，请阅读校准说明。|생존율을 비교하기 전에 보정 기록을 읽으세요.
Download benchmarks ↓ JSON|Контрольные данные ↓ JSON|下载基准数据 ↓ JSON|기준 데이터 ↓ JSON
Model notes|Описание модели|模型说明|모델 설명
Inside a run|Как идёт симуляция|模拟过程|시뮬레이션 과정
Every hour each living person weighs options such as collecting water, resting or hunting. Decisions use local observations and changing needs. There is no language model in the loop.|Каждый час жители выбирают, идти ли за водой, отдохнуть или поохотиться. Они учитывают обстановку и свои потребности. Языковые модели не используются.|每小时，每个人都会权衡取水、休息或狩猎等选项。决策依据当地观察和不断变化的需求，无需语言模型。|매시간 사람들은 물 긷기, 휴식, 사냥 등을 고려합니다. 주변 상황과 변화하는 필요에 따라 결정하며 언어 모델을 사용하지 않습니다.
Repeat an experiment|Повторите эксперимент|重复实验|실험 반복
In|В разделе|在|다음에서
New world|Новый мир|新世界|새 세계
, choose Solo, seed 731, Three rivers, temperate climate and balanced resources. Keep all six groups at 12 and inventions off.|выберите одиночный режим, зерно 731, три реки, умеренный климат и средний запас ресурсов. Оставьте шесть групп по 12 человек и отключите изобретения.|选择单人模式、种子 731、三条河、温带气候和均衡资源。保留六组，每组 12 人，关闭发明。|에서 단독 연구, 시드 731, 세 강, 온대, 균형 자원을 선택하세요. 여섯 집단을 12명씩 두고 발명을 끄세요.
Run five years. A year is 365 days of 24 hourly decisions. Export the census and the checkpoint.|Запустите пять лет. В году 365 дней, по 24 решения в день. Скачайте перепись и сохранение.|运行五年。每年 365 天，每天按小时做 24 次决策。导出人口记录和检查点。|5년간 실행하세요. 1년은 365일이고 하루에 24번 결정합니다. 인구 기록과 저장 자료를 내보내세요.
Repeat in this model release with the same settings. Compare the rows. Now change one input and repeat across several seeds.|Повторите в этой версии с теми же настройками. Сравните строки. Затем измените один параметр и повторите с несколькими зёрнами.|在同版本中以相同设置重复，比较各行。再更改一个输入，并用多个种子重复。|동일한 버전과 설정으로 반복하고 행을 비교하세요. 입력값 하나를 바꾼 뒤 여러 시드로 반복하세요.
What is controlled?|Что фиксировано?|控制哪些条件？|통제 조건
Server worlds use matched weather, experimental demography and inheritance tracking. Inventions are optional. A bot picks founding groups once. Both sides simulate independently on the same terrain with the same weather sequence. Their later decisions can consume different random draws.|В серверных мирах совпадает погода, включены экспериментальная демография и отслеживание наследования. Изобретения можно включить отдельно. Бот задаёт состав групп один раз. Обе стороны действуют независимо на одинаковой местности. Позднее случайные события могут различаться.|服务器使用相同天气、实验人口模型和遗传追踪。发明可选。机器人只选择一次初始分组。双方在相同地形和天气序列下独立模拟，后续决策可能使用不同的随机数。|서버에서는 날씨를 일치시키고 실험적 인구 모형과 유전 추적을 사용합니다. 발명은 선택 사항입니다. 봇은 최초 집단만 정합니다. 지형과 날씨는 같지만 양측은 독립적으로 진행되어 이후의 난수는 달라질 수 있습니다.
Twenty-six trait scores summarize inherited variation. They are abstract model values. Group membership, ancestry and learned behavior are different quantities. Survival in a run cannot establish what happened in prehistory.|Наследственные различия описаны 26 условными показателями. Принадлежность к группе, происхождение и приобретённые навыки учитываются отдельно. По результату прогона нельзя восстановить доисторические события.|26 个抽象性状分数概括遗传差异。群体归属、祖先和习得行为各不相同。模拟中的生存结果不能证明史前发生了什么。|유전 변이를 26개의 추상적인 형질 점수로 나타냅니다. 소속 집단, 조상, 학습한 행동은 각각 다릅니다. 시뮬레이션만으로 선사 시대의 실제 사건을 알 수 없습니다.
Account information|Данные аккаунта|账号信息|계정 정보
What we keep|Что мы храним|我们保存什么|저장하는 정보
Use a nickname. Leave your real name, school, address and contact information out of names and titles. We do not ask for a birthday or email address.|Используйте псевдоним. Не указывайте настоящее имя, школу, адрес и контакты в названиях. Мы не запрашиваем дату рождения и почту.|请使用昵称。不要在名称中填写真实姓名、学校、地址或联系方式。我们不会询问生日或邮箱。|별명을 사용하세요. 이름과 제목에 실명, 학교, 주소, 연락처를 쓰지 마세요. 생일이나 이메일을 묻지 않습니다.
The service stores your handle, password verifier, session records and private simulations. One account works on both sites. Each site sets its own session cookie for up to seven days. The application uses network addresses in memory to limit traffic. Results stay private unless you share an export yourself.|Храним псевдоним, проверочный хеш пароля, сеансы и личные симуляции. Аккаунт действует на обоих сайтах. Каждый сайт сохраняет свой файл cookie до семи дней. Для ограничения запросов сетевые адреса временно хранятся в памяти. Результаты доступны только вам, пока вы сами не поделитесь файлом.|服务存储昵称、密码验证值、会话记录和私人模拟。一个账号可用于两个网站，各自的会话 Cookie 最长保留七天。应用会在内存中使用网络地址限制流量。除非您分享导出文件，否则结果仅供您查看。|별명, 비밀번호 검증값, 세션 기록 및 개인 시뮬레이션을 저장합니다. 한 계정으로 두 사이트를 이용하며 각각 최대 7일간 세션 쿠키를 보관합니다. 트래픽 제한을 위해 메모리에서 네트워크 주소를 사용합니다. 직접 파일을 공유하지 않으면 결과는 비공개입니다.
Delete a world from its page or delete your account and all associated worlds from account settings. This removes rows from the live database. Keep your passphrase safe. This version has no email recovery service.|Удалите мир на его странице или удалите аккаунт со всеми мирами в настройках. Записи удаляются из рабочей базы данных. Берегите пароль. Восстановление по почте пока недоступно.|在世界页面删除该世界，或在设置中删除账号和所有关联世界。记录将从当前数据库移除。请保管好密码，此版本不支持邮件找回。|세계 페이지에서 세계를 삭제하거나 계정 설정에서 계정과 모든 세계를 삭제할 수 있습니다. 운영 데이터베이스의 해당 행이 삭제됩니다. 이메일 복구를 지원하지 않으므로 비밀번호를 잘 보관하세요.
Account settings|Настройки аккаунта|账号设置|계정 설정
Back home|На главную|返回主页|홈으로
Home|На главную|主页|홈
EvoSim / Private workspace|EvoSim / Личный кабинет|EvoSim / 个人空间|EvoSim / 개인 공간
Join EvoSim|Регистрация|加入 EvoSim|EvoSim 가입
Welcome back|С возвращением|欢迎回来|다시 오신 것을 환영합니다
Handle|Псевдоним|昵称|별명
3–24 characters. Start with a letter. Use a nickname.|3–24 символа. Начните с латинской буквы. Используйте псевдоним.|3–24 个字符，以英文字母开头。请使用昵称。|영문자로 시작하는 3~24자의 별명을 쓰세요.
Passphrase|Пароль|密码|비밀번호
15–128 characters. Keep it safe. There is no email recovery.|15–128 символов. Сохраните пароль, восстановить его по почте не получится.|15–128 个字符。请妥善保管，无法通过邮件找回。|15~128자입니다. 이메일 복구가 불가능하므로 안전하게 보관하세요.
Create account|Создать аккаунт|创建账号|계정 만들기
Already registered?|Уже зарегистрированы?|已有账号？|이미 가입하셨나요?
New here?|Впервые здесь?|第一次来？|처음이신가요?
Use one account across both sites. Sign in on each domain.|Аккаунт общий для двух сайтов. Войдите на каждом из них.|两个网站共用一个账号，请分别登录。|하나의 계정으로 각 사이트에 따로 로그인하세요.
Your account|Ваш аккаунт|您的账号|내 계정
Log out|Выйти|退出登录|로그아웃
Change passphrase|Сменить пароль|更改密码|비밀번호 변경
Current passphrase|Текущий пароль|当前密码|현재 비밀번호
New passphrase|Новый пароль|新密码|새 비밀번호
Update and sign out other sessions|Обновить и завершить другие сеансы|更新并退出其他会话|변경하고 다른 세션 종료
Delete account|Удалить аккаунт|删除账号|계정 삭제
All your worlds, including runs in progress, will be deleted permanently.|Все миры, включая запущенные, будут удалены навсегда.|所有世界（包括运行中的世界）都将被永久删除。|실행 중인 세계를 포함해 모든 세계가 영구 삭제됩니다.
Confirm passphrase|Подтвердите пароль|确认密码|비밀번호 확인
Delete account and worlds|Удалить аккаунт и миры|删除账号及世界|계정과 세계 삭제
Delete your account and every world? This cannot be undone.|Удалить аккаунт и все миры? Отменить удаление нельзя.|删除账号和所有世界？此操作无法撤销。|계정과 모든 세계를 삭제할까요? 되돌릴 수 없습니다.
Setup|Настройка|设置|설정
Set the starting conditions|Начальные условия|设置初始条件|초기 조건 설정
The island|Остров|岛屿|섬
World name|Название мира|世界名称|세계 이름
Play mode|Режим|模式|모드
Terrain|Рельеф|地形|지형
Climate|Климат|气候|기후
Resources|Ресурсы|资源|자원
Duration|Длительность|时长|기간
Seed|Зерно|种子|시드
Founding camps|Число стоянок|初始营地|초기 야영지
Compare field studies and island diets|Сопоставить полевые данные и рацион островитян|比较实地研究与岛民饮食|현장 연구와 섬 식단 비교
Wolf travel (km)|Путь волков (км)|狼群行程（公里）|늑대 이동 거리(km)
Patch revisits|Возвраты к местам сбора|重新到访采集点|채집지 재방문
Empty or replaced patches|Истощённые или сменившиеся участки|耗尽或更替的采集点|고갈되거나 바뀐 채집지
Life across generations|Жизнь поколений|世代生活|세대를 잇는 삶
Alliances and refuge|Союзы и убежища|联盟与庇护|동맹과 피난처
Food between camps|Обмен между стоянками|营地间食物往来|야영지 간 식량 교환
Island survival|Выживание на острове|岛屿生存|섬에서 살아남기
Crystal dynasties|Династии магов|水晶家族|수정의 가문
Inherited sensitivity|Наследуемая чувствительность|遗传敏感性|유전되는 감수성
Wolf territories and prey|Волчьи угодья и добыча|狼群领地与猎物|늑대의 영역과 먹이
Solo hunting trips|Одиночные выходы на охоту|独自狩猎次数|단독 사냥 횟수
Returns to the pack|Возвращения в стаю|归队次数|무리 복귀 횟수
Deer and boar resettled|Олени и кабаны на новом месте|迁居的鹿和野猪|새 터에 정착한 사슴과 멧돼지
Herds and wolves|Стада и волки|兽群与狼|초식 동물 무리와 늑대
Warnings from neighbours|Тревога от соседей|同伴预警|동료의 경고
Returns to pastures|Возвраты на пастбища|重返牧场|방목지 재방문
Foraging routes|Маршруты добычи пищи|觅食路线|먹이 탐색 경로
Connected camps|Связи между стоянками|营地间联系|야영지 간 교류
Visits started|Походы в гости|出发拜访次数|방문 출발 횟수
Parents born in different camps|Рождения у родителей из разных стоянок|父母出生在不同营地的孩子|부모의 출생 야영지가 다른 아이
Wolf deaths from hunger|Волки, погибшие от голода|饿死的狼|굶어 죽은 늑대
Seasonal camps|Сезонные стоянки|季节性营地|계절 야영지
The first winter · 365 days|Первая зима · 365 дней|第一个冬天 · 365天|첫 겨울 · 365일
Each sample covers a quarter of a year.|Каждый срез охватывает четверть года.|每次采样涵盖四分之一年。|각 표본은 1년의 4분의 1에 해당합니다.
Foragers · 365 days|Собиратели · 365 дней|采集者 · 365天|채집인 · 365일
Foragers · Field data|Собиратели · Полевые данные|采集者 · 实地数据|채집인 · 현장 자료
Food and wolf packs|Еда и волчьи стаи|食物与狼群|먹거리와 늑대 무리
Explore 5,000 years of island life|5 000 лет жизни острова|探索岛上的五千年|섬의 5천 년 살펴보기
Track calories, camp diets and wolf territories|Учитывать килокалории, рационы стоянок и территории стай|追踪热量、营地饮食和狼群领地|열량, 야영지 식단 및 늑대 무리 영역 추적
Calories and territories|Килокалории и территории стай|热量和狼群领地|열량과 늑대 영역
Requests made|Просьбы о помощи|求助次数|요청 횟수
Gifts received|Получено даров|收到的赠礼|받은 선물
Barter|Обмен|以物易物|물물교환
Joint hunts|Совместные охоты|联合狩猎|공동 사냥
Guest stays|Временные переселения|临时迁居|임시 이주
Early mergers|Заблаговременные объединения|提前合并|조기 합류
Food from neighbors (kcal)|Еда от соседей (ккал)|邻居送来的食物（千卡）|이웃에게 받은 식량 (kcal)
Food in caches (kcal)|В тайниках (ккал)|储藏点食物（千卡）|비축 식량 (kcal)
Camp moves|Переезды стоянок|营地迁移次数|야영지 이동 횟수
Disputes defused|Споры без драки|化解的争端|중재한 분쟁
Stored food (kcal)|Запас пищи (ккал)|食物储备（千卡）|저장 식량 (kcal)
Plants eaten (kcal)|Съедено растений (ккал)|摄入植物（千卡）|식물 섭취량 (kcal)
Meat eaten (kcal)|Съедено мяса (ккал)|摄入肉类（千卡）|육류 섭취량 (kcal)
Fish eaten (kcal)|Съедено рыбы (ккал)|摄入鱼类（千卡）|생선 섭취량 (kcal)
Energy spent (kcal)|Расход энергии (ккал)|消耗能量（千卡）|에너지 소비량 (kcal)
Living wolves|Живые волки|存活的狼|생존한 늑대
Wolf patrols|Обходы территории|狼群巡逻次数|늑대 순찰 횟수
Retreats from rival scent|Отступления от чужих меток|因对手气味而撤退|다른 무리의 냄새로 인한 후퇴
Magic|Магия|魔法|마법
Magic on|Магия включена|魔法已开启|마법 켜짐
Magic off|Магия отключена|魔法已关闭|마법 꺼짐
Crystals store sunlight. Inherited sensitivity determines who can release sparks, light or heat.|Кристаллы запасают солнечную энергию. Врождённая чувствительность определяет, кто может получить искру, свет или тепло.|晶体储存太阳能。遗传的感应能力决定谁能释放火花、光或热。|결정은 햇빛을 저장합니다. 타고난 감응력에 따라 불꽃, 빛, 열을 끌어낼 수 있습니다.
Active crystal schools|Действующие школы магии|活跃水晶学派|활동 중인 수정 학파
Family successions|Преемственность в семье|家族传承|가문 승계
Crystal pulses|Разряды кристаллов|晶体放能次数|결정 방출 횟수
People with crystal skills|Знатоки кристаллов|掌握晶体技能的人|결정 기술 보유자
Mineral stock|Запас минерала|矿物储量|광물 매장량
Turn off magic for historical comparisons.|Для сравнения с историческими данными отключите магию.|与历史数据比较时，请关闭魔法。|역사 자료와 비교할 때는 마법을 끄세요.
Enable experimental inventions|Включить экспериментальные изобретения|启用实验性发明|실험적 발명 활성화
All worlds use experimental demography and inheritance tracking. Keep the seed to repeat the run.|Во всех мирах включены экспериментальная демография и отслеживание наследования. Для повтора сохраните зерно.|所有世界均采用实验人口模型和遗传追踪。保留种子即可重复模拟。|모든 세계에서 실험적 인구 모형과 유전 추적을 사용합니다. 반복하려면 시드를 기록하세요.
Founding groups|Группы основателей|初始群体|초기 집단
Each camp starts with 10–15 people.|Каждая стоянка начинает с 10–15 человек.|每个营地开始时有 10–15 人。|각 야영지는 10~15명으로 시작합니다.
Group|Группа|群体|집단
People|Численность|人数|인원
Run in background|Запустить в фоне|后台运行|백그라운드 실행
You can close this tab. The server saves one checkpoint every season.|Вкладку можно закрыть. Сервер сохраняет мир каждый сезон.|可以关闭此标签页。服务器每季保存一次。|이 탭을 닫아도 됩니다. 서버가 계절마다 저장합니다.
Give your six camps exactly 72 people.|Распределите ровно 72 человека по шести стоянкам.|为六个营地分配共 72 人。|야영지 여섯 곳에 총 72명을 배정하세요.
Balance assigns 12 to each.|«Баланс» распределяет по 12.|均衡机器人每营分配 12 人。|균형 봇은 각 야영지에 12명씩 배정합니다.
Frontier assigns 15, 15, 12, 10, 10 and 10.|«Рубеж» распределяет 15, 15, 12, 10, 10 и 10.|前沿机器人分配 15、15、12、10、10、10 人。|개척 봇은 15, 15, 12, 10, 10, 10명으로 나눕니다.
Both bots use three Homo sapiens and three Neanderthal camps. Highest final population wins.|Оба бота выбирают три стоянки сапиенсов и три неандертальцев. Выигрывает тот, у кого в конце больше людей.|两个机器人都使用三个智人营地和三个尼安德特人营地。最终人口多者获胜。|두 봇 모두 현생인류와 네안데르탈인 야영지를 세 곳씩 사용합니다. 최종 인구가 많은 쪽이 이깁니다.
Your groups decide how to survive. Optional experiments test hypothetical behavior.|Группы сами выбирают, как выживать. Эксперименты проверяют гипотезы о поведении.|群体自主决定如何生存。可选实验用于测试行为假设。|집단이 생존 방법을 스스로 결정합니다. 선택 실험은 행동 가설을 검증합니다.
Solo study|Одиночный опыт|单人研究|단독 연구
Balance bot|Бот «Баланс»|均衡机器人|균형 봇
Frontier bot|Бот «Рубеж»|前沿机器人|개척 봇
Temperate|Умеренный|温带|온대
Tropical|Тропический|热带|열대
Subarctic|Субарктический|亚寒带|아한대
Balanced|Средние|均衡|균형
Sparse|Скудные|稀少|희소
Abundant|Обильные|丰富|풍부
Homo sapiens|Сапиенсы|智人|현생인류
Neanderthals|Неандертальцы|尼安德特人|네안데르탈인
Denisovans|Денисовцы|丹尼索瓦人|데니소바인
Private workspace|Личный кабинет|个人空间|개인 공간
River valley|Речная долина|河谷|강 계곡
Play a bot|Играть против бота|挑战机器人|봇과 대결
Awaiting first sample|Ожидание первых данных|等待首次采样|첫 표본 대기 중
Runs continue on the server while you are away. Keep up to 12 worlds and run three at once.|Расчёты продолжаются на сервере, пока вас нет. Можно сохранить до 12 миров и запустить три одновременно.|离开后模拟仍会在服务器上运行。可保存 12 个世界，同时运行 3 个。|자리를 비워도 서버에서 계속 계산합니다. 세계를 최대 12개 저장하고 3개를 동시에 실행할 수 있습니다.
Your first island awaits.|Ваш первый остров ждёт.|你的第一座岛屿正等着你。|첫 번째 섬이 기다립니다.
Start a solo study or prepare a fair match against a bot.|Начните своё исследование или сыграйте с ботом на равных.|开始单人研究，或与机器人公平对决。|혼자 연구하거나 봇과 같은 조건에서 겨뤄 보세요.
Population|Население|人口|인구
Occupied camps|Обитаемые стоянки|有人居住的营地|거주 중인 야영지
Births|Рождения|出生数|출생 수
Deaths|Смерти|死亡数|사망 수
Successful hunts|Удачная охота|成功狩猎次数|사냥 성공 횟수
Stored food|Запасы пищи|食物储备|비축 식량
Land species|Виды на суше|陆生物种|육상 종
Mutations|Мутации|突变|돌연변이
Deepest living generation|Поколение среди живых|在世最深世代|생존한 최장 세대
Deepest generation|Длина родословной в поколениях|最长世系代数|최대 세대 수
Discoveries|Открытия|发现|발견
Signal users|Используют сигналы|使用信号的人数|신호 사용자
Techniques still known|Сохранившиеся навыки|仍在流传的技术|전승 중인 기술
Distinct techniques discovered|Разных изобретений|已发现的技术种类|발견한 기술 종류
Lessons taught|Случаи передачи знаний|传授次数|기술 전수 횟수
Independent inventions|Самостоятельные открытия|独立发明次数|독자적 발명 횟수
Uses of inventions|Применения изобретений|发明使用次数|발명품 사용 횟수
Your camps win|Ваши стоянки победили|你的营地获胜|내 야영지 승리
Balance bot wins|Победил бот «Баланс»|均衡型机器人获胜|균형 봇 승리
Frontier bot wins|Победил бот «Рубеж»|边疆型机器人获胜|개척 봇 승리
Draw|Ничья|平局|무승부
running|идёт расчёт|运行中|실행 중
paused|на паузе|已暂停|일시 정지
finished|завершено|已完成|완료
failed|ошибка|失败|실패
archived|архив|已归档|보관됨
Pause|Пауза|暂停|일시 정지
Resume|Продолжить|继续|계속
The worker stopped. The latest committed sample is preserved.|Расчёт прерван. Последние записанные данные сохранены.|计算已停止。已保留最近一次采样。|계산이 멈췄습니다. 마지막으로 저장한 표본은 남아 있습니다.
Archived release. Export the recorded data or start a new run.|Архивная версия. Скачайте данные или запустите новую симуляцию.|版本已归档。请导出已记录的数据或重新运行。|보관된 버전입니다. 기록을 내보내거나 새로 시작하세요.
Your population|Ваше население|你的人口|내 인구
Observation|Показатель|指标|관측값
You|Вы|你|나
Bot|Бот|机器人|봇
Preparing the first season…|Подготовка первого сезона…|正在准备第一个季节…|첫 계절 준비 중…
Each sample includes 288 hourly decisions per survivor.|В каждом срезе учтено 288 ежечасных решений каждого выжившего.|每个样本包括每位幸存者按小时作出的 288 次决定。|표본마다 생존자 한 명이 매시간 내린 결정 288개를 담습니다.
Inventions on|Изобретения включены|已启用发明|발명 켜짐
Inventions off|Изобретения отключены|已停用发明|발명 꺼짐
Model|Модель|模型|모델
The bot uses the same weather, terrain and initial number of people. The larger living population at the end wins.|Погода, рельеф и начальная численность у бота те же. Побеждает тот, у кого в конце больше живых людей.|机器人使用相同的天气、地形和初始人口。结束时存活人数更多的一方获胜。|봇도 같은 날씨와 지형, 초기 인구로 시작합니다. 끝날 때 생존자가 더 많으면 승리합니다.
Open 3D copy|Открыть 3D-копию|打开 3D 副本|3D 사본 열기
View bot in 3D|Мир бота в 3D|查看机器人的 3D 世界|봇의 3D 세계 보기
Browser copies are temporary. Server runs continue independently.|Копии в браузере временные. Сервер продолжает расчёт независимо.|浏览器中的副本是临时的。服务器会独立运行。|브라우저 사본은 임시로만 유지됩니다. 서버 계산은 독립적으로 계속됩니다.
Census ↓ CSV|Перепись ↓ CSV|人口记录 ↓ CSV|인구 조사 ↓ CSV
Checkpoint ↓ JSON|Сохранение ↓ JSON|存档 ↓ JSON|저장 지점 ↓ JSON
Bot checkpoint ↓ JSON|Сохранение бота ↓ JSON|机器人存档 ↓ JSON|봇 저장 지점 ↓ JSON
Delete world|Удалить мир|删除世界|세계 삭제
Delete this world and both its history and checkpoint?|Удалить мир вместе с историей и сохранением?|删除这个世界及其历史记录和存档吗？|이 세계와 기록, 저장 지점을 모두 삭제할까요?
← Return|← Назад|← 返回|← 돌아가기
Temporary copy · Changes stay here until you leave|Временная копия · Изменения действуют до выхода|临时副本 · 离开后更改将丢失|임시 사본 · 나가면 변경 사항이 사라집니다
Full screen|Во весь экран|全屏|전체 화면
3D island|Остров в 3D|3D 岛屿|3D 섬
Start|Начало|开始|시작
Latest|Сейчас|最新|최근
Peak|Максимум|峰值|최대
Rival|Соперник|对手|상대
$ people|Человек — $|$ 人|$명
$ founders|Основатели — $|初始人口 $ 人|초기 인원 $명
$ samples|Замеров — $|$ 次采样|표본 $개
$ yr|$ г.|$ 年|$년
1 year|1 год|1 年|1년
$ years|$ лет|$ 年|$년
Trend from start to latest observation. Maximum $.|Динамика с начала наблюдений. Максимум $.|从开始到最近观测的趋势。最大值为 $。|시작부터 최근 관측까지의 변화. 최대 $.
Two travelers look across a valley toward a riverside camp at sunset|Два путника смотрят через долину на стоянку у реки на закате|夕阳下两位旅人眺望河谷对岸的营地|해질 무렵 계곡 너머 강가 야영지를 바라보는 두 여행자
A hunting party|Группа охотников|狩猎队|사냥 무리
A settlement|Поселение|聚落|정착지
Choosing terrain|Выбор местности|选择地形|지형 선택
Camp with shelters and a fire|Стоянка с укрытиями и костром|有棚屋和篝火的营地|거처와 모닥불이 있는 야영지
Please try again.|Повторите попытку.|请重试。|다시 시도하세요.
Check the settings and try again.|Проверьте параметры и повторите попытку.|请检查设置后重试。|설정을 확인하고 다시 시도하세요.
Choose a short world name.|Выберите короткое название мира.|请选择简短的世界名称。|세계 이름을 짧게 입력하세요.
Bot matches require six camps and exactly 72 people.|Для матча с ботом нужны шесть стоянок и ровно 72 человека.|与机器人对战需要 6 个营地和正好 72 人。|봇 대결에는 야영지 6개와 정확히 72명이 필요합니다.
Please try again later.|Повторите попытку позже.|请稍后重试。|나중에 다시 시도하세요.
Too many attempts. Please wait a few minutes.|Слишком много попыток. Подождите несколько минут.|尝试次数过多。请等待几分钟。|시도 횟수가 너무 많습니다. 잠시 기다리세요.
Please log in.|Войдите в аккаунт.|请登录。|로그인하세요.
Use 3–24 letters, numbers, dashes or underscores. Start with a letter.|Используйте 3–24 латинские буквы, цифры, дефисы или подчёркивания. Начните с буквы.|请用 3–24 个英文字母、数字、连字符或下划线，以字母开头。|영문자, 숫자, 하이픈, 밑줄을 3~24자로 입력하고 영문자로 시작하세요.
Use a passphrase of 15 to 128 characters.|Пароль должен содержать от 15 до 128 символов.|密码应为 15 至 128 个字符。|암호는 15~128자로 입력하세요.
Please try again shortly.|Повторите попытку через минуту.|请稍后重试。|잠시 후 다시 시도하세요.
Unable to register. Try a different handle.|Регистрация не удалась. Попробуйте другой псевдоним.|无法注册，请换个昵称。|가입할 수 없습니다. 다른 닉네임을 사용하세요.
Check your handle and passphrase.|Проверьте псевдоним и пароль.|请检查昵称和密码。|닉네임과 암호를 확인하세요.
Please log in again.|Войдите ещё раз.|请重新登录。|다시 로그인하세요.
Please log in to continue.|Войдите, чтобы продолжить.|请先登录。|계속하려면 로그인하세요.
Each account can keep 12 worlds and run three at once.|В аккаунте можно хранить 12 миров и запускать три одновременно.|每个账户可保存 12 个世界，同时运行 3 个。|계정마다 세계를 12개 저장하고 3개를 동시에 실행할 수 있습니다.
Queue full. Try again later.|Очередь заполнена. Повторите попытку позже.|队列已满，请稍后重试。|대기열이 가득 찼습니다. 나중에 다시 시도하세요.
World not found.|Мир не найден.|未找到世界。|세계를 찾을 수 없습니다.
Snapshot unavailable.|Сохранение недоступно.|存档不可用。|저장 지점을 사용할 수 없습니다.
Refresh this world to see its current status.|Обновите страницу, чтобы увидеть текущее состояние мира.|刷新页面以查看世界的当前状态。|새로고침해 세계의 현재 상태를 확인하세요.
Pause another world before resuming.|Чтобы продолжить, приостановите другой мир.|请先暂停另一个世界再继续。|계속하려면 다른 세계를 일시 정지하세요.
Check the site address and try again.|Проверьте адрес сайта и повторите попытку.|请检查网址后重试。|사이트 주소를 확인하고 다시 시도하세요.
Page not found.|Страница не найдена.|找不到页面。|페이지를 찾을 수 없습니다.
Unable to complete the request.|Не удалось выполнить запрос.|无法完成请求。|요청을 완료할 수 없습니다.
Failed to fetch|Ошибка соединения|连接失败|연결 실패
Refresh the 3D copy to change the language? Unsaved changes in this copy will be lost.|Обновить 3D-копию для смены языка? Несохранённые изменения в копии будут потеряны.|要刷新 3D 副本以切换语言吗？该副本中未保存的更改将丢失。|언어를 바꾸려면 3D 사본을 새로고침할까요? 사본에 저장하지 않은 변경 사항이 사라집니다.`

export const languages = { en: 'English', ru: 'Русский', zh: '简体中文', ko: '한국어' }
const keys = Object.keys(languages)
const phrases = new Map()
for (const row of vocabulary.split('\n')) {
  const cols = row.split('|')
  if (cols.length !== keys.length || cols.some((s) => !s) || phrases.has(cols[0]))
    throw new Error('Bad locale entry: ' + cols[0])
  phrases.set(cols[0], cols)
}

const preference = 'evosim-language'
export let language = 'en'
try {
  const saved = localStorage.getItem(preference)
  if (keys.includes(saved)) language = saved
} catch {}
export function choose(value) {
  if (!keys.includes(value)) return false
  language = value
  try {
    localStorage.setItem(preference, value)
  } catch {}
  return true
}
function line(text) {
  const direct = phrases.get(text)?.[keys.indexOf(language)]
  if (direct) return direct
  if (text.includes(' · ')) return text.split(' · ').map(line).join(' · ')
  if (text.includes(' / ') && !text.endsWith(' founders'))
    return text.split(' / ').map(line).join(' / ')
  const prefix = text.match(/^(0\d |＋ |\/ )(.+)/)
  if (prefix) return prefix[1] + line(prefix[2])
  if (text.endsWith(' →')) return line(text.slice(0, -2)) + ' →'
  const numbered = text.match(/^(Group|Model|Seed|Peak) ([0-9a-f.]+)$/i)
  if (numbered) return line(numbered[1]) + ' ' + numbered[2]
  const count = text.match(/^([0-9.]+(?: \/ 72)?) (founders|years|yr|samples|people)$/)
  if (count) return line('$ ' + count[2]).replace('$', count[1])
  const trend = text.match(/^Trend from start to latest observation. Maximum (\d+)\.$/)
  if (trend) return line('Trend from start to latest observation. Maximum $.').replace('$', trend[1])
  return text
}
export function tr(value) {
  if (language === 'en') return value
  const clean = value.trim().replace(/\s+/g, ' ')
  const replacement = line(clean)
  return replacement === clean ? value : value.replace(value.trim(), () => replacement)
}

const originals = new WeakMap()
export function localize(root) {
  document.documentElement.lang = language === 'zh' ? 'zh-Hans' : language
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  let text
  while ((text = walker.nextNode())) {
    if (!text.nodeValue.trim() || text.parentElement.closest('.handle,[translate=no],#language'))
      continue
    if (!originals.has(text)) originals.set(text, text.nodeValue)
    text.nodeValue = tr(originals.get(text))
  }
  for (const element of root.querySelectorAll('[aria-label],[alt],[title]')) {
    for (const name of ['aria-label', 'alt', 'title']) {
      const attr = element.getAttributeNode(name)
      if (!attr) continue
      if (!originals.has(attr)) originals.set(attr, attr.value)
      attr.value = tr(originals.get(attr))
    }
  }
}
