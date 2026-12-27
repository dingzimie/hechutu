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
    const finish=44
    const held=new Set()
    const directions=new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'])
    const preferred=matchMedia('(prefers-reduced-motion: reduce)')
    let renderer, reduced, session, raf=0, pointer, lostPointerAt=0
    let camera
    let activated=false
    reducedInput.checked=preferred.matches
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
    const closeLock=()=>{if(document.pointerLockElement===canvas)document.exitPointerLock?.()}
    const faceAhead=z=>Math.atan2(Scene.pathX(z+5)-Scene.pathX(z),5)
    function setCamera(x,z){
      camera.x=x;camera.z=z;camera.y=Scene.trailY(z)+1.65
    }
    function requestTurn(){
      if(!session || session.phase!=='walk' || !session.scene3d) return
      if(canvas.requestPointerLock && document.pointerLockElement!==canvas && performance.now()-lostPointerAt>300){
        try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
      }
    }
    function openLabel(){
      if(!session || label.hidden===false)return
      session.paused=true
      const solved=session.solved
      closeLock()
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
      const found=session.found.size,total=session.finds.length
      setStatus(found===total?'藏品已全部遇见。沿河光走到前方终点。':`已遇见 ${found}/${total} 件 · 沿岸寻找馆藏光点`)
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
      const picked=shuffle(finds.filter(c=>c!==featured)).slice(0,featured?3:4)
      if(featured)picked.push(featured)
      return shuffle(picked).map((piece,index)=>{
        const z=6.5+index*9+Math.random()*3.3
        const x=Scene.pathX(z)+(Math.random()<.5?-1:1)*(.32+Math.random()*.48)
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
        const find={piece,x,z,button}
        button.addEventListener('click',()=>{
          if(session?.paused||!session)return
          if(distanceTo(find)<2.35)encounter(find)
          else advance(find.z)
        })
        drops.append(button)
        return find
      })
    }
    const distanceTo=find=>Math.hypot(camera.x-find.x,camera.z-find.z)
    function encounter(find){
      if(!session || session.paused)return
      session.paused=true
      session.walkTo=null
      session.found.add(find.piece.id)
      held.clear()
      closeLock()
      updateTask()
      const activeSession=session
      const dialogue=openDialogue(find.piece.id)
      if(!dialogue?.open){session.paused=false;return}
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
      if(!session || session.paused || session.walkTo || session.phase!=='walk')return
      if(reduced || !session.scene3d){
        setCamera(Scene.pathX(z),z)
        camera.yaw=faceAhead(z);camera.pitch=-.085
        view.animate([{opacity:.45},{opacity:1}],{duration:160})
      }else{
        session.walkTo={x:camera.x,z:camera.z,target:z,since:performance.now()}
        waypoint.hidden=true
      }
    }
    function targetFind(){
      const remaining=session.finds.filter(find=>!session.found.has(find.piece.id))
      return remaining.find(find=>find.z>=camera.z-1.6)||remaining.at(-1)
    }
    waypoint.addEventListener('click',()=>{
      if(!session || session.phase!=='walk')return
      const target=targetFind()
      if(target && distanceTo(target)<2.35){encounter(target);return}
      if(session.finished)return
      const destination=target?.z??finish
      advance(camera.z+Scene.clamp(destination-camera.z,-7,7))
    })
    function showRoute(){
      const target=targetFind()
      const z=target?.z??finish,t=target?.x??Scene.pathX(z)
      const hidden=!!session.walkTo||session.paused||session.phase!=='walk'||session.finished
      const now=performance.now()
      for(const find of session.finds){
        const distance=distanceTo(find)
        const button=find.button
        const visited=session.found.has(find.piece.id)
        if(!session.scene3d || hidden || distance>19 || (visited&&distance>4)){
          button.hidden=true
          continue
        }
        const height=Scene.trailY(find.z)+.78
        const pos=renderer.project(camera,find.x,height,find.z)
        button.hidden=!pos||pos[0]<.09||pos[0]>.91||pos[1]<.19||pos[1]>.91
        if(!button.hidden){
          find.appearedAt??=now
          const fall=reduced||visited?0:Math.max(0,1-(now-find.appearedAt)/570)**2*2.7
          const landing=fall?renderer.project(camera,find.x,height+fall,find.z)||pos:pos
          button.style.left=(landing[0]*100)+'%'
          button.style.top=(landing[1]*100)+'%'
          button.classList.toggle('upper-drop-near',distance<5.5)
          button.classList.toggle('upper-drop-visited',visited)
        }
      }
      waypoint.hidden=hidden||!!(target&&!target.button.hidden)
      if(hidden)return
      const nearby=!!target&&distanceTo(target)<2.35
      const name=nearby?'与文物对话':target?'沿岸前进':'前往终点'
      if(waypoint.textContent!==name)waypoint.textContent=name
      const pos=session.scene3d?renderer.project(camera,t,Scene.trailY(z)+.67,z):[.58,.55]
      const visible=pos && pos[0]>.09 && pos[0]<.91 && pos[1]>.24 && pos[1]<.85
      waypoint.classList.toggle('upper-offscreen',!visible)
      if(visible){
        waypoint.style.left=(pos[0]*100)+'%'
        waypoint.style.top=(pos[1]*100)+'%'
      }
      const distance=Math.hypot(t-camera.x,z-camera.z)
      const delta=Math.atan2(t-camera.x,z-camera.z)-camera.yaw
      const direction=Math.atan2(Math.sin(delta),Math.cos(delta))
      const arrow=Math.abs(direction)>2.35?'↓':direction<-.34?'←':direction>.34?'→':'↑'
      const guidance=nearby?'◆ 馆藏点已到达':arrow+' '+(target?'下一件藏品':'河岸终点')+' · '+Math.round(distance)+' 米'
      if(bearing.textContent!==guidance)bearing.textContent=guidance
    }
    function move(now,dt){
      if(session.walkTo){
        const move=session.walkTo
        const duration=Math.max(450,Math.abs(move.target-move.z)*185)
        const f=Scene.clamp((now-move.since)/duration,0,1)
        const t=f*f*(3-2*f), z=move.z+(move.target-move.z)*t
        setCamera(Scene.pathX(z)+(move.x-Scene.pathX(move.z))*(1-t),z)
        if(f===1)session.walkTo=null
        return
      }
      if(!session.scene3d)return
      const z=(held.has('w')||held.has('arrowup')?1:0)-(held.has('s')||held.has('arrowdown')?1:0)
      const x=(held.has('d')?1:0)-(held.has('a')?1:0)
      const turn=(held.has('arrowright')?1:0)-(held.has('arrowleft')?1:0)
      camera.yaw+=turn*dt*1.3
      if(!x&&!z)return
      const move=dt*3.7/Math.max(1,Math.hypot(x,z))
      const newZ=Scene.clamp(camera.z+move*(z*Math.cos(camera.yaw)-x*Math.sin(camera.yaw)),-2,finish+.1)
      const centre=Scene.pathX(newZ)
      const newX=Scene.clamp(camera.x+move*(z*Math.sin(camera.yaw)+x*Math.cos(camera.yaw)),centre-1.30,centre+1.30)
      setCamera(newX,newZ)
    }
    function frame(now){
      if(!session || !modal.open)return
      const dt=session.last&&!document.hidden?Math.min(.24,(now-session.last)/1000):0
      session.last=now
      if(session.phase==='arrive'){
        const f=Scene.clamp((now-session.start)/session.duration,0,1)
        const p=1-Math.pow(1-f,3)
        camera.y=Scene.trailY(camera.z)+1.65+(1-p)*22
        camera.pitch=-.085-(1-p)*1.02
        if(f===1){session.phase='walk';transition.hidden=true;updateTask()}
      }else if(!session.paused&&!session.finished){
        move(now,dt)
        const nearby=session.finds.find(find=>!session.found.has(find.piece.id)&&distanceTo(find)<2.05)
        if(nearby)encounter(nearby)
        if(session.found.size===session.finds.length && camera.z>=finish-.4){
          session.finished=true
          setStatus('上游·溯源已完成。可以返回地图。')
        }
      }
      if(session.scene3d)renderer.frame(camera,reduced?0:now/1000,session.solved||session.found.size===session.finds.length)
      showRoute()
      raf=requestAnimationFrame(frame)
    }
    function start(){
      if(modal.open || entry.hidden)return
      reduced=reducedInput.checked
      const snapshot=!reduced?mapSnapshot?.():null
      if(renderer===undefined){
        try{renderer=Scene.create(canvas)}
        catch(e){console.warn('河岸 3D 初始化失败',e);renderer=null}
      }
      session={
        phase:reduced||!renderer?'walk':'arrive',scene3d:!!renderer,paused:false,
        start:performance.now(),duration:2900,last:0,walkTo:null,solved:false,finished:false,
        finds:createFinds(),found:new Set(),
        scrollX:window.scrollX,scrollY:window.scrollY
      }
      camera={x:0,y:0,z:0,yaw:faceAhead(0),pitch:-.085}
      setCamera(Scene.pathX(0),0)
      view.classList.toggle('upper-fallback',!renderer)
      label.hidden=true
      waypoint.hidden=true
      bearing.textContent=''
      controls.textContent=renderer
        ? (matchMedia('(pointer: coarse)').matches?'滑动转头 · 点路标前进':'W A S D 移动 · 点击画面后用鼠标转头')
        : '简化画面 · 点击路标前进'
      if(session.phase==='arrive')setStatus('沿月白河线，抵达上游河岸。')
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
      closeLock()
      held.clear()
      pointer=null
      label.hidden=true
      drops.replaceChildren()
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
      leave()
    })
    window.addEventListener('keydown',e=>{
      if(!session || session.phase!=='walk'||session.paused || !directions.has(e.key.toLowerCase()))return
      e.preventDefault()
      held.add(e.key.toLowerCase())
    },true)
    addEventListener('keyup',e=>held.delete(e.key.toLowerCase()))
    addEventListener('blur',()=>held.clear())
    document.addEventListener('visibilitychange',()=>held.clear())
    const turn=(dx,dy,scale)=>{
      camera.yaw+=dx*scale
      camera.pitch=Scene.clamp(camera.pitch-dy*scale,-.83,.51)
    }
    document.addEventListener('pointerlockchange',()=>{
      if(document.pointerLockElement!==canvas)lostPointerAt=performance.now()
    })
    document.addEventListener('mousemove',e=>{
      if(session?.phase==='walk' && !session.paused && document.pointerLockElement===canvas)turn(e.movementX,e.movementY,.0028)
    })
    canvas.addEventListener('pointerdown',e=>{
      if(!session || session.phase!=='walk' || session.paused || !session.scene3d)return
      pointer={id:e.pointerId,x:e.clientX,y:e.clientY,type:e.pointerType,moved:false}
      canvas.setPointerCapture?.(e.pointerId)
      focusCanvas()
    })
    canvas.addEventListener('pointermove',e=>{
      if(!session || session.paused || pointer?.id!==e.pointerId || document.pointerLockElement===canvas)return
      const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y
      pointer.moved||=Math.abs(dx)+Math.abs(dy)>1
      turn(dx,dy,e.pointerType==='touch'?.0042:.0033)
      pointer.x=e.clientX;pointer.y=e.clientY
    })
    canvas.addEventListener('pointerup',e=>{
      if(pointer?.type==='mouse' && !pointer.moved)requestTurn()
      if(pointer?.id===e.pointerId)pointer=null
    })
    canvas.addEventListener('pointercancel',()=>pointer=null)
    canvas.addEventListener('webglcontextlost',e=>{
      e.preventDefault()
      renderer=null
      if(session){
        session.scene3d=false
        session.phase='walk'
        transition.hidden=true
        view.classList.add('upper-fallback')
        controls.textContent='简化画面 · 点击路标前进'
      }
    })
    return {
      showEntrance:segment=>{entry.hidden=segment!=='上游'},
      leave
    }
  }
  window.UpperExplore={attach}
})()
