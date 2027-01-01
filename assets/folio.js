function setupFolio({loadTalk,byCid,byMid,pics,B,M,K,talk,museum,esc,reducedMotion}){

const $=s=>document.querySelector(s)
const home=$('#view-home'),body=document.body
const blocked=()=>document.hidden||!!$('dialog[open]')
const overlayWatch=new MutationObserver(()=>{
 const was=body.classList.contains('overlay-open'),open=!!$('dialog[open]')
 if(open===was)return
 body.classList.toggle('overlay-open',open)
 document.dispatchEvent(new Event('overlaychange'))
})
document.querySelectorAll('dialog').forEach(d=>overlayWatch.observe(d,{attributes:true,attributeFilter:['open']}))

// 封面意象与实物档案分开。指针停留、阅读弹窗或切换标签页时暂停。
const covers=[
 ['623','西周','晋侯鸟尊','B0167'],['188','东汉','铜奔马','B0046'],['181','新石器时代','鲵鱼纹彩陶瓶','B0047']
]
const scenes=[...home.querySelectorAll('.scene')],index=$('.relic-index')
let slide=0,carousel
function carouselState(){
 const paused=blocked()||reducedMotion.matches||!home.classList.contains('active')||
 home.matches(':has(.hero-orbit:focus-within)')||matchMedia('(hover:hover)').matches&&home.matches(':has(.hero-orbit:hover,.inspect-piece:hover)')
 if(paused)carousel?.pause()
 else carousel?.play()
}
function display(i){
 slide=(i+3)%3
 const [id,era,name]=covers[slide]
 home.dataset.slide=id
 scenes.forEach((el,j)=>el.classList.toggle('on',j===slide))
 index.querySelector('span').textContent=era
 index.querySelector('strong').textContent=name+' ↗'
 $('.inspect-piece').setAttribute('aria-label','查看'+name+'馆藏原图和故事')
 carousel?.cancel()
 carousel=index.querySelector('i').animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:15000,fill:'both'})
 carousel.onfinish=()=>display(slide+1)
 carouselState()
}
$('.hero-orbit button:first-child').onclick=()=>display(slide-1)
$('.hero-orbit button:last-child').onclick=()=>display(slide+1)
index.onclick=$('.inspect-piece').onclick=async()=>{
 const id=covers[slide][3]
 try{await loadTalk();if(home.classList.contains('active')&&!blocked())talk(id)}
 catch{$('.speak').click()}
}
for(const el of [$('.hero-orbit'),$('.inspect-piece')]){
 for(const event of ['pointerenter','pointerleave','focusin','focusout'])el.addEventListener(event,()=>queueMicrotask(carouselState))
}
new MutationObserver(carouselState).observe(home,{attributes:true,attributeFilter:['class']})
for(const event of ['visibilitychange','overlaychange'])document.addEventListener(event,carouselState)
reducedMotion.addEventListener('change',carouselState)
display(0)

