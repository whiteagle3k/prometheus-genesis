import { language, tr } from './language.js'

const say=(...list)=>list[['en','ru','zh','ko'].indexOf(language)]
const title=r=>r[language]?.title??r.title
const age=(r,n)=>r.dates.unit==='BCE'?n+1949:r.dates.unit==='CE'?1950-n:n
function date(r){
  const {fromYear:a,toYear:b,unit}=r.dates
  const fmt=n=>n.toLocaleString(language)
  const suffix={
    ago:say('years ago','лет назад','年前','년 전'),
    'cal BP':say('years before 1950','лет до 1950 г.','年（距1950年）','년 전 (1950년 기준)'),
    BCE:say('BCE','до н. э.','公元前','기원전'),CE:say('CE','н. э.','公元','서기')
  }[unit]
  const years=fmt(a)+(a===b?'':'–'+fmt(b))
  return '≈ '+(['ko','zh'].includes(language) && ['CE','BCE'].includes(unit)?suffix+' '+years:years+' '+suffix)
}

const artwork={
  flake:'<path fill="#698981" d="M-32 19L-21 -17L10 -43L35 -7L23 34L-8 43Z"/><path d="M-32 19L3 8L10 -43M3 8L23 34M3 8L35 -7M-8 43L-14 13"/>',
  fish:'<path fill="#568b83" d="M-41 0Q-16 -34 21 -4L42 -19L37 0L42 19L21 5Q-16 34 -41 0Z"/><path d="M-15 -13Q-5 0 -15 13M-7 -16L3 -26L13 -11M-25 29Q-10 23 0 29T25 29"/><circle cx="-25" cy="-2" r="2"/>',
  pot:'<path fill="#ad613d" d="M-24 -34H24L19 -23Q49 1 21 37H-21Q-49 1 -19 -23Z"/><path d="M-19 -23H19M-28 -6H28M-30 11H30M-28 0L-16 7L-5 0L5 7L16 0L28 7"/>',
  spear:'<path stroke-width="8" d="M-32 34L16 -14"/><path fill="#74938a" d="M0 -16L35 -36L18 2L5 -2Z"/><path d="M35 -36L5 -2M-6 -8L10 6M-10 -4L6 10"/>',
  cord:'<path d="M-40 24C-32 -11 4 39 15 -2S-24 -35 -16 -12S30 1 40 -27M-38 34C-25 3 12 46 23 -1S-37 -45 -24 -10S35 10 46 -20"/><path d="M-30 14L-25 24M-16 15L-11 25M-3 15L3 24M9 10L14 17M15 -7L23 -4M10 -21L17 -26M-4 -24L-1 -33M-23 -20L-15 -17M-17 1L-10 -4M0 10L4 2M29 -4L35 2"/>',
  wood:'<path fill="#b87645" d="M-35 -19L34 11L28 28L-43 -2ZM-40 12L27 -29L40 -14L-30 28Z"/><path d="M-24 13L4 -3M9 -8L27 -19M-6 -8L7 6M-15 -3L-2 12"/>',
  cell:'<path fill="#ac7858" d="M-21 -30H21V32H-21Z"/><path d="M-21 -19H21M-21 -8H21M-21 2H21M-21 12H21M-21 22H21M0 -30V-42M0 32V42M27 -23H39M33 -29V-17M27 21H39"/>',
  wheel:'<circle r="39" stroke-width="8"/><circle r="8"/><path d="M-21 -31v62M21 -31v62M-8 0h-30M8 0h30M0 -38v30M0 8v30"/>',
  fire:'<path fill="#cf6439" d="M0 30C-32 31 -36 2 -21 -16Q-22 -3 -12 -3C-15 -18 6 -26 0 -43C25 -25 9 -10 23 -4L26 -16C42 14 21 29 0 30Z"/><path fill="#ffd577" d="M0 30Q-18 17 2 0Q22 21 0 30Z"/><path d="M-38 30l76 10m-76 0 76 -10"/>',
  axe:'<path fill="#be8448" d="M-27 43L5 -32L15 -30L-18 45Z"/><path fill="#97af9a" d="M-25 -37L23 -21L39 -4L30 0L-31 -19Z"/><path d="M0 -33L10 -6M-6 -34L4 -9M13 -27L-3 -10M19 -25L3 -8"/>',
  drag:'<path d="M-42 33L38 -37M-34 40L42 -22M-23 32L-34 13L4 -15L16 0ZM-16 25L-26 8M-5 17L-17 1M4 10L-7 -7"/><path fill="#c38a59" d="M-34 11Q-55 -13 -28 -23Q-6 -42 4 -14Z"/><path d="M-33 -19L-14 -4M-24 -25L-6 -9"/>',
  grain:'<path d="M0 44V-37M0 8Q-29 2 -26 -15Q-7 -13 0 8ZM0 28Q-27 27 -28 6Q-8 11 0 28ZM0 -12Q-22 -19 -20 -35Q-5 -32 0 -12ZM0 8Q29 2 26 -15Q7 -13 0 8ZM0 28Q27 27 28 6Q8 11 0 28ZM0 -12Q22 -19 20 -35Q5 -32 0 -12Z"/>',
  print:'<path d="M-32 -36L30 -36V39H-32ZM-22 -24H17M-22 -13H21M-22 -2H6M-22 8H17M-22 18H21M-22 28H0"/>',
  circuit:'<rect x="-24" y="-25" width="48" height="50" rx="4"/><path d="M-13 25V41M0 25V41M13 25V41M-13 -25V-41M0 -25V-41M13 -25V-41M-11 0H0M0 -14V14M0 4L12 12M0 -4L12 -12"/>',
}
function emblem(id){
  const kind=({flakes:'flake',spear:'spear',joinery:'wood',adhesive:'spear',cord:'cord',leather:'cord',sea:'fish',pottery:'pot',hearth:'fire',cooking:'fish',burning:'fire',sparks:'fire',smelting:'fire',wheel:'wheel',travois:'drag',barley:'grain',bread:'grain',granary:'grain',writing:'print',printing:'print',type:'print',steam:'wheel',pile:'cell',transistor:'circuit'})[id]??'axe'
  return `<svg aria-hidden="true" viewBox="-58 -58 116 116" fill="none" stroke="#ffd799" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle r="55" stroke-dasharray="1 6" opacity=".5"/>${artwork[kind]}</svg>`
}

