function setupHunt({loadTalk,byCid,byMid,pics,B,M,K,PROVINCES,talk,esc}){
 const launch=document.querySelector('#huntStart')
 const panel=document.querySelector('#hunt')
 const stage=panel.querySelector('section')
 const key='hechutu.hunt.v1'
 let seals=new Set(),round=[],index,score,previous=[]
 try{seals=new Set(JSON.parse(localStorage.getItem(key)||'[]').filter(x=>PROVINCES.includes(x)))}catch{}
 const museum=c=>byMid.get(c[M])
 const pick=a=>a[Math.floor(Math.random()*a.length)]
 function shuffle(a){
  for(let i=a.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1))
   ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a
 }
 function album(fresh){
  return '<div class="stampRow" aria-label="省区印册">'+PROVINCES.map(x=>`<span class="${seals.has(x)?'earned':''} ${x===fresh?'fresh':''}" aria-label="${x}${seals.has(x)?'已获得':'未获得'}">${x}</span>`).join('')+'</div>'
 }
 function begin(){
  const pool=[...byCid.values()].filter(c=>pics.get(c[B])?.路径&&museum(c))
  round=['上游','中游','下游'].map(segment=>{
   const all=pool.filter(c=>museum(c).河段===segment)
   const unseen=all.filter(c=>!previous.includes(c))
   const available=unseen.length?unseen:all
   const missing=available.filter(c=>!seals.has(museum(c).省区))
   return pick(missing.length?missing:available)
  })
  previous=round
  score=0
  index=0
  show()
 }
 function show(){
  const c=round[index],m=museum(c),p=pics.get(c[B])
  const names=[...new Set([...byMid.values()].filter(x=>x.河段===m.河段&&x!==m).map(x=>x.博物馆名称))].filter(x=>x!==m.博物馆名称)
  const choices=shuffle([m.博物馆名称,...shuffle(names).slice(0,2)])
  stage.innerHTML=`<div class="hroute">${round.map((x,i)=>`<span class="${i===index?'here':i<index?'passed':''}">${museum(x).河段}</span>`).join('<i></i>')}</div>
   <div class="hbody"><div class="hphoto"><img src="${esc(p.路径)}" alt="${esc(c[K])}"></div>
   <div class="hcopy"><small>第 ${index+1} 站　/　共 3 站</small><h3 tabindex="-1">${esc(c[K])}</h3>
   <div class="answer"><p>这件文物收藏在哪座博物馆？</p>
   ${choices.map((x,i)=>`<button class="option"><b>${'甲乙丙'[i]}</b>${esc(x)}</button>`).join('')}
   <div class="hintline"><small>答对可集省区印章</small><button class="hint">看线索 ✧</button></div></div></div></div>
   <div class="album">${album()}</div>`
  panel.scrollTop=0
  stage.querySelector('h3').focus({preventScroll:true})
  if(window.openRelicImage){
   const photo=stage.querySelector('.hphoto')
   photo.insertAdjacentHTML('beforeend','<button class="dinspect">看大图 ⤢</button>')
   photo.onclick=()=>window.openRelicImage(p.路径,c[K])
  }
  stage.querySelector('.hint').onclick=()=>{
   stage.querySelector('.hintline').innerHTML=`<small role="status">线索　${esc([m.省区,m.城市,c.馆方标注的年代||c.统一年代分组].filter(Boolean).join(' · '))}</small>`
  }
  stage.querySelectorAll('.option').forEach((btn,i)=>btn.onclick=()=>{
   const right=choices[i]===m.博物馆名称
   const fresh=right&&!seals.has(m.省区)
   if(right){
    score++
    seals.add(m.省区)
    try{localStorage.setItem(key,JSON.stringify([...seals]))}catch{}
   }
   stage.querySelector('.album').innerHTML=album(fresh?m.省区:null)
   stage.querySelector('.answer').innerHTML=`<p class="verdict ${right?'': 'missed'}" role="status">${right?fresh?'答对了 · 获得「'+m.省区+'」印':'答对了 · 已有此印':'差一点 · 本站未集印'}</p>
    <strong>${esc(m.博物馆名称)}</strong><p>${esc(c.馆方标注的年代||c.统一年代分组||'')}　·　${m.省区}</p>
    <small>图片署名　${esc(p.署名||'详见文物档案')} ／ 授权${esc(p.授权||'待核实')}</small>
    <div class="hbuttons"><button class="next">${index===2?'查看印册':'前往'+museum(round[index+1]).河段} →</button><button class="htalk">与它对话</button></div>`
   stage.querySelector('.htalk').onclick=()=>talk(c[B])
   const next=stage.querySelector('.next')
   next.onclick=()=>++index===3?finish():show()
   next.focus({preventScroll:true})
  })
 }
 function finish(){
  stage.innerHTML=`<div class="hresult"><small>黄河九省区　·　寻宝印册</small>
   <h3>${seals.size===9?'九印齐聚':score===3?'三站全中':'一程寻宝归来'}</h3>
   <p>本轮答对 ${score} / 3　　累计集印 ${seals.size} / 9</p>${album()}
   <div class="review">${round.map(c=>`<button><img src="${esc(pics.get(c[B]).路径)}" alt=""><span>${esc(c[K])}</span><small>${esc(museum(c).博物馆名称)} ↗</small></button>`).join('')}</div>
   <button class="next">再走一程 →</button></div>`
  stage.querySelectorAll('.review button').forEach((b,i)=>b.onclick=()=>talk(round[i][B]))
  stage.querySelector('.next').onclick=begin
  stage.querySelector('.next').focus({preventScroll:true})
  panel.scrollTop=0
 }
 panel.querySelector('.hclose').onclick=()=>panel.close()
 let request=0
 launch.onclick=async()=>{
  const current=++request
  panel.showModal()
  stage.innerHTML='<p>正在翻阅馆藏…</p>'
  try{await loadTalk();if(panel.open&&request===current)begin()}
  catch(e){console.error(e);stage.innerHTML='<p>暂时无法读取馆藏，请关闭后重试。</p>'}
 }
}


