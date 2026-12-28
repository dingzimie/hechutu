(() => {
  'use strict'
  const pathX = z => 2.2 * Math.sin(z / 18) + .027 * z
  const bankX = z => pathX(z) + 3.2 + .42 * Math.sin(z / 5)
  const channelX = z => bankX(z) + 6.2 + 1.15 * Math.sin(z / 11)
  const boatY = 1.05
  const trailY = z => .33 + .13 * Math.sin(z / 8)
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
  const mix = (a, b, t) => a + (b - a) * t
  const smooth = (a, b, v) => { const t = clamp((v-a)/(b-a),0,1); return t*t*(3-2*t) }
  const elevation = (x,z) => {
    const side = x - pathX(z)
    const grain = .09 * Math.sin(x * 2.7 + z * .6) * Math.cos(z * 2.4) + .13 * Math.sin(x * .58 - z * .48)
    return trailY(z) + grain * smooth(1.1,3.2,Math.abs(side))
      + smooth(2.1,29,-side) * (8 + 5 * Math.sin(z * .105) + 3 * Math.cos(x * .3 - z * .2))
      - smooth(1.4,3.5,side) * .74
  }

  const vertex = `
    precision highp float;
    precision mediump int;
    attribute vec3 point, normal;
    attribute float variation;
    uniform vec3 eye;
    uniform vec4 angles, vessel;
    uniform vec2 lens;
    uniform float mirror, seconds, viewportHeight, discoveries;
    uniform int mode;
    varying vec3 position, norm, local;
    varying float tone;
    void main(){
      local=point;
      position=point;
      norm=normal;
      tone=variation;
      if(mode==3){gl_Position=vec4(point.xy,.999,1.);return;}
      if(mode==5 || mode==8){
        position.xz=vessel.xy+vec2(point.x*vessel.w+point.z*vessel.z,point.z*vessel.w-point.x*vessel.z);
        position.y+=.017*sin(seconds*1.54)+.006*point.z*sin(seconds*2.12);
      }
      if(mode==9){
        float phase=variation+seconds*.72;
        position+=vec3(.48*sin(phase),.24*cos(phase*1.7),.39*cos(phase));
        tone=.55+.45*sin(phase*2.9);
      }
      if(mode==10 || mode==11){
        float group=floor(point.z/100.);
        position.z-=100.*group;
        if(discoveries<group){gl_Position=vec4(2.,2.,2.,1.);return;}
        position.y+=.45*sin(seconds*.58+point.z*.035);
        position.x+=.63*sin(seconds*.42+group);
      }
      vec3 d=position-eye;
      if(mirror>0.) d.y=-.28-position.y-eye.y;
      float x=d.x*angles.x-d.z*angles.y;
      float front=d.x*angles.y+d.z*angles.x;
      float y=d.y*angles.z-front*angles.w;
      float z=d.y*angles.w+front*angles.z;
      gl_Position=vec4(x*lens.x,y*lens.y,1.0005*z-.21,z);
      gl_PointSize=clamp(viewportHeight*lens.y*normal.x/max(.1,z),2.,210.);
    }`
  const fragment = `
    precision highp float;
    precision mediump int;
    uniform vec3 eye;
    uniform vec4 angles, vessel;
    uniform vec2 lens, viewport;
    uniform float seconds, completed, speed, mirror;
    uniform sampler2D reflection;
    uniform int mode;
    varying vec3 position, norm, local;
    varying float tone;
    const vec3 moon=vec3(.324,.338,.885);
    const vec3 haze=vec3(.42,.612,.795);
    float hash(vec2 p){
      p=fract(p*vec2(.1031,.11369));
      p+=dot(p,p.yx+19.19);
      return fract(p.x*p.y*41.7);
    }
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    float clouds(vec2 p){
      return .53*noise(p)+.26*noise(p*2.1)+.14*noise(p*4.2)+.07*noise(p*8.4);
    }
    vec3 sky(vec3 ray){
      float up=max(0.,ray.y);
      vec3 color=mix(vec3(.013,.031,.105),vec3(.274,.503,.79),exp(-up*5.6));
      vec3 lunar=normalize(moon);
      float radius=length(ray-lunar);
      color+=vec3(.46,.60,.79)*exp(-radius*7.)+vec3(.16,.24,.31)*exp(-radius*2.7);
      vec2 st=vec2(atan(ray.x,ray.z),ray.y)*165.;
      float star=smoothstep(.979,1.,hash(floor(st)))*smoothstep(.11,.36,up);
      color+=star*exp(-length(fract(st)-.5)*6.)*vec3(.86,.91,1.);
      float relief=clouds((ray.xy-lunar.xy)*65.);
      color=mix(color,vec3(1.,1.04,1.1)-.23*smoothstep(.39,.76,relief),1.-smoothstep(.071,.073,radius));
      vec2 wind=ray.xz/(up+.045)*vec2(1.7,3.2)+vec2(seconds*.006,0.);
      float mist=smoothstep(.45,.73,clouds(wind))*.57*smoothstep(.035,.18,up);
      return mix(color,vec3(.25,.39,.6)+.34*exp(-radius*4.),mist);
    }
    vec3 river(vec2 p,float dist){
      float t=seconds;
      vec2 ripple=p*vec2(2.4,6.5);
      float a=noise(ripple+vec2(t*.7,-t*1.8))-.5;
      float b=noise(ripple*2.3+vec2(-t*.65,-t*1.1))-.5;
      float c=sin(p.x*1.4+p.y*4.-t*1.8);
      float wave=(a*.64+b*.36+c*.15)/(1.+dist*.022);
      vec2 uv=gl_FragCoord.xy/viewport;
      vec2 jitter=vec2(.014*b,.095*wave);
      vec3 reflected=texture2D(reflection,clamp(uv+jitter,.001,.999)).rgb;
      vec3 view=normalize(position-eye);
      float grazing=pow(1.-abs(view.y),3.);
      vec3 color=mix(vec3(.016,.083,.145),reflected*vec3(.83,.93,1.),.37+.52*grazing);
      vec3 ray=reflect(view,normalize(vec3(.056*b,1.,.21*wave)));
      float silver=pow(max(dot(ray,normalize(moon)),0.),164.);
      color+=vec3(.67,.85,1.)*silver*(.34+.5*a);
      color+=vec3(.049,.12,.18)*smoothstep(.18,.54,wave);
      vec2 delta=p-vessel.xy;
      float along=dot(delta,vessel.zw);
      float across=abs(dot(delta,vec2(vessel.w,-vessel.z)));
      float spread=.28+max(0.,3.1-along)*.31;
      float wake=abs(across-spread+.12*a);
      float foam=(exp(-wake*14.)+.31*exp(-abs(wake-.24)*21.))*smoothstep(-9.,.5,along)*(1.-smoothstep(2.4,3.2,along));
      color+=vec3(.48,.77,.91)*foam*speed*(.59+b);
      float shine=exp(-abs(p.x-10.)*.76)*smoothstep(58.,69.,p.y)*(1.-smoothstep(77.,84.,p.y));
      return color+vec3(.47,.74,1.)*shine*completed*(.58+.61*wave);
    }
    vec3 material(vec3 p,float shade){
      float grain=noise(p.xz*23.+p.y*9.);
      if(tone<1.5) return vec3(.132,.059,.046)*shade*(.79+grain*.32);
      if(tone<3.5){
        float light=.58+.35*noise(p.xz*3.+p.y*1.4)+.07*grain;
        float vertical=abs(dot(normalize(norm),vec3(.36,.1,-.92)));
        return mix(vec3(.95,.29,.06),vec3(1.24,.89,.46),vertical*light)*light;
      }
      if(tone<4.5) return vec3(.091,.163,.243)*shade*(.83+grain*.33);
      if(tone<5.5){
        vec2 block=vec2((p.x+p.z)*1.4,p.y*3.9);
        block.x+=mod(floor(block.y),2.)*.5;
        float seam=smoothstep(.01,.065,min(fract(block).x,fract(block).y));
        return vec3(.31,.368,.46)*(.48+.35*seam+.2*grain)*shade;
      }
      if(tone<6.5)return vec3(.024,.108,.143)*shade*(.65+grain*.7);
      if(tone<7.5)return vec3(.24,.318,.269)*shade;
      if(tone<8.5){
        float fibres=noise(vec2(p.x*94.,p.z*3.)+noise(p.xz*3.)*1.6);
        float annual=.5+.5*sin(p.x*187.+noise(p.xz*vec2(8.,1.8))*15.);
        return vec3(.275,.135,.065)*(.54+.56*fibres+.24*annual)*shade;
      }
      if(tone<9.5)return vec3(.67,.403,.15)*shade*(.9+.14*grain);
      if(tone<10.5)return vec3(.28,.315,.357)*shade*(.81+.28*grain);
      if(tone<11.5)return vec3(.98,.28,.046);
      return vec3(.032,.031,.041)*shade;
    }
    void main(){
      if(mode==3){
        vec3 v=normalize(vec3(local.x/lens.x,local.y/lens.y,1.));
        float f=v.z*angles.z-v.y*angles.w;
        vec3 ray=vec3(v.x*angles.x+f*angles.y,v.y*angles.z+v.z*angles.w,-v.x*angles.y+f*angles.x);
        if(mirror>0.)ray.y=-ray.y;
        gl_FragColor=vec4(sky(ray),1.);return;
      }
      if(mirror>0. && position.y<-.14)discard;
      if(mode==7 || mode==8 || mode==9 || mode==11){
        float r=length(gl_PointCoord-.5)*2.;
        float glow=max(0.,exp(-r*4.5)-.012);
        if(mode==9)glow=(glow+smoothstep(.82,1.,1.-r))*tone;
        gl_FragColor=vec4(vec3(1.,.54,.155)*glow*(mode==9?1.4:1.),1.);
        return;
      }
      float d=length(position-eye);
      vec2 p=position.xz;
      float fog=1.-exp(-d*.0105);
      vec3 color;
      if(mode==1){
        color=river(p,d);
        fog*=.28;
      }else if(mode==5 || mode==6 || mode==10){
        float shade=.68+.49*abs(dot(normalize(norm),normalize(moon)));
        color=material(local,shade);
        if(mode==5){
          float lamp=length(local-vec3(.435,.75,1.94));
          if(tone>3.5){
            color*=vec3(.32,.56,.94)+vec3(1.44,.94,.43)/(.68+lamp*lamp*2.7);
            float edge=abs(local.x)/max(.05,.86-.23*local.z);
            if(local.y<.23)color*=.97-.48*smoothstep(.45,.98,edge);
            vec2 line=local.xz-vec2(-.18,1.82);
            if(local.y<.15)color*=.48+.52*smoothstep(.16,.31,length(line));
            if(tone>8.5&&tone<9.5)color*=.76+.2*sin((local.x+local.z)*197.);
          }
        }
        if(tone>1.5&&tone<3.5&&mode==6)color+=vec3(.23,.072,.024);
        if(tone>=1.5 && tone<3.5)fog*=.32;
      }else{
        vec3 n=normalize(norm);
        float lam=abs(dot(n,normalize(vec3(.39,.62,.68))));
        vec2 mineral=p+vec2(position.y*.35,position.y*1.27);
        float grain=clouds(mineral*1.8);
        float strata=sin(position.y*14.+noise(p*.56)*7.);
        vec3 base=mix(vec3(.035,.079,.148),vec3(.185,.296,.435),grain);
        if(mode==2)base*=.7+tone*.6;
        if(mode==4)base*=.79;
        color=base*(.48+.73*lam+.09*strata)+vec3(.068,.12,.19)*pow(lam,6.);
        fog+=.11*exp(-abs(position.y)*.31)*smoothstep(7.,55.,d);
      }
      vec3 fogColor=mix(vec3(.135,.277,.464),haze,1.-exp(-d*.006));
      gl_FragColor=vec4(mix(color,fogColor,min(.96,fog)),1.);
    }`

  function create(canvas) {
    const gl = canvas.getContext('webgl', {antialias:true, alpha:false})
    if (!gl) return null
    const program = gl.createProgram()
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(shader))
      }
      gl.attachShader(program, shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    const uniforms=['eye','angles','lens','mode','seconds','completed','vessel','speed','viewport','mirror','viewportHeight','discoveries']
    const u=Object.fromEntries(uniforms.map(name=>[name,gl.getUniformLocation(program,name)]))
    const attributes = ['point','normal','variation'].map(name => gl.getAttribLocation(program,name))
    attributes.forEach(a => gl.enableVertexAttribArray(a))
    const sets = []
    let seed = 10261
    const random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
    const unit = (x,y,z) => {const n=Math.hypot(x,y,z)||1;return [x/n,y/n,z/n]}
    const triangle = (list,a,b,c,v=.45) => {
      const e=b.map((x,i)=>x-a[i]),f=c.map((x,i)=>x-a[i])
      const normal=unit(e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0])
      for(const p of [a,b,c])list.push(...p,...normal,v)
    }
    const mesh = (list,mode) => {
      const buffer=gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(list),gl.STATIC_DRAW)
      sets.push({buffer,mode,length:list.length/7})
    }
    const grid = (nx,nz,sample,mode,shade=()=>.45) => {
      const list=[]
      const points=Array.from({length:nz+1},(_,j)=>Array.from({length:nx+1},(_,i)=>sample(i/nx,j/nz)))
      for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
        const a=points[j][i], b=points[j+1][i], c=points[j][i+1], d=points[j+1][i+1]
        const v=shade()
        triangle(list,a,b,c,v);triangle(list,c,b,d,v)
      }
      mesh(list,mode)
    }
    const sky=[]
    triangle(sky,[-1,-1,0],[1,-1,0],[-1,1,0])
    triangle(sky,[-1,1,0],[1,-1,0],[1,1,0])
    mesh(sky,3)
    grid(47,96,(u,v)=>{
      const z=-29+v*187
      const x=mix(pathX(z)-45,bankX(z)+.5,u)
      return [x,elevation(x,z),z]
    },0)
    grid(49,56,(u,v)=>{
      const z=-35+v*203
      const x=mix(bankX(z)-.18,bankX(z)+39,u)
      return [x,-.14,z]
    },1)
    grid(45,43,(u,v)=>{
      const z=-43+v*245
      const x=mix(bankX(z)+28,94,u)
      const rise=smooth(29,64,x-pathX(z))
      const ridge=10+10*Math.sin(z*.062)+11*Math.abs(Math.sin(z*.043+x*.082))
      return [x,-.7+rise*ridge+rise*2*Math.sin(z*.35+x*.33),z]
    },4,random)
    for(let layer=0;layer<3;layer++){
      grid(66,11,(u,v)=>{
        const x=-137+u*275
        const z=115+layer*48+v*56+8*Math.sin(u*11+layer)
        const shape=Math.pow(Math.max(0,Math.sin(v*Math.PI)),.87)
        const ridge=12+11*Math.sin(x*.066+layer*2)+15*Math.abs(Math.sin(x*.042+layer))+4*Math.sin(x*.23)
        return [x,-2+shape*(ridge+9*layer)+Math.sin(x*.68)*shape*2,z]
      },4,random)
    }
    const rockList=[]
    function rock(x,z,width,height,depth){
      const y=elevation(x,z)-height*.12
      const angle=random()*6.28
      const lower=[],upper=[]
      for(let i=0;i<7;i++){
        const a=angle+i*6.283/7, r=.74+random()*.45
        lower.push([x+Math.cos(a)*width*r,y,z+Math.sin(a)*depth*r])
        upper.push([x+Math.cos(a)*width*r*.76,y+height*(.55+random()*.36),z+Math.sin(a)*depth*r*.75])
      }
      const peak=[x+width*(random()-.5)*.33,y+height,z+depth*(random()-.5)*.33]
      const tone=random()
      for(let i=0;i<7;i++){
        const j=(i+1)%7
        triangle(rockList,lower[i],upper[i],lower[j],tone)
        triangle(rockList,lower[j],upper[i],upper[j],tone)
        triangle(rockList,upper[j],upper[i],peak,tone+.04*random())
      }
    }
    rock(-2.63,.15,1.55,1.07,1.22)
    rock(-3.3,2.5,1.12,.89,1.4)
    rock(2.34,.75,.65,.65,.85)
    rock(-2.5,6.5,.9,.56,1.1)
    for(let i=0;i<300;i++){
      const z=-8+99*random()
      const side=i%2===0?1.65+1.54*random():-1.72-11*random()**2
      const size=.09+random()**2*.71
      rock(pathX(z)+side,z,size*(.85+.45*random()),size*(.44+.56*random()),size*(.8+.65*random()))
    }
    mesh(rockList,2)

    // Material numbers match the wood, tile, stone and light finishes in the shader.
    const timber=1, amber=2, goldLight=3, tile=4, masonry=5, pine=6, reed=7
    const wood=8, brass=9, plaster=10, vermilion=11, iron=12
    const shore=[], hull=[], lights=[], cabinLights=[], fireflies=[]
    const quad=(list,a,b,c,d,material)=>{
      triangle(list,a,b,c,material)
      triangle(list,a,c,d,material)
    }
    function box(list,x,y,z,w,h,depth,material){
      const corners=[]
      for(const dy of [-1,1])for(const [dx,dz] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        corners.push([x+dx*w/2,y+dy*h/2,z+dz*depth/2])
      }
      for(let i=0;i<4;i++){
        const j=(i+1)%4
        quad(list,corners[i],corners[j],corners[j+4],corners[i+4],material)
      }
      quad(list,...corners.slice(0,4),material)
      quad(list,...corners.slice(4),material)
    }
    function rod(list,start,end,radius,material){
      const axis=unit(...end.map((v,i)=>v-start[i]))
      const side=Math.abs(axis[1])>.99?[1,0,0]:unit(axis[2],0,-axis[0])
      const up=[axis[1]*side[2],axis[2]*side[0]-axis[0]*side[2],-axis[1]*side[0]]
      const ring=center=>[[1,1],[1,-1],[-1,-1],[-1,1]].map(([s,t])=>
        center.map((v,i)=>v+radius*(side[i]*s+up[i]*t)))
      const a=ring(start),b=ring(end)
      for(let i=0;i<4;i++)quad(list,a[i],b[i],b[(i+1)%4],a[(i+1)%4],material)
    }
    function lamp(list,x,y,z,size){
      const glow=list===hull?cabinLights:lights
      glow.push(x,y,z-.59*size,size*2.3,0,0,1)
      const ring=(a,h,r)=>[x+Math.cos(a)*size*r,y+h*size,z+Math.sin(a)*size*r]
      const slices=list===hull?12:8
      const steps=list===hull?5:2
      for(let i=0;i<slices;i++){
        const a=i*2*Math.PI/slices,b=(i+1)*2*Math.PI/slices
        for(const s of [-1,1]){
          for(let j=0;j<steps;j++){
            const t=j/steps,u=(j+1)/steps
            const curve=(angle,v)=>ring(angle,s*.49*v,.48-.14*v*v)
            quad(list,curve(a,t),curve(b,t),curve(b,u),curve(a,u),j<3?goldLight:amber)
            if(i%2===0&&list===hull)rod(list,curve(a,t),curve(a,u),size*.012,iron)
          }
        }
      }
      for(const s of [-1,1]){
        box(list,x,y+s*size*.52,z,size*.73,size*.09,size*.73,iron)
        box(list,x,y+s*size*.57,z,size*.69,size*.023,size*.69,brass)
      }
      box(list,x,y-size*.81,z,size*.046,size*.54,size*.046,vermilion)
    }
    function roof(x,y,z,r){
      for(let side=0;side<4;side++){
        const point=(u,v)=>{
          const dx=r*u*(1-.74*v),dz=r*(1-.74*v)
          const h=r*(.16*Math.pow(Math.abs(u),4)*(1-v)+.52*v*v+.1*v)
          return [x+[dx,dz,-dx,-dz][side],y+h,z+[dz,-dx,-dz,dx][side]]
        }
        for(let i=0;i<12;i++){
          const u=i/6-1,next=u+1/6
          for(let j=0;j<3;j++){
            const v=j/3,w=(j+1)/3
            quad(shore,point(u,v),point(next,v),point(next,w),point(u,w),tile)
          }
          rod(shore,point(u,0),point(next,0),.035*r,timber)
          if(i%2===0)rod(shore,point(u,0),point(u,1/3),.007*r,iron)
        }
        rod(shore,point(-1,0),point(-1,1),.021*r,brass)
      }
      box(shore,x,y+.62*r,z,r*.55,.07*r,r*.55,tile)
    }
    function pavilion(x,z,size,levels){
      let y=.59
      box(shore,x,.13,z,1.7*size,.92,1.7*size,masonry)
      for(let floor=0;floor<levels;floor++){
        const r=size*(1-.095*floor),h=r*.8
        box(shore,x,y+h/2,z,1.25*r,h,1.25*r,plaster)
        for(const side of [-1,1]){
          for(const next of [-1,1])box(shore,x+side*.68*r,y+h/2,z+next*.68*r,.09*r,h,.09*r,timber)
          for(let i=-3;i<=3;i++){
            const material=(i+floor)%4===0?timber:amber
            box(shore,x+i*.144*r,y+h*.52,z+side*.633*r,.115*r,h*.49,.025*r,material)
            box(shore,x+side*.633*r,y+h*.52,z+i*.144*r,.025*r,h*.49,.115*r,material)
          }
          for(const level of [.19,.51,.81]){
            box(shore,x,y+h*level,z+side*.657*r,1.33*r,.037*r,.045*r,timber)
            box(shore,x+side*.657*r,y+h*level,z,.045*r,.037*r,1.33*r,timber)
          }
          if(floor===0)lamp(shore,x+side*.8*r,y+h*.82,z-.85*r,.21*r)
        }
        roof(x,y+h,z,r)
        y+=h+.38*r
      }
      const spire=size*(1-.095*(levels-1))
      box(shore,x,y+.19*spire,z,.055*spire,.54*spire,.055*spire,iron)
      for(let k=0;k<4;k++)box(shore,x,y+(.24+.052*k)*spire,z,(.14-.024*k)*spire,.023*spire,(.14-.024*k)*spire,brass)
    }
    const rightBank=z=>channelX(z)+10.8+2.8*Math.cos(z*.113)
    grid(32,102,(u,v)=>{
      const z=-22+v*156
      const x=rightBank(z)+u*25
      return [x,-.5+smooth(0,1.8,u*25)+smooth(4,24,u*25)*(12+7*Math.sin(z*.19)),z]
    },0)
    function tree(x,y,z,height){
      const lean=(random()-.5)*.23*height
      rod(shore,[x,y-.32,z],[x+lean,y+.94*height,z],.018*height,iron)
      for(let tier=0;tier<10;tier++){
        const t=tier/10,angle=tier*2.4
        const reach=(1-t*.83)*height*(.13+random()*.13)
        const base=y+height*(.29+t*.66)
        const centre=x+lean*(.31+t*.7)
        const cx=centre+Math.cos(angle)*reach,cz=z+Math.sin(angle)*reach
        const peak=[cx,base+height*.14,cz]
        const root=[centre,base-height*.07,z]
        let last
        for(let j=0;j<=6;j++){
          const a=j*Math.PI/3
          const w=(reach*.55+.025*height)*(.78+random()*.48)
          const vertex=[cx+Math.sin(a)*w,base+random()*.055*height,cz+Math.cos(a)*w]
          if(last){
            triangle(shore,last,vertex,peak,pine)
            triangle(shore,last,vertex,root,pine)
          }
          last=vertex
        }
      }
    }
    for(let i=0;i<124;i++){
      const z=-13+random()*120, offset=5+random()*15
      const left=i%2===0
      const x=left?bankX(z)-offset:rightBank(z)+offset
      const y=left?elevation(x,z):.48+smooth(4,24,offset)*(12+7*Math.sin(z*.19))
      tree(x,y-.27,z,1.5+random()*4.7)
    }
    for(let i=0;i<320;i++){
      const z=-5+random()*96
      const x=i%2?bankX(z)+random()*.48:rightBank(z)+random()*.9
      for(let j=0;j<7;j++){
        const dx=(random()-.5)*.52,dz=(random()-.5)*.47
        const tip=[x+1.65*dx,.23+random()*.65,z+1.6*dz]
        triangle(shore,[x+dx-.029,-.2,z+dz],[x+dx+.029,-.2,z+dz],tip,reed)
        if(j===1)rod(shore,tip,[tip[0]+dx*.14,tip[1]+.18,tip[2]+.04],.024,brass)
      }
      fireflies.push(x+(i%2?1:-1)*random()*3,.25+random()*1.75,z,.128,0,0,random()*80)
    }

    // Docks, village and lighthouse are staggered along the voyage.
    for(const [z,side] of [[11,-1],[26,1],[53,-1],[75,1]]){
      const x=side<0?bankX(z):rightBank(z)
      const end=channelX(z)+side*4.6
      for(let i=0;i<19;i++){
        const plank=mix(x+side*1.1,end,i/18)
        box(shore,plank,.25,z,Math.abs(x+side*1.1-end)/19,.14,1.78,wood)
        if(i%6===0)for(const s of [-1,1]){
          box(shore,plank,.18,z+s*.8,.14,1.18,.14,timber)
          box(shore,plank,.75,z+s*.8,.16,.076,.16,brass)
        }
      }
      box(shore,end,1.07,z+.83,.082,2.45,.082,timber)
      rod(shore,[end,2.26,z+.83],[end-side*.68,2.26,z+.83],.046,timber)
      lamp(shore,end-side*.49,1.95,z+.83,.5)
    }
    pavilion(bankX(16)-1.75,16,1.95,2)
    pavilion(rightBank(21)+1.8,21,2.36,3)
    pavilion(rightBank(29)+1.37,29,1.74,1)
    pavilion(bankX(31)-1.86,31,1.82,1)
    pavilion(bankX(54)-2,54,2.85,5)
    for(let i=0;i<6;i++){
      const z=60+i*5.6
      pavilion((i%2?bankX(z)-1.5:rightBank(z)+2),z,1.65+random()*.67,i%3?1:2)
    }
    pavilion(channelX(92)-2,92,2.57,4)

    // Stone bridge. Its clear span is centred over the navigable channel.
    const crossing=39
    const archX=channelX(crossing)
    const crown=t=>.53+4.6*Math.cos(t*Math.PI*.5)
    const vault=t=>-.56+4.74*Math.sqrt(Math.max(0,1-(t/.62)**2))
    for(let i=0;i<48;i++){
      const t=i/24-1,next=t+1/24
      const x=archX+t*13,x2=archX+next*13
      const y=crown(t),y2=crown(next)
      const a=vault(t),b=vault(next)
      const front=crossing-1.07,back=crossing+1.07
      quad(shore,[x,a,front],[x2,b,front],[x2,b,back],[x,a,back],masonry)
      quad(shore,[x,y,front],[x2,y2,front],[x2,y2,back],[x,y,back],masonry)
      for(const z of [front,back]){
        quad(shore,[x,a,z],[x,y,z],[x2,y2,z],[x2,b,z],masonry)
        rod(shore,[x,y+.6,z],[x2,y2+.6,z],.058,masonry)
        rod(shore,[x,y,z],[x2,y2,z],.072,tile)
        if(i%2===0)box(shore,x,y+.33,z,.15,.79,.15,masonry)
        if(i%8===0){
          box(shore,x,y+1,z,.1,1.98,.1,timber)
          lamp(shore,x,y+1.97,z,.46)
        }
      }
    }
    // Floating lights mark the last stretch of water.
    for(let i=0;i<34;i++){
      const z=55+random()*36
      const x=channelX(z)+(i%2?1:-1)*(1.7+random()*4)
      box(shore,x,-.088,z,.33,.12,.33,timber)
      box(shore,x,.065,z,.21,.21,.21,amber)
      lights.push(x,.165,z,.76,0,0,1)
    }
    mesh(shore,6)

    // Planked bow with raised rails, transverse ribs, coiled line and a caged lamp.
    const stations=[[-1.6,.66,.26],[.5,.73,.22],[1.4,.64,.245],[2.21,.49,.29],[2.97,.24,.39],[3.42,.045,.51]]
    for(let i=1;i<stations.length;i++){
      const [back,wide,low]=stations[i-1], [front,narrow,high]=stations[i]
      for(const side of [-1,1]){
        const a=[side*wide,low,back], b=[side*narrow,high,front]
        const c=[side*wide*.78,-.24,back], d=[side*narrow*.78,-.24,front]
        quad(hull,a,b,d,c,wood)
        rod(hull,a,b,.049,wood)
        rod(hull,[a[0],low+.05,back],[b[0],high+.05,front],.013,brass)
        rod(hull,c,a,.025,timber)
      }
      const edge=(w,h,z,j)=>[(j/4-1)*w*.94,h-.14,z]
      for(let j=0;j<8;j++){
        quad(hull,edge(wide,low,back,j),edge(narrow,high,front,j),edge(narrow,high,front,j+1),edge(wide,low,back,j+1),wood)
        rod(hull,edge(wide,low,back,j),edge(narrow,high,front,j),.004,iron)
      }
      rod(hull,[-wide,low-.12,back],[wide,low-.12,back],.035,timber)
    }
    for(let i=0;i<128;i++){
      const line=t=>[-.18+(.12+t*.00089)*Math.cos(t*.245),.154+.0003*t,1.82+(.155+t*.0011)*Math.sin(t*.245)]
      rod(hull,line(i),line(i+1),.0125,brass)
    }
    box(hull,0,.325,3.38,.115,.385,.125,wood)
    box(hull,0,.533,3.38,.132,.046,.137,brass)
    box(hull,.44,.39,1.94,.15,.45,.14,wood)
    box(hull,.44,.51,1.94,.24,.06,.24,brass)
    lamp(hull,.44,.75,1.94,.357)
    box(hull,.44,.963,1.94,.31,.04,.31,iron)
    box(hull,.44,1.003,1.94,.184,.043,.184,brass)
    for(let i=0;i<14;i++){
      const handle=t=>[.44+.075*Math.cos(t*Math.PI/14),1.02+.092*Math.sin(t*Math.PI/14),1.94]
      rod(hull,handle(i),handle(i+1),.007,iron)
    }
    mesh(hull,5)
    mesh(lights,7)
    mesh(cabinLights,8)
    mesh(fireflies,9)

    // Each find lights another group of sky lanterns downstream.
    const lanterns=[],halos=[]
    for(let group=1;group<=18;group++){
      for(let i=0;i<2;i++){
        const z=group*3.375+15+random()*16
        const x=channelX(z)+(random()-.5)*19
        const y=2.9+random()*6.3
        const r=.19+random()*.21
        const encodedZ=z+group*100
        box(lanterns,x,y,encodedZ,r,r*1.34,r,amber)
        box(lanterns,x,y-r*.66,encodedZ,r*.77,r*.2,r*.77,goldLight)
        halos.push(x,y,encodedZ-r*.68,r*3.45,0,0,1)
      }
    }
    mesh(lanterns,10)
    mesh(halos,11)

    // Reflect the scene across the water plane in a smaller offscreen buffer.
    const mirrorTarget=gl.createFramebuffer()
    const mirrorDepth=gl.createRenderbuffer()
    const mirrorTexture=gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D,mirrorTexture)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    let mirrorWidth,mirrorHeight
    function resizeReflection(w,h){
      mirrorWidth=Math.ceil(w*.55)
      mirrorHeight=Math.ceil(h*.55)
      gl.bindFramebuffer(gl.FRAMEBUFFER,mirrorTarget)
      gl.bindTexture(gl.TEXTURE_2D,mirrorTexture)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,mirrorWidth,mirrorHeight,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,mirrorTexture,0)
      gl.bindRenderbuffer(gl.RENDERBUFFER,mirrorDepth)
      gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,mirrorWidth,mirrorHeight)
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,mirrorDepth)
    }
    function drawScene(reflect,w,h){
      gl.bindFramebuffer(gl.FRAMEBUFFER,reflect?mirrorTarget:null)
      gl.bindTexture(gl.TEXTURE_2D,reflect?null:mirrorTexture)
      gl.viewport(0,0,w,h)
      gl.uniform2f(u.viewport,w,h)
      gl.uniform1f(u.viewportHeight,h)
      gl.uniform1f(u.mirror,reflect?1:0)
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      for(const batch of sets){
        if(reflect && (batch.mode===1||batch.mode===5||batch.mode===8||batch.mode===9))continue
        const sprite=batch.mode>=7&&batch.mode!==10
        if(batch.mode===3)gl.disable(gl.DEPTH_TEST)
        else gl.enable(gl.DEPTH_TEST)
        gl.depthMask(batch.mode!==3&&!sprite)
        if(sprite){
          gl.enable(gl.BLEND)
          gl.blendFunc(gl.ONE,gl.ONE)
        }else gl.disable(gl.BLEND)
        gl.uniform1i(u.mode,batch.mode)
        gl.bindBuffer(gl.ARRAY_BUFFER,batch.buffer)
        attributes.forEach((a,i)=>gl.vertexAttribPointer(a,i===2?1:3,gl.FLOAT,false,28,i*12))
        gl.drawArrays(sprite?gl.POINTS:gl.TRIANGLES,0,batch.length)
      }
      gl.disable(gl.BLEND)
      gl.depthMask(true)
    }
    let aspect=1, focal=1.65, resolution=1, lastFrame=0, slowFrames=0
    let previousView=''
    function frame(camera, time, completed, discoveries){
      const {x,y,z,yaw,pitch,heading,speed}=camera
      const viewKey=time===0?[x,y,z,yaw,pitch,completed,discoveries,canvas.clientWidth,canvas.clientHeight,devicePixelRatio].join(','):''
      if(viewKey&&viewKey===previousView)return
      previousView=viewKey
      const now=performance.now(),elapsed=now-lastFrame
      lastFrame=now
      slowFrames=time>0&&!document.hidden&&elapsed>46?slowFrames+1:Math.max(0,slowFrames-1)
      if(slowFrames>=5&&resolution>.65){resolution=Math.max(.65,resolution*.85);slowFrames=0}
      const dpr=resolution*Math.min(devicePixelRatio||1,1.65,1680/Math.max(1,canvas.clientWidth))
      const w=Math.max(1,Math.round(canvas.clientWidth*dpr)), h=Math.max(1,Math.round(canvas.clientHeight*dpr))
      if(!mirrorWidth||canvas.width!==w||canvas.height!==h){
        canvas.width=w
        canvas.height=h
        resizeReflection(w,h)
      }
      aspect=w/h
      focal=aspect<.9?1.13:1.55
      gl.uniform3f(u.eye,x,y,z)
      gl.uniform4f(u.angles,Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch))
      gl.uniform2f(u.lens,focal/aspect,focal)
      gl.uniform1f(u.seconds,time%400)
      gl.uniform1f(u.completed,completed?1:0)
      gl.uniform1f(u.discoveries,discoveries)
      gl.uniform4f(u.vessel,x,z,Math.sin(heading),Math.cos(heading))
      gl.uniform1f(u.speed,speed)
      drawScene(true,mirrorWidth,mirrorHeight)
      drawScene(false,w,h)
    }
    function project(camera,x,y,z){
      const dx=x-camera.x,dy=y-camera.y,dz=z-camera.z
      const front=dx*Math.sin(camera.yaw)+dz*Math.cos(camera.yaw)
      const depth=dy*Math.sin(camera.pitch)+front*Math.cos(camera.pitch)
      if(depth<.12)return null
      const across=dx*Math.cos(camera.yaw)-dz*Math.sin(camera.yaw)
      const up=dy*Math.cos(camera.pitch)-front*Math.sin(camera.pitch)
      return [.5+.5*across*focal/aspect/depth,.5-.5*up*focal/depth]
    }
    function projectLamp(camera){
      const sin=Math.sin(camera.heading),cos=Math.cos(camera.heading)
      return project(camera,camera.x+.44*cos+1.94*sin,.75,camera.z+1.94*cos-.44*sin)
    }
    return {frame,project,projectLamp}
  }
  window.UpperRiverScene = {create,channelX,boatY,clamp}
})()
