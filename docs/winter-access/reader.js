const $=id=>document.getElementById(id)
const unpack=(fields,row)=>Object.fromEntries(fields.map((f,i)=>[f,row[i]]))
const n=x=>Math.round(x).toLocaleString('en-US')
const season=['Spring','Summer','Autumn','Winter']
const years=r=>1+Math.floor((r.elapsed-1)/8760)
const age=r=>r.age===0?Math.floor((r.at-r.born)/24)+' days':r.age+' years'
const intake=d=>d.pantry+d.field+d.milk+d.trail+d.surplus
const cost=d=>d.cost+d.nursing
const activity=i=>archive.actions[i].replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase()
let days=[]
$('seed').textContent='Island '+archive.seed
document.title='Island '+archive.seed+' · EvoSim'
function render(){
  const index=Number($('day').value),last=days.length-1,d=days[index],s=d.state
  $('prev').disabled=index===0
  $('next').disabled=index===last
  $('when').textContent=(last===index?'Final day':(last-index)+' days earlier')+' · '+(d.to-d.from+1)+' h'
  for(const [i,b] of [...$('bars').children].entries())b.setAttribute('aria-pressed',String(i===index))
  $('numbers').replaceChildren()
  for(const [key,value] of [
    ['Received',n(intake(d))+' kcal'],['Spent',n(cost(d))+' kcal'],
    ['Body reserves',s?n(s.reserve)+' kcal':'—'],['Health',s?Math.max(0,s.hp)+' / 100':'—']
  ]){
    const block=document.createElement('div')
    const dt=document.createElement('dt'),dd=document.createElement('dd')
    dt.textContent=key;dd.textContent=value;block.append(dt,dd);$('numbers').append(block)
  }
  $('food').textContent='Meals '+n(d.pantry)+' · Trail rations '+n(d.trail)+' · Field snacks '+n(d.field)+
    ' · Milk '+n(d.milk)+' · Surplus meals '+n(d.surplus)+' kcal. Nursing cost '+n(d.nursing)+' kcal.'
  $('work').replaceChildren()
  for(const [a,t] of d.actions.slice().sort((x,y)=>y[1]-x[1])){
    const li=document.createElement('li'),bar=document.createElement('span')
    bar.style.width=t/24*44+'%'
    li.append(activity(a),bar,t+' h');$('work').append(li)
  }
  for(const id of ['hearth','range','kin'])$(id).textContent='No snapshot in this partial day.'
  if(!s)return
  $('hearth').textContent='Camp '+s.camp+' was '+s.km+' km away'+(s.relocating?' and moving':'')+
    '. Its pantry held '+n(s.pantryKcal)+' kcal. Including its local cache, the camp had '+s.days+
    ' days of food. '+(s.donor==null?'No occupied camp had more than two days of food.':
      'The nearest camp with over two days of supplies was '+s.donorKm+' km from this hearth (camp '+s.donor+', '+s.donorDays+' days).')
  $('range').textContent='Within 3 km of the hearth we recorded '+s.plants+' plant patches, '+s.game+
    ' potential prey, '+s.fish+' stocked fishing reaches and '+n(s.meat)+' kg in carcasses. '+s.couriers+' residents were on supply trips.'
  $('kin').textContent=s.family.map(([id,a,km,h])=>'#'+id+' · '+activity(a)+' · '+km+' km away · hunger '+h+'/110').join('  /  ') ||
    'No living parent, child or recorded guardian was observed.'
}
function select(){
  const id=Number($('person').value)
  const [r,rows]=archive.cases.find(([r])=>r.arm===$('arm').value && r.person===id)
  $('who').textContent='Person '+id+' · '+age(r)
  $('date').textContent=season[r.season]+' · Year '+years(r)+' · Camp '+r.camp
  days=rows.map(row=>{
    const d=unpack(archive.day,row)
    const s=row.at(-1)
    if(s)d.state=unpack(archive.state,s)
    return d
  })
  const max=Math.max(1,...days.map(intake),...days.map(cost))*1.07
  $('scale').textContent='Scale 0–'+n(max)+' kcal'
  $('day').max=days.length-1
  $('day').value=days.length-1
  $('bars').replaceChildren()
  $('start').textContent=days.length>1?(days.length-1)+' days earlier':'First observation'
  days.forEach((d,i)=>{
    const b=document.createElement('button'),v=document.createElement('span'),c=document.createElement('i')
    b.title='Day '+(i+1)+' · '+n(intake(d))+' kcal received, '+n(cost(d))+' kcal spent'
    b.setAttribute('aria-label',b.title)
    b.onclick=()=>{$('day').value=i;render()}
    v.style.height=100*intake(d)/max+'%'
    c.style.bottom=100*cost(d)/max+'%'
    b.append(v,c);$('bars').append(b)
  })
  render()
}
function filter(){
  const ageBand=$('age').value
  $('person').replaceChildren()
  for(const [r] of archive.cases){
    if(r.arm!==$('arm').value || ageBand==='milk' && r.at-r.born>=4380 ||
        ageBand==='child' && r.age>=15 || ageBand==='older' && r.age<15)continue
    $('person').add(new Option('Year '+years(r)+' · #'+r.person+' · '+age(r),String(r.person)))
  }
  $('story').hidden=$('person').disabled=!$('person').length
  $('empty').hidden=!$('story').hidden
  if(!$('story').hidden)select()
}
$('arm').onchange=$('age').onchange=filter
$('person').onchange=select
$('day').oninput=render
$('prev').onclick=()=>{$('day').stepDown();render()}
$('next').onclick=()=>{$('day').stepUp();render()}
const query=new URLSearchParams(location.search)
if(['W','T'].includes(query.get('arm')))$('arm').value=query.get('arm')
filter()
if(query.has('id') && [...$('person').options].some(o=>o.value===query.get('id'))){
  $('person').value=query.get('id')
  select()
}
