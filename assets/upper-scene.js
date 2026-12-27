(() => {
  'use strict'
  const pathX = z => 2.2 * Math.sin(z / 18) + .027 * z
  const bankX = z => pathX(z) + 3.2 + .42 * Math.sin(z / 5)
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
    precision mediump float;
    precision mediump int;
    attribute vec3 point, normal;
    attribute float variation;
    uniform vec3 eye;
    uniform vec4 angles;
    uniform vec2 lens;
    uniform int mode;
    varying vec3 position, norm;
    varying vec2 skyPoint;
    varying float tone;
    void main(){
      position=point;norm=normal;tone=variation;
      skyPoint=point.xy;
      if(mode==3){gl_Position=vec4(point.xy,.999,1.);return;}
      vec3 d=point-eye;
      float x=d.x*angles.x-d.z*angles.y;
      float front=d.x*angles.y+d.z*angles.x;
      float y=d.y*angles.z-front*angles.w;
      float z=d.y*angles.w+front*angles.z;
      gl_Position=vec4(x*lens.x,y*lens.y,1.0005*z-.21,z);
    }`
  const fragment = `
    precision mediump float;
    precision mediump int;
    uniform vec3 eye;
    uniform vec4 angles;
    uniform vec2 lens;
    uniform float seconds, completed;
    uniform int mode;
    varying vec3 position, norm;
    varying vec2 skyPoint;
    varying float tone;
    const vec3 moon=vec3(.38,.28,.88159);
    const vec3 haze=vec3(.255,.353,.49);
    float hash(vec2 p){p=fract(p*vec2(.1031,.11369));p+=dot(p,p.yx+19.19);return fract(p.x*p.y*41.7);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
    vec3 sky(vec3 ray){
      float up=clamp(ray.y,0.,1.);
      vec3 color=mix(vec3(.285,.386,.53),vec3(.022,.05,.113),pow(up,.43));
      float m=dot(ray,moon);
      color+=vec3(.19,.23,.29)*pow(max(m,0.),55.);
      vec2 st=vec2(atan(ray.x,ray.z),ray.y)*270.;
      color+=smoothstep(.994,1.,hash(floor(st)))*smoothstep(.28,.45,up)*(.32-.3*length(fract(st)-.5));
      color+=vec3(.61,.72,.83)*smoothstep(.99946,.99964,m);
      float cloud=noise(vec2(ray.x*9.+ray.z*4.,up*22.))*noise(vec2(ray.z*5.,up*9.));
      color=mix(color,haze,cloud*.6*smoothstep(.03,.14,up)*(1.-smoothstep(.18,.34,up)));
      return color;
    }
    void main(){
      if(mode==3){
        vec3 v=normalize(vec3(skyPoint.x/lens.x,skyPoint.y/lens.y,1.));
        float f=v.z*angles.z-v.y*angles.w;
        vec3 ray=vec3(v.x*angles.x+f*angles.y,v.y*angles.z+v.z*angles.w,-v.x*angles.y+f*angles.x);
        gl_FragColor=vec4(sky(ray),1.);return;
      }
      vec2 p=position.xz;
      float d=length(position-eye);
      float fog=1.-exp(-d*.009);
      vec3 color;
      if(mode==1){
        float t=seconds;
        float a=sin(p.x*2.1+p.y*2.6+t*1.25);
        float b=sin(p.y*6.4-p.x*.7-t*1.8);
        float c=sin(p.x*6.1+p.y*9.0+t*2.6);
        vec3 n=normalize(vec3(.045*a+.026*c,1.,.085*b+.041*c));
        vec3 v=normalize(eye-position);
        vec3 r=reflect(-v,n);
        float fres=pow(1.-max(dot(n,v),0.),3.);
        float glint=pow(max(dot(r,moon),0.),36.)*(.3+.7*noise(p*vec2(7,17)));
        float ribbon=exp(-pow((r.x-moon.x)*5.,2.))*smoothstep(.02,.85,noise(p*vec2(2,20)+vec2(t*.18,0)));
        float reflectedBank = noise(vec2(atan(r.x,r.z)*8.,1.));
        vec3 reflection=sky(r)*mix(.54,1.,smoothstep(.005,.085,r.y-reflectedBank*.061));
        color=mix(vec3(.036,.108,.176),reflection,.30+.53*fres);
        color+=vec3(.61,.8,1.)*(.76*glint+.21*ribbon*fres+(.018*b+.01)*fres);
        float bend=2.2*sin(p.y/18.)+.027*p.y;
        float shine=exp(-pow((p.x-bend-5.4)*1.35,2.))*smoothstep(35.,39.,p.y)*(1.-smoothstep(54.,61.,p.y));
        color+=vec3(.43,.78,1.)*shine*completed*(.68+.20*b);
        fog*=.67;
      }else{
        vec3 n=normalize(norm);
        float lam=clamp(dot(n,normalize(vec3(.39,.52,.68))),0.,1.);
        float grain=noise(p*11.)*.40+noise(p*2.8)*.38+noise(p*.5)*.22;
        vec3 base=vec3(.108,.172,.246);
        if(mode==0){
          float centre=2.2*sin(p.y/18.)+.027*p.y;
          float path=1.-smoothstep(1.02,1.74,abs(p.x-centre)+.32*(noise(p*1.9)-.5));
          base=mix(base,vec3(.263,.29,.318),path);
        }
        if(mode==2)base=mix(vec3(.085,.126,.182),vec3(.24,.263,.3),tone);
        if(mode==4)base=mix(vec3(.094,.154,.228),vec3(.237,.309,.405),tone);
        color=base*(.63+.55*lam+.48*(grain-.35));
        color+=vec3(.046,.064,.086)*lam*lam;
      }
      vec3 fogColor=mix(vec3(.113,.198,.303),haze,1.-exp(-d*.0052));
      color=mix(color,fogColor,fog);
      gl_FragColor=vec4(color,1.);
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
    const u = Object.fromEntries(['eye','angles','lens','mode','seconds','completed'].map(name => [name,gl.getUniformLocation(program,name)]))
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

    let aspect=1, focal=1.65, resolution=1, lastFrame=0, slowFrames=0
    function frame(camera, time, completed){
      const {x,y,z,yaw,pitch}=camera
      const now=performance.now(),elapsed=now-lastFrame
      lastFrame=now
      slowFrames=!document.hidden&&elapsed>46?slowFrames+1:Math.max(0,slowFrames-1)
      if(slowFrames>=5&&resolution>.46){resolution=Math.max(.46,resolution*.8);slowFrames=0}
      const dpr=resolution*Math.min(devicePixelRatio||1,1.4,1400/Math.max(1,canvas.clientWidth))
      const w=Math.max(1,Math.round(canvas.clientWidth*dpr)), h=Math.max(1,Math.round(canvas.clientHeight*dpr))
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}
      aspect=w/h
      focal=aspect<.9?1.23:1.55
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      gl.uniform3f(u.eye,x,y,z)
      gl.uniform4f(u.angles,Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch))
      gl.uniform2f(u.lens,focal/aspect,focal)
      gl.uniform1f(u.seconds,time%400)
      gl.uniform1f(u.completed,completed?1:0)
      for(const batch of sets){
        if(batch.mode===3){gl.disable(gl.DEPTH_TEST);gl.depthMask(false)}
        else {gl.enable(gl.DEPTH_TEST);gl.depthMask(true)}
        gl.uniform1i(u.mode,batch.mode)
        gl.bindBuffer(gl.ARRAY_BUFFER,batch.buffer)
        attributes.forEach((a,i)=>gl.vertexAttribPointer(a,i===2?1:3,gl.FLOAT,false,28,i*12))
        gl.drawArrays(gl.TRIANGLES,0,batch.length)
      }
      gl.depthMask(true)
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
    return {frame,project}
  }
  window.UpperRiverScene = {create,pathX,trailY,clamp}
})()
