(() => {
  'use strict'
  function attach({piece, photograph, finds, openDialogue, mapSnapshot}) {
    const modal=document.querySelector('#upper-world')
    const entry=document.querySelector('#upper-entry')
    const enter=document.querySelector('#upper-enter')
    const reducedInput=document.querySelector('#upper-reduced')
    const inside=s=>modal.querySelector(s)
    const canvas=inside('.upper-gl')
    const transition=inside('.upper-map-transition')
    const view=inside('.upper-world-view')
    const waypoint=inside('.upper-waypoint')
    const drops=inside('.upper-drops')
    const gallery=inside('.voyage-gallery')
    const catalogue=inside('.voyage-list')
    const status=inside('.upper-status')
    const bearing=inside('.upper-bearing')
    const controls=inside('.upper-controls')
    const label=inside('.upper-label')
    const photoArea=inside('.upper-photo-area')
    const image=photoArea.querySelector('img')
    const mark=inside('.upper-mark')
    const feedback=inside('.upper-feedback')
    const exit=inside('.upper-exit')
    const dismiss=inside('.upper-close-label')
    const onward=inside('.upper-continue')
    const source=inside('.upper-source')
    const Scene=window.UpperRiverScene
    const finish=68
    const route=document.createElement('div')
    route.className='voyage-route'
    route.setAttribute('role','group')
    route.setAttribute('aria-label','选择河段')
    const panorama=document.createElement('button')
    panorama.type='button'
    panorama.className='voyage-panorama'
    panorama.textContent='纯享夜景'
    panorama.setAttribute('aria-pressed','false')
    panorama.addEventListener('click',()=>{
      const clean=view.classList.toggle('voyage-clean')
      panorama.setAttribute('aria-pressed',String(clean))
      panorama.textContent=clean?'显示馆藏':'纯享夜景'
      gallery.open=false
    })
    exit.before(panorama)
    view.append(route)
    const held=new Set()
    const directions=new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'])
    const preferred=matchMedia('(prefers-reduced-motion: reduce)')
    let renderer, reduced, session, raf=0, pointer
    let camera
    let activated=reducedInput.checked!==preferred.matches
    reducedInput.addEventListener('change',()=>{activated=true})
    preferred.addEventListener('change',()=>{if(!activated)reducedInput.checked=preferred.matches})
    if(!finds.length) return {showEntrance:()=>entry.hidden=true,leave(){}}
    if(piece&&photograph?.path){
      image.src=photograph.path
      image.alt=piece.name+'实物照片'
      inside('#upper-piece-name').textContent=piece.name
      inside('.upper-piece-meta').textContent=piece.museum+' · '+piece.era
      source.hidden=!/^https?:\/\//.test(photograph.url||'')
      if(!source.hidden)source.href=photograph.url
    }
    const setStatus=message=>{if(status.textContent!==message)status.textContent=message}
    const focusCanvas=()=>canvas.focus({preventScroll:true})
    const faceAhead=z=>Math.atan2(Scene.channelX(z+5)-Scene.channelX(z),5)
    function setCamera(z){
      const heading=faceAhead(z)
      camera.yaw+=heading-camera.heading
      camera.heading=heading
      camera.x=Scene.channelX(z);camera.z=z
      camera.y=Scene.boatY+(reduced?0:.016*Math.sin(session.time*1.43)+.004*Math.sin(session.time*.85))
    }
    function openLabel(){
      if(!session || label.hidden===false)return
      session.paused=true
      const solved=session.solved
      held.clear()
      label.hidden=false
      feedback.textContent=solved?'找到了。这是绘在器腹上的鲵鱼纹。':''
      mark.hidden=!solved
      onward.hidden=!solved
      inside('.upper-answers').hidden=solved
      waypoint.hidden=true
      dismiss.focus({preventScroll:true})
    }
    function closeLabel(){
      if(!session)return
      label.hidden=true
      session.paused=false
      feedback.textContent=''
      focusCanvas()
      updateTask()
    }
    function answer(correct){
      if(!session || label.hidden || session.solved)return
      if(!correct){
        feedback.textContent='再看一看瓶身中间的黑彩纹样。'
        return
      }
      session.solved=true
      feedback.textContent='找到了。这是绘在器腹上的鲵鱼纹。'
      mark.hidden=false
      onward.hidden=false
      inside('.upper-answers').hidden=true
      onward.focus({preventScroll:true})
    }
    photoArea.addEventListener('click',e=>{
      const box=image.getBoundingClientRect()
      const x=(e.clientX-box.left)/box.width, y=(e.clientY-box.top)/box.height
      answer(((x-.52)/.16)**2+((y-.627)/.203)**2<=1)
    })
    label.querySelectorAll('[data-upper-answer]').forEach(b=>b.addEventListener('click',()=>answer(b.dataset.upperAnswer==='body')))
    onward.addEventListener('click',closeLabel)
    dismiss.addEventListener('click',closeLabel)
    function updateTask(){
      const progress='已查看 '+session.found.size+'/'+session.finds.length+' 件'
      setStatus(progress+(session.finished?' · 已抵达终点':' · 点击发光文物查看'))
    }
    function makeRoute(){
      route.replaceChildren()
      const stops=[]
      for(const find of session.finds){
        if(stops.some(stop=>stop.segment===find.piece.segment))continue
        const segment=find.piece.segment
        const button=document.createElement('button')
        button.type='button'
        button.textContent=segment
        button.title='前往'+segment
        button.addEventListener('click',()=>{
          if(!session||session.phase!=='sail'||session.paused)return
          gallery.open=false
          stopBoat()
          const z=reduced||!session.scene3d?find.z:Math.max(0,find.z-6.5)
          setCamera(z)
          camera.yaw=faceAhead(z)
          camera.pitch=-.085
          session.finished=false
          controls.textContent=session.hint
          updateTask()
          showRoute()
          if(!reduced)view.animate([{opacity:.53},{opacity:1}],{duration:280})
        })
        route.append(button)
        stops.push({button,segment,z:find.z})
      }
      session.stops=stops
    }
    function shuffle(list){
      const result=[...list]
      for(let i=result.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1))
        ;[result[i],result[j]]=[result[j],result[i]]
      }
      return result
    }
    function createFinds(){
      const featured=finds.find(c=>c.id==='B0047')
      const picked=[]
      for(const segment of ['上游','中游','下游']){
        const pool=shuffle(finds.filter(c=>c.segment===segment&&c!==featured))
        if(segment==='上游'&&featured)picked.push(featured,...pool.slice(0,5))
        else picked.push(...pool.slice(0,6))
      }
      if(!picked.length)picked.push(...shuffle(finds).slice(0,18))
      return picked.map((piece,index)=>{
        const z=6.5+index*(finish-11)/Math.max(1,picked.length-1)
        const offset=(index%2===0?-1:1)*(index%4<2?3.55:2.45)
        const button=document.createElement('button')
        button.type='button'
        button.className='upper-drop'
        button.hidden=true
        button.dataset.piece=piece.id
        button.setAttribute('aria-label',piece.name+'，与文物对话')
        const img=document.createElement('img')
        img.src=piece.photo;img.alt='';img.loading='lazy'
        const title=document.createElement('span')
        title.textContent=piece.name
        button.append(img,title)
        const row=button.cloneNode(true)
        row.className='voyage-item'
        row.hidden=false
        const segmentLabel=document.createElement('small')
        segmentLabel.textContent=piece.segment
        row.querySelector('span').prepend(segmentLabel)
        const gleam=document.createElement('i')
        gleam.setAttribute('aria-hidden','true')
        button.append(gleam)
        button.style.setProperty('--delay',(-index*.73)+'s')
        const find={piece,offset,z,button,row}
        for(const control of [button,row]){
          control.addEventListener('click',()=>encounter(find))
        }
        catalogue.append(row)
        drops.append(button)
        return find
      })
    }
    function stopBoat(){
      session.sailTo=null
      session.speed=0
      camera.speed=0
      held.clear()
    }
    gallery.addEventListener('toggle',()=>{
      if(session&&gallery.open)stopBoat()
    })
    function encounter(find){
      if(!session || session.paused || session.phase!=='sail')return
      stopBoat()
      gallery.open=false
      const activeSession=session
      const dialogue=openDialogue(find.piece.id)
      if(!dialogue?.open)return
      session.paused=true
      session.found.add(find.piece.id)
      find.row.classList.add('viewed')
      updateTask()
      const back=document.createElement('button')
      back.type='button'
      back.className='upper-dialog-exit'
      back.textContent='返回地图'
      back.addEventListener('click',leave)
      dialogue.querySelector('.chat-tools')?.prepend(back)
      dialogue.addEventListener('close',()=>{
        if(session===activeSession && label.hidden){
          session.paused=false
          focusCanvas()
        }
      },{once:true})
      if(find.piece.id==='B0047'&&piece&&photograph?.path){
        const challenge=document.createElement('button')
        challenge.type='button'
        challenge.className='quiet upper-pattern'
        challenge.textContent='观察鲵鱼纹'
        challenge.addEventListener('click',()=>{dialogue.close();openLabel()})
        dialogue.querySelector('.caption-info')?.append(challenge)
      }
    }
    function advance(z){
      if(!session || session.paused || session.phase!=='sail')return
      if(reduced || !session.scene3d){
        setCamera(z)
        camera.yaw=faceAhead(z);camera.pitch=-.085
      }else{
        session.sailTo=z
      }
    }
    function nextStop(){
      return session.finds.find(find=>find.z>camera.z+.1)
    }
    waypoint.addEventListener('click',()=>{
      if(!session||session.phase!=='sail'||session.paused||session.finished)return
      gallery.open=false
      if(session.sailTo!==null||session.speed>.05){
        stopBoat()
        return
      }
      advance(reduced||!session.scene3d ? nextStop()?.z??finish : finish)
    })
    function showRoute(){
      const hidden=session.paused||session.phase!=='sail'
      const stepped=reduced||!session.scene3d
      const target=nextStop()
      const width=view.clientWidth,height=view.clientHeight
      const clean=view.classList.contains('voyage-clean')
      const active=session.stops.filter(x=>camera.z >= x.z-(stepped?.1:6.51)).pop()||session.stops[0]
      if(active!==session.current){
        session.current=active
        session.stops.forEach(stop=>stop.button.setAttribute('aria-pressed',String(stop===active)))
      }
      if(route.hidden!==hidden)route.hidden=hidden
      if(panorama.hidden!==(hidden||stepped))panorama.hidden=hidden||stepped
      const occupied=[]
      if(!stepped&&!hidden){
        const lamp=renderer.projectLamp(camera)
        if(lamp)occupied.push({left:lamp[0]*width,top:lamp[1]*height,size:height*.22})
      }
      for(const find of session.finds){
        const distance=find.z-camera.z
        const button=find.button
        const visited=session.found.has(find.piece.id)
        const visible=stepped ? Math.abs(distance)<.1 : Math.abs(distance)<=23
        if(hidden||!visible||gallery.open||clean){
          if(!button.hidden)button.hidden=true
          continue
        }
        const x=Scene.channelX(find.z)+find.offset*Math.min(1,width/height*1.4)
        const pos=stepped?[.5,.43]:renderer.project(camera,x,.24,find.z)
        const size=stepped?68:Scene.clamp(83-1.82*Math.abs(distance),44,width<600?55:76)
        if(!pos||pos[0]*width<size*.67||(1-pos[0])*width<size*.67||pos[1]<.2||pos[1]>.77){
          if(!button.hidden)button.hidden=true
          continue
        }
        const left=pos[0]*width
        let top=pos[1]*height
        // Keep neighbouring treasures individually clickable around a bend.
        for(const other of occupied){
          const spacing=(size+other.size)/2+12
          const dx=left-other.left
          if(Math.abs(dx)<spacing && Math.abs(top-other.top)<spacing){
            top=Math.min(top,other.top-Math.sqrt(spacing*spacing-dx*dx))
          }
        }
        const obscured=top<Math.min(height*.19,95)+size/2
        if(button.hidden!==obscured)button.hidden=obscured
        if(button.hidden)continue
        occupied.push({left,top,size})
        occupied.sort((a,b)=>b.top-a.top)
        const tx=left.toFixed(1),ty=top.toFixed(1)
        if(find.tx!==tx||find.ty!==ty){
          button.style.translate=tx+'px '+ty+'px'
          find.tx=tx;find.ty=ty
        }
        const extent=Math.round(size)
        if(find.extent!==extent){button.style.setProperty('--size',extent+'px');find.extent=extent}
        button.classList.toggle('upper-drop-near',stepped)
        button.classList.toggle('upper-drop-visited',visited)
      }
      if(waypoint.hidden!==(hidden||session.finished))waypoint.hidden=hidden||session.finished
      if(hidden)return
      if(session.finished){
        const message=clean?'选择河段再次启航':'点击「沿途文物」回看本次馆藏'
        if(bearing.textContent!==message)bearing.textContent=message
        return
      }
      const moving=session.sailTo!==null||session.speed>.05
      const name=moving?'停船':camera.z<1?'启航':!target?'驶向终点':stepped?'下一站':'继续航行'
      if(waypoint.textContent!==name)waypoint.textContent=name
      const guidance=target&&!clean?'下一件文物 · '+Math.ceil(target.z-camera.z)+' 米':'距终点 · '+Math.ceil(finish-camera.z)+' 米'
      if(bearing.textContent!==guidance)bearing.textContent=guidance
    }
    function move(dt){
      if(!session.scene3d||reduced)return
      const brake=held.has('s')||held.has('arrowdown')
      const throttle=held.has('w')||held.has('arrowup')
      const turn=(held.has('d')||held.has('arrowright')?1:0)-(held.has('a')||held.has('arrowleft')?1:0)
      session.turn+=(turn*1.3-session.turn)*(1-Math.exp(-dt*12))
      camera.yaw+=session.turn*dt
      if(brake)session.sailTo=null
      const destination=session.sailTo
      const difference=destination===null?0:destination-camera.z
      const desired=brake?0:throttle?3.8:destination!==null?Math.min(2.1,Math.sqrt(2.8*Math.abs(difference))):0
      session.speed+=(desired-session.speed)*(1-Math.exp(-dt*(brake?8:2.8)))
      const step=session.speed*dt
      const arrived=destination!==null&&Math.abs(difference)<=Math.abs(step)+.06
      const z=arrived?destination:Scene.clamp(camera.z+step,0,finish)
      if(arrived){session.sailTo=null;session.speed=0}
      camera.speed=Math.min(1,Math.abs(session.speed)/4)
      setCamera(z)
    }
    function frame(now){
      if(!session || !modal.open)return
      if(session.paused||document.hidden){
        session.last=0
        raf=requestAnimationFrame(frame)
        return
      }
      // 暂停时冻结船、波纹与灯影。丢帧后限制单帧位移，避免镜头瞬移。
      const delta=session.last?Math.max(0,(now-session.last)/1000):0
      const dt=Math.min(.1,delta)
      session.time+=dt
      session.last=now
      if(session.phase==='arrive'){
        session.arrival+=Math.min(.25,delta)
        const f=Scene.clamp(session.arrival/2.25,0,1)
        const p=1-(1-f)**4*(1+4*f)
        setCamera(0)
        camera.y+=(1-p)*22
        camera.pitch=-.085-(1-p)*1.02
        if(f===1){session.phase='sail';transition.hidden=true;updateTask()}
      }else if(!session.paused&&!session.finished&&!gallery.open){
        let remaining=dt
        while(remaining>0){
          const step=Math.min(remaining,.05)
          move(step)
          remaining-=step
        }
        if(camera.z>=finish-.1){
          session.finished=true
          stopBoat()
          controls.textContent='可转头欣赏沿岸夜景'
          updateTask()
        }
      }
      if(session.scene3d&&!session.paused&&!document.hidden){
        renderer.frame(camera,reduced?0:session.time,session.solved||session.found.size===session.finds.length,session.found.size)
      }
      showRoute()
      raf=requestAnimationFrame(frame)
    }
    function start(){
      if(modal.open || entry.hidden)return
      reduced=reducedInput.checked
      const snapshot=!reduced?mapSnapshot?.():null
      if(renderer===undefined){
        try{renderer=Scene.create(canvas)}
        catch(e){console.warn('黄河夜航 3D 初始化失败',e);renderer=null}
      }
      session={
        phase:reduced||!renderer?'sail':'arrive',scene3d:!!renderer,paused:false,
        time:0,arrival:0,last:0,sailTo:null,speed:0,turn:0,solved:false,finished:false,
        finds:createFinds(),found:new Set(),
        scrollX:window.scrollX,scrollY:window.scrollY
      }
      camera={x:0,y:0,z:0,yaw:faceAhead(0),heading:faceAhead(0),pitch:-.085,speed:0}
      setCamera(0)
      makeRoute()
      view.classList.remove('voyage-clean')
      panorama.textContent='纯享夜景'
      panorama.setAttribute('aria-pressed','false')
      waypoint.classList.add('upper-offscreen')
      view.classList.toggle('upper-fallback',!renderer)
      view.classList.toggle('still-treasures',reduced)
      label.hidden=true
      waypoint.hidden=true
      bearing.textContent=''
      controls.textContent=session.hint=reduced?'逐站浏览 · 点照片对话':renderer
        ? (matchMedia('(pointer: coarse)').matches?'滑动看两岸 · 点照片对话':'W 加速 · S 减速 · 拖动看两岸')
        : '简化画面 · 点击照片查看藏品'
      if(session.phase==='arrive')setStatus('沿月白河线，登上黄河上的小船。')
      else updateTask()
      modal.showModal()
      document.body.classList.add('upper-is-open')
      exit.focus({preventScroll:true})
      transition.hidden=true
      if(snapshot?.width&&snapshot.height&&session.phase==='arrive'){
        transition.width=snapshot.width
        transition.height=snapshot.height
        transition.getContext('2d').drawImage(snapshot,0,0)
        transition.hidden=false
        transition.animate([
          {transform:'scale(1)',opacity:1},{transform:'scale(1.25)',opacity:.94,offset:.27},
          {transform:'scale(2.6)',opacity:0}
        ],{duration:2300,easing:'ease-in-out',fill:'forwards'})
      }else if(reduced)view.animate([{opacity:.6},{opacity:1}],{duration:160})
      frame(performance.now())
    }
    function cleanup(){
      if(!session)return
      const {scrollX,scrollY}=session
      session=null
      cancelAnimationFrame(raf)
      transition.getAnimations().forEach(a=>a.cancel())
      transition.hidden=true
      held.clear()
      pointer=null
      label.hidden=true
      drops.replaceChildren()
      catalogue.replaceChildren()
      gallery.open=false
      document.body.classList.remove('upper-is-open')
      if(!entry.hidden && entry.getClientRects().length){
        enter.focus({preventScroll:true})
        window.scrollTo(scrollX,scrollY)
      }
    }
    function leave(){
      if(!modal.open)return
      document.querySelector('#full-photo[open]')?.close()
      document.querySelector('#talk[open]')?.close()
      modal.close()
      cleanup()
    }
    enter.addEventListener('click',start)
    exit.addEventListener('click',leave)
    modal.addEventListener('close',cleanup)
    modal.addEventListener('cancel',e=>{
      e.preventDefault()
      if(!label.hidden){closeLabel();return}
      if(gallery.open){gallery.open=false;focusCanvas();return}
      leave()
    })
    window.addEventListener('keydown',e=>{
      if(!session || session.phase!=='sail'||session.paused || !directions.has(e.key.toLowerCase()))return
      e.preventDefault()
      held.add(e.key.toLowerCase())
    },true)
    addEventListener('keyup',e=>held.delete(e.key.toLowerCase()))
    addEventListener('blur',()=>held.clear())
    document.addEventListener('visibilitychange',()=>{
      held.clear()
      if(session)session.last=0
    })
    const turn=(dx,dy,scale)=>{
      camera.yaw+=dx*scale
      camera.pitch=Scene.clamp(camera.pitch-dy*scale,-.83,.51)
    }
    // Leave the cursor available for clicking a moving exhibit.
    canvas.addEventListener('pointerdown',e=>{
      if(!session || session.phase!=='sail' || session.paused || !session.scene3d)return
      pointer={id:e.pointerId,x:e.clientX,y:e.clientY}
      canvas.setPointerCapture?.(e.pointerId)
      focusCanvas()
    })
    canvas.addEventListener('pointermove',e=>{
      if(!session || session.paused || pointer?.id!==e.pointerId)return
      const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y
      turn(dx,dy,e.pointerType==='touch'?.0042:.0033)
      pointer.x=e.clientX;pointer.y=e.clientY
    })
    canvas.addEventListener('pointerup',e=>{
      if(pointer?.id===e.pointerId)pointer=null
    })
    canvas.addEventListener('pointercancel',()=>pointer=null)
    canvas.addEventListener('webglcontextlost',e=>{
      e.preventDefault()
      renderer=null
      if(session){
        session.scene3d=false
        session.phase='sail'
        transition.hidden=true
        view.classList.add('upper-fallback')
        stopBoat()
        controls.textContent='简化画面 · 点击照片查看藏品'
      }
    })
    return {
      start,showEntrance:()=>{entry.hidden=false},
      leave
    }
  }
  window.UpperExplore={attach}
})()