// 以下展签只摘编自随站档案，编号直接关联本地原图、原文与对话。
const chapters=[
 ['新石器','0047','鲵鱼的身体顺着瓶腹弯曲，尾巴折向一侧。仔细看它的头和前肢，竟能辨出人脸和手指的模样。几笔黑彩，把水里的生灵留在了陶土上。'],
 ['商','0202','双眼圆睁，尖喙微曲，双足与垂下的尾羽稳稳托住器身。这只青铜鸮是一件酒器，出土于安阳殷墟妇好墓。墓主人妇好曾统率军队出征。'],
 ['西周','0167','一只小鸟立在凤鸟背上，恰好成了提起器盖的捉手。盖内和腹底的铭文“晋侯作向太室宝尊彝”，道出了这件礼器在宗庙祭祀中的用途。'],
 ['春秋','0204','壶盖上两层莲瓣向外舒展，一只白鹤从花心探出，张开双翅，引颈欲鸣。整件铜壶通高一百一十七厘米，最轻盈的一笔落在了最高处。'],
 ['秦','0147','头戴鹖冠，身披鱼鳞甲，双手交叠在身前。这位身高一米九七的军吏，属于秦兵马俑中级别最高的将领。端详他的冠与甲，便能辨认出身份。'],
 ['东汉','0030','右脚蹬出，左腿蜷起，嘴巴大张，仰面笑得正欢。两千年前的匠人把说唱艺人表演时的一个瞬间捏进陶土，连观众都仿佛能听见他的笑声。'],
 ['北魏','0108','先找出金牌上的两只羊，再数数它们身旁的圆轮。双羊和五轮被织进同一幅图案，这件出土于呼和浩特的饰牌留下了北魏文化交融的印记。'],
 ['唐','0132','金碗的外壁如一朵盛开的莲花。工匠在碗壁上捶出上下两层莲瓣，每层十片，又在花瓣里錾出鸳鸯、野鸭等动物的身影。'],
 ['五代','0136','凤凰伏在壶顶，母狮张口作壶流。看似严丝合缝的壶盖其实打不开。把壶倒过来，底部藏着一个梅花形小孔，水便从这里注入。'],
 ['北宋','0208','细长的瓶颈向上舒展，圆润的瓶腹托起一抹天蓝。它出土于河南宝丰清凉寺村汝官窑遗址。迎着光细看，釉色下还藏着刻出的花纹。'],
 ['元','0125','饱满的罐腹上，牡丹沿着枝蔓一朵朵绽开。它在包头燕家梁村平整土地时重见天日，七年后又被文物工作者发现，最终入藏包头博物馆。'],
 ['明','0003','这尊观音像原藏于青海瞿昙寺，由明永乐皇帝朱棣布施。造像高一百四十六厘米，通体鎏金。繁复的冠饰下，面容宁静，唇边带着淡淡笑意。'],
 ['清','0111','一串串珊瑚垂在银饰旁，松石、玛瑙点缀其间。这件察哈尔蒙古族妇女的头饰高六十六厘米，宽二十七厘米。细看珠串的排列，能发现色彩与节奏的呼应。']
]
const cutouts=new Set(['0202','0204','0030','0208'])
const chars='一二三四五六七八九十'
const cn=i=>i<10?chars[i]:'十'+chars[i-10]
const create=(w,h)=>{const el=document.createElement('canvas');el.width=w;el.height=h;return el}
const ink='#172f39',gold='#96602b',red='#993b25',tau=Math.PI*2
const brush='"STXingkai","KaiTi","Kaiti SC","STKaiti",serif',song='"SimSun","Songti SC",serif'
function line(g,x,y,a,b,color,w=1){
 g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke()
}
function ring(g,x,y,r,color,w=1){
 g.beginPath();g.arc(x,y,r,0,tau);g.lineWidth=w;g.strokeStyle=color;g.stroke()
}
function label(g,s,x,y,size,color=ink,font=brush,max=400,bold=false){
 g.textAlign='center';g.textBaseline='middle';g.font=(bold?'bold ':'')+size+'px '+font;g.fillStyle=color;g.fillText(s,x,y,max)
}
function rng(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
function mountains(g,side){
 const rand=rng(side<0?179:362)
 g.save()
 if(side>0){g.translate(500,0);g.scale(-1,1)}
 for(let k=0;k<6;k++){
  const y0=450+k*22
  const mist=g.createLinearGradient(0,y0-60,0,y0+26)
  mist.addColorStop(0,'rgba(30,72,76,'+(.08+k*.042)+')');mist.addColorStop(1,'#27465300')
  g.fillStyle=mist;g.beginPath();g.moveTo(0,560)
  let noise=0
  for(let x=0;x<=500;x++){
   noise=noise*.94+(rand()-.5)*4
   const y=y0+21*Math.sin(x*.025+3*k)+8*Math.cos(x*.048+k*1.8)+noise+Math.sin(x*.17)*2-69*Math.exp(-x/75)+28*Math.sin(Math.PI*x/500)
   g.lineTo(x,y)
  }
  g.lineTo(500,560);g.closePath();g.fill()
 }
 g.restore()
}
let stock
function paper(){
 if(stock)return stock
 stock=create(1000,1120)
 const g=stock.getContext('2d',{willReadFrequently:true})
 const color=g.createRadialGradient(490,430,70,500,520,720)
 color.addColorStop(0,'#fff9e9');color.addColorStop(.72,'#f8eed6');color.addColorStop(1,'#e6cd9e')
 g.fillStyle=color;g.fillRect(0,0,1000,1120)
 const pixels=g.getImageData(0,0,1000,1120),rand=rng(893)
 for(let i=0;i<pixels.data.length;i+=4){
  const n=rand()*10-5
  for(let j=0;j<3;j++)pixels.data[i+j]+=n
 }
 g.putImageData(pixels,0,0)
 for(let i=0;i<6200;i++){
  const x=rand()*1000,y=rand()*1120
  line(g,x,y,x+rand()*13-4,y+rand()*9-4,i%2?'#79431d12':'#fff8d848',rand()*2)
 }
 return stock
}
function frame(g){
 g.lineWidth=1.5;g.strokeStyle='#99682697';g.strokeRect(23,22,454,516)
 g.lineWidth=.8;g.strokeRect(28,27,444,506)
 for(let i of [1,-1])for(let j of [1,-1]){
  g.save();g.translate(i>0?23:477,j>0?22:538);g.scale(i,j);g.strokeStyle='#95662d';g.lineWidth=1.5
  g.stroke(new Path2D('M0 40H10V19H29V9H19V29H9V19H19V9H40'));g.restore()
 }
}
// 纸张随书脊起伏，静态印刷层整幅绘制，避免逐条投影时字形和照片边缘发虚。
const grounds=new Map()
function ground(side){
 if(grounds.has(side))return grounds.get(side)
 const page=create(1000,1120),g=page.getContext('2d')
 g.scale(2,2);g.drawImage(paper(),0,0,500,560);mountains(g,side);frame(g)
 const light=g.createLinearGradient(side<0?500:0,0,side<0?0:500,0)
 for(const [pos,c] of [[0,'#462812ac'],[.013,'#72481c72'],[.047,'#99662933'],[.13,'#ceab6304'],[.36,'#fffbed14'],[.87,'#d89c3c05'],[1,'#96602326']])light.addColorStop(pos,c)
 g.fillStyle=light;g.fillRect(0,0,500,560)
 grounds.set(side,page)
 return page
}
function mounted(g,x,y,w,h){
 g.save()
 g.shadowColor='#42270f45';g.shadowBlur=20;g.shadowOffsetY=10
 g.fillStyle='#fff6dc';g.fillRect(x-9,y-9,w+18,h+18);g.restore()
 g.lineWidth=1;g.strokeStyle='#ae8448';g.strokeRect(x-9,y-9,w+18,h+18)
 g.strokeStyle='#866538';g.strokeRect(x-2,y-2,w+4,h+4)
 for(const a of [1,-1])for(const b of [1,-1]){
  g.save();g.translate(a===1?x-9:x+w+9,b===1?y-9:y+h+9);g.scale(a,b)
  g.fillStyle='#22454a'
  g.fill(new Path2D('M-1 -1H34L27 6H6V27L-1 34Z'))
  g.strokeStyle='#eed49d';g.lineWidth=1
  g.stroke(new Path2D('M2 24V2H24'));g.restore()
 }
}
function photoPage(item,photo,small){
 const sheet=create(1000,1120),g=sheet.getContext('2d')
 g.scale(2,2)
 const cx=250,cy=264
 if(cutouts.has(item.code)){
  const glow=g.createRadialGradient(cx,cy,40,cx,cy,191)
  glow.addColorStop(0,'#fff9e3');glow.addColorStop(.95,'#d7b47064');glow.addColorStop(1,'#e4ab5e1c')
  g.fillStyle=glow;g.beginPath();g.arc(cx,cy,183,0,tau);g.fill()
  for(const r of [168,181,187])ring(g,cx,cy,r,'#a5752b99',.9)
  for(let n=0;n<120;n++){
   const a=tau*n/120,x=Math.cos(a),y=Math.sin(a),r=n%5?178:171
   line(g,cx+181*x,cy+181*y,cx+r*x,cy+r*y,'#9a672f90',1.2)
  }
  g.save();g.translate(cx,433);g.scale(1,.1)
  const shade=g.createRadialGradient(0,0,0,0,0,125);shade.addColorStop(0,'#3b241599');shade.addColorStop(1,'#40210a00')
  g.fillStyle=shade;g.fillRect(-125,-125,250,250);g.restore()
 }
 if(photo?.naturalWidth){
  const cut=cutouts.has(item.code),s=Math.min((cut?352:378)/photo.naturalWidth,(cut?356:338)/photo.naturalHeight)
  const w=s*photo.naturalWidth,h=s*photo.naturalHeight,x=cx-w/2,y=cy-h/2
  if(!cut)mounted(g,x,y,w,h)
  g.save();g.imageSmoothingQuality='high'
  if(cut){g.shadowColor='#3f241644';g.shadowBlur=22;g.shadowOffsetY=17;g.shadowOffsetX=9}
  g.drawImage(photo,x,y,w,h);g.restore()
 }else label(g,'暂时无法载入原图',250,260,23)
 label(g,'河 出 图   ·   藏 珍',250,57,small?30:21,gold)
 if(!small)for(const d of [-1,1])line(g,250+d*92,56,250+d*155,56,'#af82467d')
 label(g,item.m.博物馆名称,250,small?481:473,small?33:23,ink,song,368,true)
 if(!small)label(g,'图源  '+item.p.署名+'  ·  授权'+(item.p.授权||'待核实'),250,505,16,'#594930',song,380)
 return sheet
}
function textPage(item,small){
 const sheet=create(1000,1120),g=sheet.getContext('2d')
 g.scale(2,2)
 const era=item.i===0?'新石器时代':item.era
 label(g,'第 '+cn(item.i)+' 卷',250,small?86:58,small?34:20,gold)
 label(g,era,250,small?192:119,small?83:55,red,brush,small?380:292)
 const y=small?277:165
 for(let j of [-1,1]){
  const fade=g.createLinearGradient(250,0,250+j*171,0)
  fade.addColorStop(0,'#996322');fade.addColorStop(1,'#b28c4c00')
  line(g,250+j*13,y,250+j*171,y,fade,1.5)
 }
 g.fillStyle=gold;g.save();g.translate(250,y);g.rotate(Math.PI/4);g.fillRect(-4,-4,8,8);g.restore()
 const title=item.c[K]
 if(small){
  const split=item.code==='0111'?6:title.length-4
  const lines=title.length>7?[title.slice(0,split),title.slice(split)]:[title]
  lines.forEach((s,i)=>label(g,s,250,lines.length===1?365:336+i*65,52,ink,brush,388))
  label(g,item.m.省区+'  ·  '+item.c.珍贵等级,250,474,31,gold,song)
 }else{
  label(g,title,250,211,title.length>9?35:39,ink,brush,391)
  const words=[...item.intro],lines=[]
  while(words.length){
   let n=item.intro.length<60?16:18
   if(words.length<=18)n=words.length
   if(/[，。；”！？、]/.test(words[n]))n--
   if(words[n-1]==='“')n--
   lines.push(words.splice(0,n).join(''))
  }
  g.font='21px "KaiTi","Kaiti SC","STKaiti",'+song;g.fillStyle='#203238';g.textAlign='left'
  lines.forEach((s,i)=>g.fillText(s,item.intro.length<60?78:61,(lines.length===3?282:266)+i*36,378))
  label(g,item.m.省区+'  ·  '+item.c['类别(平台统一)']+'  ·  '+item.c.珍贵等级,250,422,18,'#70441d',song)
 }
 return sheet
}

// 书脊为原点，纸页随翻动角度弯曲。按透视距离投影每条纸带，背面使用下一张的纹理。
function project(u,side,angle=0){
 const lift=Math.sin(angle)
 // 沿纸面弧长积分。书根先动，外缘滞后，落页时曲率自然归零。
 const curl=lift*(.76+.21*Math.cos(angle))
 const arc=.62*u*curl
 const bend=angle+.49*curl-arc
 const reach=u*(arc<.0001?1:Math.sin(arc)/arc)
 const z=475*reach*Math.sin(bend)+32*Math.sin(u*Math.PI*.94)+12*u
 const k=2350/(2350-z*(1-.38*lift))
 const x=side*490*reach*Math.cos(bend)*k
 const y=10-(.27-.22*lift)*z+(1-u)**8*9
 const skew=side*21*u*u*lift*lift
 return {x,top:y-277*k,bottom:y+277*k,skew}
}
function path(g,side,depth,expand){
 g.beginPath()
 for(let i=0;i<=70;i++){
  const v=project(i/70,side)
  g.lineTo(v.x*(1+expand),v.top+depth-expand*220)
 }
 for(let i=70;i>=0;i--){
  const v=project(i/70,side)
  g.lineTo(v.x*(1+expand),v.bottom+depth+expand*220)
 }
 g.closePath()
}
function binding(g,page,total){
 for(const side of [-1,1]){
  g.save()
  const thick=14+15*(side<0?page:total-page-1)/total
  path(g,side,25,.043);g.fillStyle='#061022';g.fill();g.strokeStyle='#24170d';g.lineWidth=5;g.stroke()
  path(g,side,17,.042);g.fillStyle='#183149';g.fill();g.strokeStyle='#cea564';g.lineWidth=2.2;g.stroke()
  path(g,side,16,.034);g.strokeStyle='#f9d687';g.lineWidth=.9;g.stroke()
  for(let i=14;i>0;i--){
   path(g,side,i*thick/14,.00154*i)
   g.fillStyle=['#a27646','#f6dfa9','#caab75','#edcf91'][i%4];g.fill()
   g.lineWidth=.7;g.strokeStyle='#876038';g.stroke()
  }
  g.restore()
 }
 const spine=g.createLinearGradient(-16,0,16,0)
 spine.addColorStop(0,'#46351e');spine.addColorStop(.54,'#a78045');spine.addColorStop(1,'#432818')
 g.fillStyle=spine;g.beginPath();g.ellipse(0,314,16,6,0,0,tau);g.fill()
 const silk=g.createLinearGradient(-372,0,-339,0)
 silk.addColorStop(0,'#701c11');silk.addColorStop(.35,'#bb3b28');silk.addColorStop(1,'#7e201b')
 g.fillStyle=silk;g.beginPath();g.moveTo(-371,280);g.lineTo(-339,280);g.lineTo(-342,336);g.lineTo(-357,324);g.lineTo(-374,336);g.fill()
 line(g,-368,285,-371,329,'#edb773',1);line(g,-342,286,-345,329,'#edb773',1)
}
function leaf(g,side,front,back,angle=0){
 const turning=angle>0
 const matrix=g.getTransform()
 const slices=turning?Math.min(180,Math.ceil(106*matrix.a)):224
 const paperFace=turning?front:ground(side)
 const overlap=.68/matrix.a
 const lift=Math.sin(angle)
 const curl=lift*(.76+.21*Math.cos(angle))
 let a=project(0,side,angle)
 g.save()
 for(let i=0;i<slices;i++){
  const u=(i+.5)/slices,b=project((i+1)/slices,side,angle)
  const dx=b.x-a.x,face=dx*side>=0?paperFace:back
  if(!face||Math.abs(dx)<.012){a=b;continue}
  const x=Math.min(a.x,b.x),w=Math.abs(dx),y=(a.top+b.top)*.5,h=(a.bottom+b.bottom)*.5-y
  const source=dx>0?i:slices-1-i
  if(turning){
   // 倾斜量向外角逐渐增加，纸面两角有轻微时间差。采样留边避免拼缝。
   const slope=-(a.skew+b.skew)/h
   const pad=overlap+Math.abs(a.skew-b.skew)*.55
   const sw=face.width/slices,bleed=Math.min(sw*.42,sw*pad/(2*w))
   g.setTransform(matrix)
   g.transform(1,0,slope,1,x+(a.skew+b.skew)*.5,y)
   g.drawImage(face,source*sw-bleed,0,sw+2*bleed,face.height,-pad*.5,0,w+pad,h)
   const tangent=angle+curl*(.49-1.24*u)
   const shade=lift*(.24*(1-Math.abs(Math.cos(tangent)))+.12*(1-u))
   g.fillStyle='rgba(69,34,10,'+shade.toFixed(3)+')'
   g.fillRect(-pad*.5,0,w+pad,h)
  }else g.drawImage(face,source*face.width/slices,0,face.width/slices,face.height,x,y,w+overlap,h)
  a=b
 }
 if(!turning){
  g.imageSmoothingQuality='high'
  g.drawImage(front,side<0?-500:0,-280,500,560)
 }
 g.restore()
}
function foldedFace(layer,side){
 const page=create(1000,1120),g=page.getContext('2d')
 g.drawImage(ground(side),0,0)
 // 按静止纸面的投影反算图文位置，翻起、落下时图文不跳动。
 const offset=side>0?0:500
 for(let i=0;i<200;i++){
  const a=project(i/200,side),b=project((i+1)/200,side)
  const x=(offset+Math.min(a.x,b.x))*2,y=a.top+b.top+560
  const w=2*Math.abs(b.x-a.x),h=a.bottom+b.bottom-a.top-b.top
  g.drawImage(layer,x,y,w,h,(side>0?i:199-i)*5,0,5,1120)
 }
 return page
}
function paintCover(g){
 g.fillStyle='#12334a';g.fillRect(0,0,500,560)
 for(let i=0;i<500;i+=3)line(g,i,0,i,560,'#ddbc8014')
 g.strokeStyle='#d4ac66';g.lineWidth=3;g.strokeRect(26,25,448,510)
 g.lineWidth=1;g.strokeRect(32,31,436,498)
 for(let r of [142,150,154])ring(g,250,274,r,'#d7b16c')
 label(g,'河出图',250,265,66,'#f4dda6','RiverBrush,'+brush)
 label(g,'黄 河 藏 珍',250,344,22,'#f4dda6')
}
function open(initial,savePage){
 const canvas=$('.codex'),ctx=canvas.getContext('2d'),shell=$('.folio-shell'),epoch=$('.epoch')
 const ctl=new AbortController(),listen=(el,type,fn)=>el.addEventListener(type,fn,{signal:ctl.signal})
 const percent=$('.folio-count'),auto=$('.folio-auto'),zoom=$('.folio-zoom')
 const size=matchMedia('(max-width:760px)')
 let items=[],index=1,current,small=size.matches,busy=true,frame=0,loopTimer,autoOn=false,focus=false
 let baseLayer,frontFace,backFace,direction=1,angle=0,target,task=0,gesture,skip=false
 let prepared
 const disposed=()=>ctl.signal.aborted
 const cache=new Map()
 function adjust(){
  const scale=Math.min(2,devicePixelRatio*1.8)
  const w=Math.round(canvas.clientWidth*scale)
  if(w<1||w===canvas.width)return
  canvas.width=w;canvas.height=Math.round(w*790/1120)
  if(current)draw()
 }
 const resize=new ResizeObserver(adjust)
 resize.observe(canvas)
 function draw(){
  const k=canvas.width/1120
  ctx.setTransform(k,0,0,k,canvas.width/2,435*k)
  ctx.clearRect(-565,-440,1130,800)
  const turning=target&&angle>0
  // 翻动时底页保持静止。两侧纹理与书口只合成一次，每帧只投影活动页。
  if(!turning||baseLayer?.width!==canvas.width){
   const base=turning?create(canvas.width,canvas.height):canvas,g=base.getContext('2d')
   g.setTransform(ctx.getTransform())
   binding(g,index,items.length)
   leaf(g,-1,turning&&direction===-1?target.left:current.left)
   leaf(g,1,turning&&direction===1?target.right:current.right)
   baseLayer=turning?base:null
  }
  if(!turning)return
  ctx.save();ctx.resetTransform();ctx.drawImage(baseLayer,0,0);ctx.restore()
  // 同一片阴影随纸边经过书脊，纸页越高，半影越柔和。
  const edge=project(1,direction,angle),lift=Math.sin(angle)
  const radius=26+162*lift
  const center=edge.x*.91+lift*39
  for(const side of [-1,1]){
   ctx.save()
   path(ctx,side,0,0);ctx.clip()
   const shade=ctx.createLinearGradient(center-radius,0,center+radius,0)
   shade.addColorStop(0,'#31140700');shade.addColorStop(.46,'#34190687');shade.addColorStop(1,'#31140700')
   ctx.globalAlpha=Math.sqrt(lift);ctx.fillStyle=shade
   ctx.fillRect(-510,-320,1020,650)
   ctx.restore()
  }
  leaf(ctx,direction,frontFace,backFace,angle)
  ctx.save();ctx.globalAlpha=lift
  line(ctx,edge.x+edge.skew,edge.top,edge.x-edge.skew,edge.bottom,'#fff1cd',1.3)
  ctx.restore()
 }
 async function pages(i,preload=false){
  const item=items[i],narrow=small
  const key=i+':'+narrow
  if(cache.has(key))return cache.get(key)
  const img=new Image();img.src=item.p.路径
  try{await img.decode()}catch{}
  if(disposed()||preload&&(busy||narrow!==small))return
  const pair={left:photoPage(item,img,narrow),right:textPage(item,narrow)}
  if(cache.size>=4)cache.delete(cache.keys().next().value)
  cache.set(key,pair);return pair
 }
 function show(i){
  const item=items[i]
  for(const [j,b] of [...epoch.children].entries()){
   b.setAttribute('aria-current',i===j?'step':'false')
   if(j===i&&epoch.scrollWidth>epoch.clientWidth)epoch.scrollTo({left:b.offsetLeft-(epoch.clientWidth-b.clientWidth)/2,behavior:reducedMotion.matches?'instant':'smooth'})
  }
  percent.textContent=String(i+1).padStart(2,'0')+'  /  '+items.length
  $('.folio-caption').innerHTML='<h2>'+esc(item.c[K])+'</h2><p>'+esc(item.intro)+'</p><small>图源　'+esc(item.p.署名)+' · 授权'+esc(item.p.授权)+'</small>'
  zoom.setAttribute('aria-label','放大'+item.c[K]+'原图')
  $('.folio-museum').title=item.m.博物馆名称
 }
 function schedule(){
  clearTimeout(loopTimer)
  if(!busy&&autoOn&&!blocked()&&!disposed())loopTimer=setTimeout(()=>go(index+1,1),10000)
 }
 function autoplay(on){
  autoOn=on
  auto.innerHTML=on?'<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>暂停翻页':'<svg viewBox="0 0 24 24"><path d="M6 4v16l13-8z"/></svg>自动翻页'
  auto.setAttribute('aria-pressed',String(on));schedule()
 }
 function finish(i,pages,first){
  index=i;current=pages;angle=0;target=frontFace=backFace=null;busy=false;draw()
  shell.classList.remove('turning')
  if(!first)savePage(i+1)
  schedule()
  if(!reducedMotion.matches)prepareNext()
 }
 function prepareNext(){
  // 只在阅读间隙预绘沿翻书方向的下一面，连续翻阅无需等待图像解码。
  const request=task,i=(index+direction+items.length)%items.length
  const idle=()=>!disposed()&&!blocked()&&!busy&&request===task
  window.requestIdleCallback?.(async()=>{
   if(!idle())return
   const next=await pages(i,true)
   if(!idle()||!next)return
   const layer=direction>0?next.left:next.right
   prepared={layer,face:foldedFace(layer,-direction)}
  })
 }
 async function go(n,dir=0,first=false){
  if(!items.length||(!first&&busy))return
  const i=(n+items.length)%items.length
  if(!first&&i===index)return
  const request=++task
  busy=true;clearTimeout(loopTimer)
  const next=await pages(i)
  if(disposed()||request!==task)return
  show(i)
  shell.classList.add('ready')
  if(reducedMotion.matches)return finish(i,next,first)
  if(first){
   const cover=create(500,560)
   paintCover(cover.getContext('2d'))
   current={left:next.left,right:cover}
  }
  baseLayer=null
  target=next;direction=dir||Math.sign(i-index)
  frontFace=first?current.right:foldedFace(direction===1?current.right:current.left,direction)
  const layer=direction===1?target.left:target.right
  backFace=prepared?.layer===layer?prepared.face:foldedFace(layer,-direction)
  prepared=null
  shell.classList.add('turning')
  const duration=first?1080:785
  let elapsed=0,last
  function tick(t){
   // 只累计实际呈现的翻页时间，首次解码和切回窗口时不会跳过半页。
   if(last!==undefined)elapsed+=Math.min(48,t-last)
   last=t
   const p=Math.min(1,elapsed/duration)
   if(p>=1||reducedMotion.matches||blocked())return finish(i,next,first)
   // 中段匀速掠过书脊，首尾平滑加减速。首帧也复用静止的底页。
   const ramp=.22
   const progress=p<ramp?p*p/(2*ramp):p>1-ramp?1-ramp-(1-p)**2/(2*ramp):p-ramp*.5
   angle=Math.max(.00001,Math.PI*progress/(1-ramp))
   draw()
   frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
 }
 function focusBook(on){
  focus=on;body.classList.toggle('folio-focus-mode',on)
  $('.folio-focus').lastChild.nodeValue=on?'退出沉浸':'沉浸阅读'
  $('.folio-focus').setAttribute('aria-pressed',String(on))
  if(on)scrollTo(0,0)
 }
 const active=()=>!busy&&!blocked()&&items.length
 listen($('.folio-focus'),'click',()=>focusBook(!focus))
 listen(auto,'click',()=>autoplay(!autoOn))
 listen($('.leaf-next'),'click',()=>go(index+1,1))
 listen($('.leaf-prev'),'click',()=>go(index-1,-1))
 listen($('.folio-chat'),'click',()=>{if(active())talk(items[index].c[B])})
 listen($('.folio-museum'),'click',()=>{if(active())museum(items[index].c[M])})
 listen(zoom,'click',()=>{
  if(skip||!active())return
  const item=items[index]
  if(window.openRelicImage)window.openRelicImage(item.p.路径,item.c[K])
  else talk(item.c[B])
 })
 listen(document,'keydown',e=>{
  if(blocked()||e.altKey||e.ctrlKey||e.metaKey)return
  if(e.key==='Escape'&&focus){focusBook(false);return}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault()
   const dir=e.key==='ArrowRight'?1:-1;go(index+dir,dir)
  }
 })
 const zone=$('.codex-frame')
 listen(zone,'pointerdown',e=>{
  if(!active()||e.target.closest('.folio-buttons')||!e.isPrimary)return
  gesture={x:e.clientX,y:e.clientY,id:e.pointerId};skip=false
 })
 listen(window,'pointerup',e=>{
  if(e.pointerId!==gesture?.id)return
  const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;gesture=null
  if(Math.abs(dx)>Math.max(38,Math.abs(dy)*1.4)){
   skip=true;setTimeout(()=>skip=false,200)
   const d=Math.sign(-dx);go(index+d,d)
  }
 })
 listen(window,'pointercancel',()=>gesture=null)
 listen(document,'visibilitychange',schedule)
 listen(document,'overlaychange',schedule)
 listen(reducedMotion,'change',()=>{if(reducedMotion.matches)autoplay(false)})
 listen(size,'change',async()=>{
  small=size.matches
  if(!items.length)return
  const request=++task
  cancelAnimationFrame(frame);busy=true
  const next=await pages(index)
  if(!disposed()&&request===task){show(index);finish(index,next,true)}
 })
 async function start(){
  shell.classList.remove('ready','turning');epoch.replaceChildren();autoplay(false)
  adjust()
  await loadTalk()
  if(disposed())return
  items=chapters.map(([era,code,intro],i)=>{
   const c=byCid.get('B'+code),p=pics.get('B'+code)
   if(!c||!p?.路径)return null
   return {era,code,intro,i,c,p,m:byMid.get(c[M])}
  }).filter(Boolean)
  if(!items.length)throw Error('缺少书页资料')
  index=items.length>1?1:0
  if(Number.isInteger(+initial)&&initial>0&&initial<=items.length)index=Number(initial)-1
  items.forEach(({era},i)=>{
   const b=document.createElement('button');b.textContent=era
   b.title=items[i].c[K];b.onclick=()=>go(i)
   if(era==='新石器')b.setAttribute('aria-label','新石器时代')
   epoch.appendChild(b)
  })
  await go(index,1,true)
 }
 start().catch(e=>{
  console.error(e);epoch.innerHTML='<button data-goto="book">书页载入失败，点此重试</button>'
 })
 return ()=>{
  ctl.abort();resize.disconnect();clearTimeout(loopTimer);cancelAnimationFrame(frame)
  epoch.replaceChildren();cache.clear();focusBook(false)
  shell.classList.remove('ready','turning');canvas.width=1
 }
}
return {open}
}