export async function shelf(){
  const res=await fetch('/src/inventions.json')
  if(!res.ok) throw Error('Could not load stories')
  return res.json()
}

export function bindStories(el,rows,key,onTrial){
  const storage='evosim:stories:v1'
  let read=new Set()
  try {read=new Set(JSON.parse(localStorage.getItem(storage)))}catch{}
  function show(id){
    const r=rows.find(item=>item.id===id)??rows.find(item=>item.id==='wheel')
    const i=rows.indexOf(r)
    const next=rows[(i+1)%rows.length], prev=rows[(i+rows.length-1)%rows.length]
    read.add(r.id)
    try {localStorage.setItem(storage,JSON.stringify([...read]))}catch{}
    // Keep well clear of rounded dates and overlapping ranges.
    const options=rows.filter(o=>age(o,o.dates.toYear)>1.5*age(r,r.dates.fromYear)||
      age(r,r.dates.toYear)>1.5*age(o,o.dates.fromYear))
    const other=options[(i*7+3)%options.length]
    const pair=Math.random()<.5?[other,r]:[r,other]
    const earlier=age(r,r.dates.fromYear)>age(other,other.dates.fromYear)?r:other
    el.innerHTML=`<article class="artifact">
      <div class="shelfBar"><strong>${tr('Invention stories')}</strong>
      <span>${say('Opened','Открыто','已打开','열어 본 이야기')} ${rows.filter(v=>read.has(v.id)).length} / ${rows.length}</span></div>
      <div class="shelfNav"><button data-prev aria-label="${title(prev)}">←</button>
      <select aria-label="${tr('Invention stories')}">${rows.map((o,j)=>`<option value="${o.id}" ${r===o?'selected':''}>${j+1}. ${title(o)} ${o.trial?' · A/B':''}</option>`).join('')}</select>
      <button data-next aria-label="${title(next)}">→</button></div>
      <div class="shelfHero">${emblem(r.id)}<div><small>${date(r)} · ${r.site}</small>
      <h2 tabindex="-1">${r[language]?.question??r.question}</h2></div></div>
      <div class="shelfBody"><p>${r[language]?.story??r.observation+' '+r.hypothesis}</p>
      ${r.trial?`<a class="btn" href="#try/${r.id}">${say('Try it on the island','Проверить на острове','在岛上试试','섬에서 실험하기')} · A/B →</a>
      <small>${say('Compare the same island with and without a prototype. This is a what-if experiment.','Сравни один остров с устройством и без него. Это мысленный эксперимент.','比较同一座岛有无原型的结果。这是一次假设实验。','같은 섬에서 시제품이 있을 때와 없을 때를 비교하는 가상 실험이에요.')}</small>`:''}
      <details><summary>${say('How do we know?','Откуда мы знаем?','我们怎么知道？','어떻게 알 수 있나요?')}</summary>
      <p>${say('The date belongs to this evidence. People may have had the idea earlier or in several places.','Дата относится к этой находке или записи. Сама идея могла появиться раньше и в разных местах.','日期对应这项证据。发明可能更早，也可能在多地出现。','이 증거의 연대예요. 발명은 더 이르거나 여러 지역에서 일어났을 수 있어요.')}</p>
      ${r.sources.map((href,j)=>`<a href="${href}" rel="noopener noreferrer" target="_blank">${j+1} · ${new URL(href).hostname} ↗</a>`).join('')}</details>
      <section class="shelfQuiz"><b>${say('Which evidence is older?','Какая находка древнее?','哪项证据更早？','어느 증거가 더 오래됐을까요?')}</b>
      <div>${pair.map(o=>`<button data-guess="${o.id}">${title(o)}</button>`).join('')}</div>
      <div role="status"></div></section></div></article>`
    const open=key=>{if(onTrial){show(key);el.closest('dialog').scrollTop=0;el.querySelector('h2').focus({preventScroll:true})}else location.hash='inventions/'+key}
    el.querySelector('select').onchange=e=>open(e.target.value)
    el.querySelector('[data-prev]').onclick=()=>open(prev.id)
    el.querySelector('[data-next]').onclick=()=>open(next.id)
    if(onTrial && r.trial)el.querySelector('.btn').onclick=e=>{e.preventDefault();onTrial(r.id)}
    for(const button of el.querySelectorAll('[data-guess]'))button.onclick=()=>{
      const right=button.dataset.guess===earlier.id
      el.querySelector('[role=status]').innerHTML=`<strong>${right?say('Exactly!','Верно!','答对了！','정답이에요!'):say('Look at the dates.','Сравни даты.','看看年代。','연대를 비교해 봐요.')}</strong>
      ${[earlier,earlier===r?other:r].map(o=>`<span>${title(o)} · ${date(o)}</span>`).join('')}
      <button>${title(other)} →</button>`
      el.querySelector('[role=status] button').onclick=()=>open(other.id)
    }
  }
  show(key)
}
