(() => {
  'use strict'
  const page = document.querySelector('#view-map')
  const title = page.querySelector('#map-title')
  const heading=document.createElement('h2')
  heading.id=title.id
  heading.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 7h10m4 0h6M2 17h4m4 0h12"/><circle cx="14" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>筛选博物馆'
  title.replaceWith(heading)
  const source=page.querySelector('[data-rule="geo"]')
  page.querySelector('.map-heading').append(source)
  page.querySelector('.section-sub').remove()
  const count=page.querySelector('#filter-count')
  source.dataset.goto='about'
  const tools=page.querySelector('#map-toolbar')
  const expand=document.createElement('button')
  expand.type='button'
  expand.className='map-expand'
  expand.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9V5h4m6 0h4v4M5 15v4h4m6 0h4v-4"/></svg>'
  tools.append(expand)
  function setWide(wide) {
    page.classList.toggle('map-wide',wide)
    expand.setAttribute('aria-pressed',String(wide))
    expand.title=wide?'退出大图':'展开大图'
    expand.setAttribute('aria-label',expand.title)
    expand.querySelector('path').setAttribute('d',wide?'M9 5v4H5m10-4v4h4M9 19v-4H5m10 4v-4h4':'M5 9V5h4m6 0h4v4M5 15v4h4m6 0h4v-4')
  }
  setWide(false)
  expand.onclick=()=>setWide(!page.classList.contains('map-wide'))
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&page.classList.contains('map-wide')&&!document.querySelector('dialog[open]'))setWide(false)
  })
  const modeIcons=[
    '<path d="M12 21C10 19 4.8 13.5 4.8 9.2a7.2 7.2 0 1 1 14.4 0C19.2 13.5 14 19 12 21Z"/><circle cx="12" cy="9.2" r="2.5"/>',
    '<circle cx="8" cy="14" r="5.5"/><circle cx="16.5" cy="7" r="4"/><circle cx="18.5" cy="17.5" r="2.5"/>',
    '<path d="m12 3 10 5-10 5L2 8Zm-10 9 10 5 10-5M2 16l10 5 10-5"/>'
  ]
  function syncFilters(){
    page.querySelectorAll('.map-modes button').forEach((btn,i)=>{
      if(!btn.querySelector('svg'))btn.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true">'+modeIcons[i]+'</svg>')
    })
    page.querySelectorAll('.filters .chip,.filters .op,.map-modes button').forEach(btn=>{
      btn.setAttribute('aria-pressed',String(btn.matches('.active,.on')))
    })
    page.querySelectorAll('#mapRoute .flow .flow button').forEach((btn,i)=>{
      btn.title=i?'导出地图图片':'导出筛选结果'
      btn.setAttribute('aria-label',btn.title+' '+btn.textContent)
    })
    if(!document.body.classList.contains('calm')){
      count.animate([{opacity:.65,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:260})
    }
    page.querySelector('.map-sidebar').scrollTop=0
    page.querySelector('.museum-list').scrollTop=0
  }
  new MutationObserver(syncFilters).observe(count,{childList:true})
  if(count.querySelector('strong'))syncFilters()

  // Suspend map particles under the full-screen voyage.
  const night=document.querySelector('#upper-world')
  const motion=document.querySelector('#upper-reduced')
  new MutationObserver(()=>{
    const animation=window.echarts?.getInstanceByDom(page.querySelector('#map'))?.getZr().animation
    if(night.open)animation?.pause()
    else animation?.resume()
  }).observe(night,{attributes:true,attributeFilter:['open']})
  let calm=document.body.classList.contains('calm')
  new MutationObserver(()=>{
    const next=document.body.classList.contains('calm')
    if(calm!==next)motion.checked=calm=next
    if(document.body.dataset.view!=='map'&&page.classList.contains('map-wide'))setWide(false)
  }).observe(document.body,{attributes:true,attributeFilter:['class','data-view']})
})()

