// Enhancements for the analytical desks. All counts use the same scoped app data.
;(() => {
'use strict'
const find=(root,selector)=>root.querySelector(selector)
const list=(root,selector)=>Array.from(root.querySelectorAll(selector))
const calm=()=>document.body.classList.contains('calm')
const icons={
 bars:'M4 7h10M4 12h16M4 17h12',
 back:'M10 5l-7 7 7 7M4 12h17',
 link:'M8 15l8-8M13 3h8v8m-2 3v6H4V5h6',
 river:'M2 7q3-3 7 0t7 0 6 0M2 12q3-3 7 0t7 0 6 0M2 17q3-3 7 0t7 0 6 0',
 map:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3V6m6-3v15m6-12v15',
 hall:'M2 9l10-6 10 6H2zm0 12h20M4 18h16M6 12v6m4-6v6m4-6v6m4-6v6',
 pot:'M8 3h8m-7 0c0 3 1 4-2 6a6 6 0 0 0 -1 9l2 3h8l2-3a6 6 0 0 0 -1-9c-3-2-2-3-2-6M5 12h14M6 17h12'
}
const mark=k=>`<svg viewBox="0 0 24 24" class="folioIcon" aria-hidden="true"><path d="${icons[k]}"/></svg>`

// Vector landscape, with no external image requests or continuous JS work.
function mountains(){
 const ridge='M-30 119L44 109 80 94 101 97 136 74 151 78 186 50 199 59 205 56 245 81 287 67 298 74 351 37 361 42 373 32 400 56 424 63 436 58 448 67 477 45 486 50 512 21 529 43 537 40 569 67 583 62 604 83 634 96 673 88 730 100'
 const far='M-20 127L120 100 174 91 192 71 226 61 259 36 276 50 289 45 326 62 395 50 436 26 498 51 538 27 549 33 579 12 608 42 621 38 669 67 730 81'
 const waves=Array.from({length:10},(_,i)=>`<path d="M0 ${123-i*2} Q135 ${98-i*4} 301 ${117-i*2} T690 ${98-i*3}" fill="none" stroke="#94ccf6" stroke-opacity="${0.12+i*.014}"/>`).join('')
 return `<svg class="folioHills" viewBox="0 0 680 130" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
  <defs>
   <linearGradient id="folioInk" x2="0" y2="1"><stop stop-color="#3b72a1"/><stop offset="1" stop-color="#071a38"/></linearGradient>
   <linearGradient id="folioMoon" x2=".25" y2="1"><stop stop-color="#fff5cf"/><stop offset="1" stop-color="#d6a568" stop-opacity=".3"/></linearGradient>
   <radialGradient id="folioHalo"><stop stop-color="#ffe6b8" stop-opacity=".55"/><stop offset="1" stop-color="#9ad9ff" stop-opacity="0"/></radialGradient>
  </defs>
  <circle cx="453" cy="55" r="106" fill="url(#folioHalo)"/>
  <g stroke="#f7d796" stroke-opacity=".4" fill="none" stroke-width=".7"><circle cx="453" cy="55" r="45"/><circle cx="453" cy="55" r="56"/><circle cx="453" cy="55" r="76" stroke-dasharray="1 5"/></g>
  <circle class="folioOrb" cx="453" cy="56" r="31" fill="url(#folioMoon)"/>
  <g class="folioCloud" stroke="#deeff7" opacity=".46" fill="none" stroke-linecap="round"><path d="M333 49h58c30 0 19-9 12-5l-4 2h-23m38-2h21M315 54h33m83 15h46q20 0 12-5c-5-2-8 1-12 1h-9m29 2h41m-115 6h-33"/></g>
  <path d="${far}V130H0Z" fill="url(#folioInk)" opacity=".5" stroke="#81c9f1"/>
  <path d="${ridge}V130H0Z" fill="url(#folioInk)" stroke="#95d8ff" stroke-opacity=".7"/>
  <g fill="none" stroke="#79b1d9" stroke-opacity=".38" stroke-width=".7"><path d="${ridge}" transform="translate(0 5)"/><path d="${ridge}" transform="translate(0 8)"/><path d="M136 74l-12 24-23 7m85-55l-10 28-20 17m195-58-14 30-34 20m70-55-15 32-21 6-14 18m189-67-8 27-30 27m24-11 7-6 22 15m-3-21 5 16 32 15"/></g>
  <path d="M0 116L165 96 218 101 281 81 293 89 319 84 374 98 409 94 452 109 529 86 570 89 609 66 680 97V130H0Z" fill="#0c274a" stroke="#70a8d6" stroke-opacity=".7"/>
  ${waves}
  <path d="M249 17q4 0 7 5 4-7 13-7m-36 12q4-1 6 3 2-4 8-5m18 4q4-1 6 2 2-4 8-5" fill="none" stroke="#fae6b5" stroke-width="1.3" stroke-linecap="round"/>
 </svg>`
}
function pageTop(el,state){
 const lead=find(el,'.lead')
 const h=find(lead,'h1'),title=h.textContent.split('　/　')
 if(title.length>1){
  h.textContent=title[0]
  const tail=document.createElement('span')
  tail.textContent=title[1]
  h.append(tail)
 }
 lead.insertAdjacentHTML('afterbegin',mountains())
 const crumbs=list(el,'.pathway button')
 const back=crumbs.at(-2),link=crumbs.at(-1)
 back.innerHTML=mark('back')+'返回'
 back.classList.add('folioBack')
 link.innerHTML=mark('link')+'复制链接'
 for(const b of crumbs.slice(2,-2))b.classList.add('folioChip')
 if(['timeline','atlas'].includes(state.section)){
  const steps=lead.nextElementSibling
  steps.classList.add('folioSteps')
  list(steps,'button').forEach((b,i)=>{
   const [first,detail]=b.textContent.slice(3).split(' · ')
   b.innerHTML=`${mark(['river','map','hall','pot'][i])}<b>${first}</b><span>${detail}</span><i>0${i+1}</i>`
   if(b.classList.contains('on'))b.setAttribute('aria-current','step')
  })
 }
 const menu=find(el,'.jumpList span')
 if(menu)menu.insertAdjacentHTML('afterbegin',mark('bars'))
}

// Draw the outline from the same local geographic data as the overview map.
const outlines=new Map()
function shape(province,geo){
 if(outlines.has(province))return outlines.get(province)
 const g=geo.features.find(f=>f.properties.name.startsWith(province))?.geometry
 if(!g)return ''
 const rings=g.type==='MultiPolygon'?g.coordinates.map(x=>x[0]):[g.coordinates[0]]
 const all=rings.flat(),xs=all.map(p=>p[0]),ys=all.map(p=>p[1])
 const left=Math.min(...xs),top=Math.max(...ys),height=top-Math.min(...ys)
 const squash=Math.cos((top-height/2)*Math.PI/180),width=(Math.max(...xs)-left)*squash
 const scale=Math.min(95/width,64/height)
 const path=rings.map(ring=>'M'+ring.map(([x,y])=>Math.round(50+scale*((x-left)*squash-width/2))+','+Math.round(35+scale*(top-y-height/2))).join(' ')+'Z').join('')
 const svg=`<svg viewBox="0 0 100 70" class="provinceOutline" aria-hidden="true"><path d="${path}"/></svg>`
 outlines.set(province,svg)
 return svg
}

function museumDesk({el,state,geo,museums,money,ratio,share,num,pct2,esc}){
 if(!state.mid){
  const tray=document.createElement('div')
  tray.className='provinceGrid'
  for(const group of list(el,'.wrap>div.sheet')){
   const h=find(group,'h2'),province=h.textContent
   const local=museums.filter(m=>m.省区===province)
   group.dataset.stream=local[0].河段
   h.insertAdjacentHTML('beforeend',`<small>${local[0].河段}</small>${shape(province,geo)}`)
   list(group,'button').forEach((b,i)=>{
    const label=document.createElement('span')
    label.textContent=local[i].城市
    b.append(label)
   })
   tray.append(group)
  }
  const controls=find(el,'.lead + .flow')
  controls.classList.add('museumFilters')
  controls.after(tray)
  const picks=document.createElement('div')
  picks.className='flow'
  for(const stream of ['全部','上游','中游','下游']){
   const b=document.createElement('button')
   b.className='op'
   b.type='button'
   b.textContent=stream+' · '+museums.filter(m=>stream==='全部'||m.河段===stream).length
   b.onclick=()=>{
    for(const node of picks.children){
     node.classList.toggle('on',node===b)
     node.setAttribute('aria-pressed',String(node===b))
    }
    for(const group of tray.children)group.hidden=stream!=='全部'&&group.dataset.stream!==stream
   }
   picks.append(b)
  }
  picks.firstChild.classList.add('on')
  picks.firstChild.setAttribute('aria-pressed','true')
  controls.append(picks)
 }else{
  const m=museums.find(v=>v.博物馆唯一编号===state.mid)
  const stats=find(el,'.sheet .stats'),profile=stats.closest('.sheet')
  profile.classList.add('folioProfile')
  const values=[['全馆藏品',num(m.全馆藏品总量)],['珍贵文物',num(money(m))],['一级占比',pct2(ratio(m))]]
  stats.innerHTML=values.map(([k,v])=>`<div><span>${k}</span><b>${esc(v)}</b></div>`).join('')
  const big=find(profile,'.bigShare'),percentage=share(m)
  if(percentage!=null&&percentage>=0&&percentage<=100){
   const circle=`<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="53" stroke="#264362"/><circle cx="60" cy="60" r="53" stroke="#88e4df" stroke-linecap="round" pathLength="100" stroke-dasharray="${percentage} 100" transform="rotate(-90 60 60)"/></svg>`
   big.insertAdjacentHTML('afterbegin',circle)
  }
 }
}

function sourceDesk({el,museums,money,filed}){
 const policy=find(el,'#card19 + .sheet'),table=find(el,'#sourceTable')
 policy.id='sourcePolicy'
 const sections=['年报数据','名录范围','年代分组','文物对话']
 list(policy,'p').forEach((p,i)=>p.insertAdjacentHTML('afterbegin',`<strong>${sections[i]}</strong>`))
 find(table,'.flow').insertAdjacentHTML('afterbegin','<h2>各馆资料</h2>')
 const tabs=document.createElement('div')
 tabs.className='flow sourceTabs'
 for(const [label,target] of [['覆盖进度',find(el,'#card19')],['统计口径',policy],['各馆资料',table]]){
  const btn=document.createElement('button')
  btn.className='op'
  btn.textContent=label
  btn.onclick=()=>target.scrollIntoView({behavior:calm()?'instant':'smooth',block:'start'})
  tabs.append(btn)
 }
 find(el,'.lead').after(tabs)
 const count=museums.length,annual=museums.filter(m=>money(m)!=null).length,coverage=new Set(filed.map(r=>r.mid)).size
 find(el,'.lead p').textContent=`入选 ${count} 家博物馆　·　${annual} 家有同期年报数量　·　${coverage} 家有一级备案名录`
}

window.polishAnalysis=ctx=>{
 const {el,state}=ctx
 if(!['atlas','timeline','about','museum'].includes(state.section))return
 pageTop(el,state)
 if(state.section==='museum')museumDesk(ctx)
 if(state.section==='about')sourceDesk(ctx)
 const search=find(el,'#lookup input')
 if(search)search.setAttribute('aria-label',search.placeholder)
 for(const field of list(el,'.field select'))if(field.value)field.classList.add('filtered')
 for(const item of list(el,'.cap .op.download'))item.title=item.textContent==='PNG'?'导出图表为 PNG 图片':'导出数据为 CSV 表格'
 for(const item of list(el,'.entryRow[data-record]'))item.setAttribute('aria-haspopup','dialog')
}


// Keep the native pan and keyboard access. Add page controls for narrow screens.
window.polishPan=(card,el,live)=>{
 const pan=el.parentElement
 pan.tabIndex=0
 pan.setAttribute('aria-label',el.getAttribute('aria-label'))
 find(card,'.scrollHint')?.remove()
 const controls=document.createElement('div')
 controls.className='plotScroll'
 controls.hidden=true
 controls.innerHTML=`<button aria-label="图表向左滚动">‹</button><span>左右滑动查看全图</span><button aria-label="图表向右滚动">›</button>`
 pan.before(controls)
 const [prev,next]=list(controls,'button')
 function sync(){
  const limit=pan.scrollWidth-pan.clientWidth
  controls.hidden=limit<3
  prev.disabled=pan.scrollLeft<2
  next.disabled=pan.scrollLeft>=limit-2
 }
 function move(dir){pan.scrollBy({left:dir*pan.clientWidth*.8,behavior:calm()?'instant':'smooth'})}
 prev.onclick=()=>move(-1)
 next.onclick=()=>move(1)
 pan.addEventListener('scroll',sync,{passive:true})
 const ro=new ResizeObserver(sync)
 ro.observe(pan);ro.observe(el)
 sync()
 live.push(()=>ro.disconnect())
}
window.polishChart=(i,o)=>{
 const axis=o.yAxis
 if(axis?.type==='category'){
  axis.axisLabel.color='#d6edfc'
  axis.axisLabel.fontSize=13
 }
 if(o.xAxis?.type==='value'){
  o.xAxis.axisLabel.color='#afcbe1'
  o.xAxis.splitLine.lineStyle.color='#658bbb4a'
 }
 o.tooltip={...o.tooltip,backgroundColor:'rgba(7,22,44,.98)',borderColor:'#5d8aa5',transitionDuration:calm()?0:.14,extraCssText:'box-shadow:0 15px 34px #010a20a8,inset 0 1px #a6f5f01a;border-radius:10px;pointer-events:none;max-width:88vw;white-space:normal'}
 if(o.legend)o.legend.textStyle={...o.legend.textStyle,color:'#d9eaf9',fontSize:13}
 if(i===18){
  o.color=['#28607c','#367f8c','#3c699e','#996641','#3e6981','#935868','#446c69','#595f93']
  o.series[0].color=o.color
  o.series[0].data.forEach((d,n)=>{d.itemStyle={color:o.color[n%o.color.length]}})
 }
 if([2,3,4,5,7,8,19,20].includes(i)){
  o.grid.left=15
  if(i===20){
   o.grid.right=134
   o.xAxis.splitNumber=3
  }
 }
 for(const s of o.series){
  s.animationDuration=s.type==='line'?850:660
  s.animationDurationUpdate=340
  if(s.type==='bar'){
   s.animationDelay=k=>Math.min(k*26,235)
   if(i===20){
    s.barMaxWidth=24
    s.label.color='#f5e5c3'
    s.itemStyle.borderRadius=[2,10,10,2]
    s.backgroundStyle={borderRadius:[2,10,10,2],color:'#7caff512'}
   }
   if(!s.stack){
    const data=s.data.filter(d=>d?.itemStyle?.color).map(d=>d.itemStyle.color)
    const colors=data.length?data:[s.itemStyle.color]
    for(const g of new Set(colors)){
     if(!g?.colorStops)continue
     // Pale contour at the tip of each bar.
     const stop=g.colorStops.at(-1)
     stop.offset=.95
     g.colorStops.push({offset:1,color:echarts.color.lift(stop.color,.24)})
    }
   }
  }
  if(s.type==='heatmap'){
   o.visualMap.inRange.color=['#122b48','#245478','#218589','#61c8ae','#f0cd89','#ffb865']
   s.itemStyle.borderColor='#0b1d36'
   s.itemStyle.borderRadius=4
   s.animationDelay=k=>Math.min(280,(k%o.xAxis.data.length)*13+Math.floor(k/o.xAxis.data.length)*7)
  }
  if(s.type==='scatter')s.animationDelay=k=>Math.min(k*9,265)
 }
}
})()
