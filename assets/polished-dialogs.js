/* 河出图 · 在现有数据和对话之上提供检索捷径及看图工具。 */
;(()=>{
 'use strict'
 const one=(selector,root=document)=>root.querySelector(selector)
 const finder=one('#finder'), keyword=one('#keywords'), results=one('.results',finder)
 const shortcuts=document.createElement('div')
 shortcuts.className='dkeywords'
 shortcuts.setAttribute('aria-label','推荐检索词')
 shortcuts.innerHTML='<span>试试</span>'+['青铜','彩陶','玉器','唐','山西'].map(x=>'<button type="button">'+x+'</button>').join('')
 one('.query',finder).after(shortcuts)
 function syncShortcuts(){
  for(const el of shortcuts.querySelectorAll('button')) el.setAttribute('aria-pressed',String(keyword.value===el.textContent))
  results.scrollTop=0
 }
 shortcuts.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  keyword.value=keyword.value===b.textContent?'':b.textContent
  keyword.dispatchEvent(new Event('input',{bubbles:true}))
 }
 keyword.addEventListener('input',syncShortcuts)
 one('#find').addEventListener('click',()=>requestAnimationFrame(syncShortcuts))
 finder.addEventListener('close',()=>{keyword.value='';syncShortcuts()})
 finder.addEventListener('keydown',e=>{
  if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return
  const options=[...results.querySelectorAll('button[data-id],button[data-record],button[data-chat]')]
  const index=options.indexOf(e.target)
  if(e.target!==keyword&&index<0)return
  if(e.key==='Enter'&&e.target===keyword&&keyword.value.trim())options[0]?.click()
  else if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault()
   const i=index+(e.key==='ArrowUp'?-1:1)
   if(i<0)keyword.focus()
   else options[i]?.focus()
  }
 })
 const choose=one('#choose')
 const surprise=document.createElement('button')
 surprise.type='button'
 surprise.className='op dsurprise'
 surprise.textContent='随机邂逅'
 surprise.title='从当前筛选结果中随机遇见一件文物'
 surprise.onclick=()=>{
  const tiles=[...choose.querySelectorAll('.pick .chatTile')]
  const eligible=tiles.filter(x=>x.dataset.chat!==one('#talk[open]')?.dataset.cid)
  const list=eligible.length?eligible:tiles
  list[Math.floor(Math.random()*list.length)]?.click()
 }
 new MutationObserver(()=>{
  const bar=one('.browseFilters',choose)
  if(bar&&!bar.contains(surprise))bar.append(surprise)
  surprise.disabled=!one('.pick .chatTile',choose)
 }).observe(choose,{childList:true,subtree:true})
 const card=one('#filecard')
 new MutationObserver(()=>{
  const title=one('h2',card)
  if(title){title.id='entry-title';card.setAttribute('aria-labelledby',title.id)}
 }).observe(card,{childList:true})
 // 名录或寻宝开启对话时，进入单馆后收起下层面板。
 one('#talk').addEventListener('click',e=>{
  if(!e.target.closest('[data-museum]'))return
  for(const d of document.querySelectorAll('#hunt[open],#filecard[open],#finder[open]'))d.close()
 })
 const viewer=one('#full-photo')
 let clearViewer
 window.openRelicImage=(src,alt)=>{
  const img=new Image()
  img.src=src
  img.alt=alt||'馆藏实物'
  const close=document.createElement('button')
  close.setAttribute('aria-label','收起图片')
  close.textContent='×'
  viewer.replaceChildren(img,close)
  viewer.onclick=()=>viewer.close()
  if(!viewer.open)viewer.showModal()
 }
 function prepare(){
  clearViewer?.()
  const img=one('img',viewer)
  if(!img)return
  const controller=new AbortController(),options={signal:controller.signal}
  clearViewer=()=>controller.abort()
  const bar=document.createElement('div')
  bar.className='dzoom'
  bar.innerHTML='<button type="button" data-step="-1" aria-label="缩小">−</button><button type="button" class="reset-image" aria-label="重置缩放">100%</button><button type="button" data-step="1" class="enlarge-image" aria-label="放大">＋</button>'
  viewer.append(bar)
  const reset=one('.reset-image',bar)
  const caption=document.createElement('span')
  caption.textContent=img.alt
  caption.className='dfull-title'
  viewer.append(caption)
  let scale=1,x=0,y=0
  const clamp=(x,t)=>Math.min(t,Math.max(x,-t))
  function paint(){
   x=clamp(x,(scale-1)*img.clientWidth*.5)
   y=clamp(y,(scale-1)*img.clientHeight*.5)
   img.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+scale+')'
   img.style.cursor=scale>1?'grab':'zoom-in'
   reset.textContent=Math.round(scale*100)+'%'
   one('[data-step="-1"]',bar).disabled=scale<=1
   one('[data-step="1"]',bar).disabled=scale>=4
  }
  function zoom(value,dx=0,dy=0){
   const next=Math.max(1,Math.min(4,value))
   x=dx-(dx-x)*next/scale
   y=dy-(dy-y)*next/scale
   scale=next
   paint()
  }
  bar.onclick=e=>{
   e.stopPropagation()
   const b=e.target.closest('button')
   if(b)zoom(b.dataset.step?scale+Number(b.dataset.step)*.5:1)
  }
  img.draggable=false
  img.addEventListener('wheel',e=>{
   e.preventDefault()
   const bounds=img.getBoundingClientRect()
   zoom(scale*Math.exp(-e.deltaY*.002),e.clientX-bounds.left-bounds.width/2+x,e.clientY-bounds.top-bounds.height/2+y)
  },{...options,passive:false})
  viewer.addEventListener('keydown',e=>{
   if(['+','=','-','0'].includes(e.key)&&!e.ctrlKey&&!e.metaKey){
    e.preventDefault()
    zoom(e.key==='0'?1:scale+(e.key==='-'?-.5:.5))
   }
  },options)
  const points=new Map()
  let dragged=false,span=0
  const gap=()=>{const [a,b]=points.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
  img.onpointerdown=e=>{
   if(e.button!==0)return
   img.setPointerCapture(e.pointerId)
   points.set(e.pointerId,e)
   dragged=points.size>1
   if(dragged)span=gap()
   img.classList.add('dragging')
  }
  img.onpointermove=e=>{
   const prev=points.get(e.pointerId)
   if(!prev)return
   const dx=e.clientX-prev.clientX,dy=e.clientY-prev.clientY
   if(!dragged&&Math.hypot(dx,dy)<5)return
   points.set(e.pointerId,e)
   dragged=true
   if(points.size===2){const next=gap();if(span)zoom(scale*next/span);span=next}
   else if(scale>1){x+=dx;y+=dy;paint()}
  }
  img.onlostpointercapture=e=>{points.delete(e.pointerId);if(!points.size)img.classList.remove('dragging')}
  img.onclick=e=>{e.stopPropagation();if(!dragged)zoom(scale>1?1:2)}
  window.addEventListener('resize',paint,options)
  paint()
 }
 new MutationObserver(()=>{
  if(viewer.open&&!one('.dzoom',viewer))prepare()
 }).observe(viewer,{childList:true})
 viewer.addEventListener('close',()=>clearViewer?.())
})()

