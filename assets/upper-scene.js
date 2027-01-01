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

  const wheelY=1.94, wheelZ=26.35, wheelX=bankX(wheelZ)+1.36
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
      if(mode==3){gl_Position=vec4(point.xy,.999999,1.);return;}
      if(mode==5 || mode==8){
        position.xz=vessel.xy+vec2(point.x*vessel.w+point.z*vessel.z,point.z*vessel.w-point.x*vessel.z);
        position.y+=.016*sin(seconds*1.43)+.006*point.z*sin(seconds*1.96)+.009*point.x*sin(seconds*1.11);
      }
      if(mode==6 && variation==7. && point.y>0.){
        position.x+=.052*point.y*sin(2.8*seconds+point.z*1.4);
      }
      if(mode==6 && variation==16.){
        float breeze=sin(.84*seconds+.52*point.z)+.38*sin(1.62*seconds+.84*point.x);
        position.xz+=vec2(.049,.024)*breeze;
        tone=6.;
      }
      if(mode==6 && variation>=18. && variation<=19.){
        vec2 pivot=vec2(${wheelY},${wheelZ});
        float turn=-.20420352*seconds;
        mat2 spin=mat2(cos(turn),sin(turn),-sin(turn),cos(turn));
        position.yz=pivot+spin*(point.yz-pivot);
        norm.yz=spin*normal.yz;
        tone=variation==18.?8.:12.;
      }
      // One phase per floating lantern, shared by every petal and its halo.
      if((mode==6 || mode==7) && variation>=32.){
        float phase=floor(variation/16.)*2.397;
        tone=mod(variation,16.);
        position.y+=.014*sin(seconds*1.53+phase);
        position.x+=.063*sin(seconds*.52+phase);
        position.z+=.085*sin(seconds*.41+phase);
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
    const vec3 moon=vec3(.324,.294,.885);
    const vec3 haze=vec3(.445,.575,.716);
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
      vec3 color=mix(vec3(.009,.028,.09),vec3(.247,.411,.562),exp(-up*5.6));
      vec3 lunar=normalize(moon);
      float radius=length(ray-lunar);
      float halo=exp(-max(0.,radius-.057)*9.);
      color+=vec3(.32,.386,.443)*halo+vec3(.066,.113,.19)*exp(-radius*2.4);
      vec2 st=vec2(atan(ray.x,ray.z),ray.y)*103.;
      float chance=hash(floor(st));
      float star=smoothstep(.93,.998,chance)*smoothstep(.095,.31,up);
      vec2 q=fract(st)-vec2(.23+.52*hash(floor(st)+3.),.27+.49*hash(floor(st)-7.));
      color+=star*exp(-dot(q,q)*49.)*vec3(.76,.84,1.)*(.77+.17*sin(seconds*1.25+chance*640.));
      if(radius<.063){
        vec2 disk=(ray.xy-lunar.xy)*72.;
        float relief=clouds(disk+.44*noise(disk*2.))+.105*noise(disk*12.);
        vec3 mineral=mix(vec3(1.,.977,.878),vec3(.632,.68,.724),smoothstep(.46,.82,relief));
        mineral+=.06-.065*pow(radius/.063,4.);
        color=mix(color,mineral,1.-smoothstep(.058,.062,radius));
      }
      vec2 wind=ray.xz/(up+.072)*vec2(1.85,4.6)+vec2(seconds*.013,0.);
      float vapor=clouds(wind+1.1*noise(wind*.54));
      float mist=smoothstep(.47,.78,vapor)*.62*smoothstep(.03,.17,up);
      vec3 cirrus=mix(vec3(.072,.16,.28),vec3(.34,.42,.515),1.-smoothstep(.33,.74,vapor));
      cirrus+=vec3(.48,.466,.434)*exp(-radius*4.);
      float rim=exp(-abs(vapor-.54)*29.)*smoothstep(.03,.21,up);
      return mix(color,cirrus,mist)+vec3(.092,.114,.136)*rim*(.32+halo*1.6);
    }
    vec3 river(vec2 p,float dist){
      float t=seconds;
      // Cross-current ripples soften with distance, keeping far highlights stable.
      vec2 ripple=p*vec2(1.68,5.7);
      float a=noise(ripple+vec2(t*.35,-t*1.02))-.5;
      float b=noise(ripple*2.4+vec2(-t*.67,-t*1.48)+a*.68)-.5;
      float c=sin(p.x*.9+p.y*3.7-t*1.42+2.6*a);
      float micro=noise(ripple*5.62+vec2(.41*t,-2.73*t))-.5;
      float near=1.-smoothstep(4.,27.,dist);
      float wave=(a*.57+b*.31+c*.14+micro*.145*near)/(1.+dist*.025);
      vec2 uv=gl_FragCoord.xy/viewport;
      float fine=sin(.63*p.x+14.6*p.y-t*2.41+b*3.)*.14*near;
      vec2 jitter=vec2(.009*b+.003*micro*near,.065*wave+.015*fine);
      vec2 distorted=clamp(uv+jitter,.001,.999);
      vec3 reflected=texture2D(reflection,distorted).rgb;
      vec3 streak=texture2D(reflection,clamp(distorted+vec2(.004*a,.068*b),.001,.999)).rgb;
      vec3 spill=texture2D(reflection,clamp(distorted-vec2(0.,.052*a),.001,.999)).rgb;
      reflected=reflected*.65+streak*.21+spill*.14;
      float lantern=max(streak.r-streak.b-.08,0.)+.62*max(spill.r-spill.b-.08,0.);
      reflected+=lantern*vec3(.63,.34,.129);
      vec3 view=normalize(position-eye);
      float grazing=pow(1.-abs(view.y),3.);
      vec3 color=mix(vec3(.007,.059,.092),reflected*vec3(.85,.944,1.),.36+.59*grazing);
      vec3 ray=reflect(view,normalize(vec3(.075*b+.026*a,1.,.26*wave+.1*fine)));
      float silver=max(dot(ray,normalize(moon)),0.);
      color+=vec3(.83,.91,1.)*(.09*pow(silver,85.)+.73*pow(silver,710.))*(.72+.47*a);
      color+=vec3(.051,.12,.165)*smoothstep(.18,.52,wave+fine*.25);
      vec2 delta=p-vessel.xy;
      float along=dot(delta,vessel.zw);
      float across=abs(dot(delta,vec2(vessel.w,-vessel.z)));
      float lampTrail=length((delta-vec2(vessel.w,-vessel.z)*.44-vessel.zw*1.94)*vec2(.94,.74));
      color+=vec3(.31,.132,.028)*exp(-lampTrail*1.95)*(.8+b+.48*fine);
      // The stone vault shades the water. Ripples spread from the wheel blades.
      float arch=1.-smoothstep(.64,2.03,abs(p.y-39.));
      color*=1.-arch*.33;
      vec2 mill=p-vec2(${wheelX},${wheelZ});
      if(abs(mill.y)<3. && abs(mill.x)<2.6){
        float ring=length(vec2(mill.x,abs(mill.y)-.97))+.11*b;
        float kick=.5+.5*cos(18.*ring-t*4.084);
        color+=vec3(.36,.54,.64)*(.13+.87*kick*kick)*exp(-1.86*ring)*(.85+b+.65*micro);
      }
      color*=.58+.42*smoothstep(.33,1.21,across+max(0.,along-2.5)*.55);
      float spread=.06+max(0.,3.23-along)*.56;
      float wake=abs(across-spread+.074*a+.028*b);
      float train=.5+.5*sin(24.*wake+3.*along-5.*t+3.*b);
      float foam=(exp(-wake*12.)+.45*train*exp(-wake*2.9))*smoothstep(-3.,1.1,along)*(1.-smoothstep(2.8,3.35,along));
      color+=vec3(.49,.73,.85)*foam*speed*(.71+.69*b+.55*micro);
      float shine=exp(-abs(p.x-10.)*.76)*smoothstep(58.,69.,p.y)*(1.-smoothstep(77.,84.,p.y));
      return color+vec3(.47,.74,1.)*shine*completed*(.58+.61*wave);
    }
    vec3 material(vec3 p,float shade){
      float grain=noise(p.xz*23.+p.y*9.);
      if(tone<1.5){
        float veins=noise(vec2((p.x+p.z)*52.,p.y*3.));
        return vec3(.162,.074,.052)*shade*(.65+veins*.42+grain*.27);
      }
      if(tone<3.5){
        float light=.58+.35*noise(p.xz*3.+p.y*1.4)+.07*grain;
        float vertical=abs(dot(normalize(norm),vec3(.36,.1,-.92)));
        float paper=.76+.19*light+.05*sin(p.y*87.);
        float room=hash(floor(vec2(p.x*.37+p.z*.17,p.y*.48)));
        return mix(vec3(.96,.39,.096),vec3(1.17,.86,.49),vertical*light)*paper*(.67+.33*room);
      }
      if(tone<4.5){
        float row=fract((p.y+.08*grain)*9.);
        float tile=sin((p.x+p.z)*36.);
        return vec3(.102,.168,.238)*shade*(.71+grain*.18+.16*tile+.36*smoothstep(.76,1.,row));
      }
      if(tone<5.5){
        vec2 block=vec2((p.x+p.z)*1.4,p.y*3.9);
        block.x+=mod(floor(block.y),2.)*.5;
        float seam=smoothstep(.01,.065,min(fract(block).x,fract(block).y));
        float mortar=.76+.22*hash(floor(block))+.15*grain;
        return vec3(.308,.346,.413)*(.54+.46*seam)*mortar*shade;
      }
      if(tone<6.5)return vec3(.03,.128,.151)*shade*(.49+grain*.72+.24*noise(p.xz*2.+p.y*4.));
      if(tone<7.5)return mix(vec3(.054,.131,.116),vec3(.425,.45,.32),max(p.y,0.))*shade;
      if(tone<8.5){
        float fibres=noise(vec2(p.x*94.,p.z*3.)+noise(p.xz*3.)*1.6);
        float annual=.5+.5*sin(p.x*187.+noise(p.xz*vec2(8.,1.8))*15.);
        float plank=.81+.26*hash(vec2(floor(p.x*8.),floor(p.z*.32)));
        return vec3(.263,.146,.093)*(.69+.41*fibres+.17*annual+.10*grain)*shade*plank;
      }
      if(tone<9.5)return vec3(.55,.343,.136)*shade*(.8+.28*grain);
      if(tone<10.5)return vec3(.28,.315,.357)*shade*(.81+.28*grain);
      if(tone<11.5)return vec3(.59,.094,.038)*shade;
      if(tone>12.5 && tone<13.5){
        float twine=.5+.5*sin((p.x+p.y*.78+p.z*.63)*332.+2.*grain);
        return vec3(.59,.42,.253)*(.64+.24*twine+.19*grain)*shade;
      }
      if(tone>13.5 && tone<14.5){
        float patina=smoothstep(.47,.77,noise((p.xy+p.z)*59.));
        return mix(vec3(.406,.236,.089),vec3(.088,.21,.175),patina)*shade;
      }
      if(tone>14.5)return vec3(.158,.079,.052)*shade*(.64+grain*.23+.26*noise(vec2(p.x*85.,p.z*3.+p.y)));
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
        float power=mode==8?.52:mode==9?1.15:.91+.06*sin(2.7*seconds+tone);
        gl_FragColor=vec4(vec3(1.,.544,.194)*glow*power,1.);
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
          float warmth=.995+.026*sin(4.3*seconds)+.015*sin(8.7*seconds);
          if(tone>1.5&&tone<3.5){
            float filament=sin(local.y*354.)*.028+.055*(noise(local.xy*310.)-.5);
            float flame=1.-smoothstep(.012,.177,length((local.xy-vec2(.44,.75))*vec2(.84,1.)));
            color=mix(vec3(.845,.281,.062),vec3(1.097,.791,.428),flame)*warmth+filament;
          }
          if(tone>3.5){
            float shelter=1.-.57*(1.-smoothstep(.46,1.94,abs(position.z-39.)));
            color*=vec3(.29,.52,.93)*shelter+vec3(1.98,1.23,.48)*warmth/(.68+lamp*lamp*2.65);
            float gloss=pow(max(dot(normalize(vec3(.44,.75,1.94)-local),normalize(vec3(local.x,1.05-local.y,local.z))),0.),11.);
            if(tone<9.5)color+=vec3(.34,.16,.063)*gloss/(.48+lamp*lamp);
            float edge=abs(local.x)/max(.05,.86-.23*local.z);
            if(local.y<.23)color*=.97-.48*smoothstep(.45,.98,edge);
            vec2 line=local.xz-vec2(-.18,1.82);
            if(local.y<.15)color*=.48+.52*smoothstep(.16,.31,length(line));
            if((tone>8.5&&tone<9.5)||(tone>13.5&&tone<14.5)){
              vec3 h=normalize(normalize(vec3(.44,.75,1.94)-local)+normalize(vec3(0.,1.05,0.)-local));
              color+=vec3(.78,.47,.18)*pow(abs(dot(normalize(norm),h)),18.)/(1.+lamp*lamp);
            }
          }
        }
        if(mode==6){
          if(tone>1.5&&tone<3.5)color+=vec3(.12,.062,.029);
          else{
            float bridgeGlow=exp(-abs(position.z-39.)*.58)*smoothstep(.1,5.,position.y);
            float stain=noise(position.xz*1.64+position.y*.84);
            float wick=exp(-abs(position.y-1.65)*.81)*(1.-smoothstep(1.,3.,abs(mod(position.z+2.85,7.)-3.5)));
            color+=vec3(.178,.093,.035)*(bridgeGlow*(.52+.48*stain)+wick*.61);
            color*=.6+.4*smoothstep(-.12,.5,position.y);
          }
        }
        if(tone>=1.5 && tone<3.5)fog*=.32;
      }else{
        vec3 n=normalize(norm);
        float lam=abs(dot(n,normalize(vec3(.39,.62,.68))));
        vec2 mineral=p+vec2(position.y*.35,position.y*1.27);
        float grain=clouds(mineral*1.8);
        float strata=sin(position.y*5.+noise(p*.56)*11.+grain*4.);
        vec3 base=mix(vec3(.025,.063,.117),vec3(.181,.276,.37),smoothstep(.18,.81,grain));
        if(mode==2)base*=.7+tone*.6;
        if(mode==4)base*=.83;
        color=base*(.41+.74*lam+.055*strata)+vec3(.05,.105,.15)*pow(lam,7.);
        fog+=.17*exp(-abs(position.y)*.31)*smoothstep(7.,55.,d);
        if(mode==4){
          float heightFade=smoothstep(.0,43.,position.y);
          float drifting=noise(vec2(p.x*.035+seconds*.013,position.y*.093+p.y*.004));
          float valleyMist=(1.-heightFade)*(.36+.67*drifting);
          vec2 ridge=vec2(p.x+.56*p.y-.22*position.y,position.y);
          float crag=noise(ridge*vec2(.67,.12)+grain*.63);
          color*=.63+.72*crag;
          color=mix(color,vec3(.075,.182,.307),.32*heightFade);
          fog+=valleyMist*smoothstep(15.,97.,d)*.51;
          fog+=drifting*.15*exp(-abs(position.y-4.)*.14);
        }
      }
      if(mode!=1 && mode!=5){
        float veil=(.35+.65*noise(p*vec2(.12,.25)+vec2(seconds*.035,0.)));
        fog+=.21*veil*exp(-abs(position.y-1.5)*.63)*smoothstep(9.,48.,d);
      }
      vec3 fogColor=mix(vec3(.125,.253,.419),haze,1.-exp(-d*.006));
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
    grid(64,94,(u,v)=>{
      const z=-43+v*245
      const x=mix(bankX(z)+28,94,u)
      const rise=smooth(29,64,x-pathX(z))
      const ridge=10+10*Math.sin(z*.062)+11*Math.abs(Math.sin(z*.043+x*.082))
      return [x,-.7+rise*ridge+rise*2*Math.sin(z*.35+x*.33),z]
    },4,random)
    // Continuous overlapping ridgelines, with detail fading into distant mist.
    for(let layer=0;layer<3;layer++){
      grid(284,7,(u,v)=>{
        const x=-137+u*275
        const phase=layer*2.17
        const z=101+layer*46+v*30+6*Math.sin(x*.068+phase)
        const warp=x+1.85*Math.sin(x*.21+phase)+.9*Math.cos(x*.34+phase)
        const ridge=17+layer*14+8*Math.sin(warp*.065+phase)+6*Math.sin(warp*.112+phase*1.7)
        const fold=2.25*Math.cos(warp*.24+phase)+1.1*Math.sin(warp*.37-phase)+.42*Math.sin(x*.82)
        const scallop=(.41*Math.sin(x*1.49+phase)+.33*Math.cos(x*2.63)+.15*Math.sin(x*3.5))*(1-layer*.22)
        const shape=1-(1-v)*(1-v)
        const ravine=2.2*Math.sin(warp*.58+v*2)+1.15*Math.cos(warp*1.33-v*2)
        return [x,-3+shape*(ridge+fold+scallop)+1.4*Math.sin(warp*.26+v*3.)*v*(1-v),z+ravine*.8]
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
          const h=r*(.18*Math.pow(Math.abs(u),4)*(1-v)+.52*v*v+.1*v)
          return [x+[dx,dz,-dx,-dz][side],y+h,z+[dz,-dx,-dz,dx][side]]
        }
        const count=z<62?12:8
        for(let i=0;i<count;i++){
          const u=i*2/count-1,next=u+2/count
          for(let j=0;j<3;j++){
            const v=j/3,w=(j+1)/3
            quad(shore,point(u,v),point(next,v),point(next,w),point(u,w),tile)
            if(!i)rod(shore,point(u,v),point(u,w),.025*r,tile)
          }
          const a=point(u,0),b=point(next,0)
          const lower=p=>[p[0],p[1]-.045*r,p[2]]
          quad(shore,a,b,lower(b),lower(a),timber)
          triangle(shore,lower(a),lower(b),[x,y,z],timber)
          if(z<62){
            const half=point(u+.018,.34)
            quad(shore,a,point(u+.018,0),half,point(u,.34),plaster)
          }
        }
        const p=point(-1,0)
        rod(shore,p,[p[0]+(p[0]-x)*.046,p[1]+.095*r,p[2]+(p[2]-z)*.046],.022*r,tile)
        if(z<62)rod(shore,point(-.98,.02),point(-.98,.34),.012*r,brass)
      }
      box(shore,x,y+.62*r,z,r*.55,.07*r,r*.55,tile)
      box(shore,x,y+.045*r,z,1.82*r,.075*r,1.82*r,timber)
    }
    function pavilion(x,z,size,levels){
      let y=.59
      box(shore,x,.13,z,1.7*size,.92,1.7*size,masonry)
      for(let floor=0;floor<levels;floor++){
        const r=size*(1-.095*floor),h=r*.8
        box(shore,x,y+h/2,z,1.25*r,h,1.25*r,plaster)
        box(shore,x,y+.055*r,z,1.53*r,.11*r,1.53*r,timber)
        for(const side of [-1,1]){
          for(const next of [-1,1])box(shore,x+side*.68*r,y+h/2,z+next*.68*r,.09*r,h,.09*r,timber)
          // Paper windows and narrow timber lattice. Panels use single planes,
          // leaving geometry for the raised cornices and balcony balusters.
          for(const along of [false,true]){
            const pane=(u,v,d=.633)=>along?[x+side*d*r,y+v*h,z+u*r]:[x+u*r,y+v*h,z+side*d*r]
            const surface=(a,b,l,t,mat,d)=>quad(shore,pane(a,l,d),pane(a,t,d),pane(b,t,d),pane(b,l,d),mat)
            surface(-.63,.63,.14,.92,timber,.629)
            for(let i=-3;i<=3;i++){
              const u=i*.168
              const dark=(Math.abs(i+side+floor+Math.floor(z)+Number(along))%9===0)
              surface(u-.069,u+.069,.265,.8,dark?pine:amber)
              if(z<62)surface(u-.006,u+.006,.265,.8,timber,.637)
            }
            for(const level of [.32,.63,.75])surface(-.62,.62,level,level+.019,timber,.64)
            for(const level of [.17,.85]){
              rod(shore,pane(-.72,level,.663),pane(.72,level,.663),.032*r,timber)
            }
            if(floor>0&&z<62){
              rod(shore,pane(-.74,.35,.733),pane(.74,.35,.733),r*.019,wood)
              for(let j=-3;j<=3;j++){
                const u=.226*j
                rod(shore,pane(u,.1,.733),pane(u,.38,.733),r*.014,timber)
              }
            }
          }
          if(floor===0){
            rod(shore,[x+side*.8*r,y+h*.82,z-.85*r],[x+side*.8*r,y+h*.98,z-.85*r],.011*r,iron)
            lamp(shore,x+side*.8*r,y+h*.805,z-.85*r,.18*r)
          }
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
      return [x,-.5+smooth(0,1.8,u*25)+smooth(4,24,u*25)*(11+5*Math.sin(z*.133)+1.72*Math.cos(z*.3+u*7.2)),z]
    },0)
    function tree(x,y,z,height){
      const lean=(random()-.5)*.23*height
      const distant=Math.abs(x-channelX(z))>19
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
          // Keep the seeded distribution but use half the sides on distant trees.
          if(distant&&j%2)continue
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
      const y=left?elevation(x,z):.48+smooth(4,24,offset)*(11+5*Math.sin(z*.133)+1.72*Math.cos(z*.3+offset*.288))
      tree(x,y-.27,z,1.5+random()*4.7)
    }
    for(let i=0;i<320;i++){
      const z=-5+random()*96
      const x=i%2?bankX(z)+random()*.48:rightBank(z)+random()*.9
      for(let j=0;j<7;j++){
        const dx=(random()-.5)*.52,dz=(random()-.5)*.47
        const tip=[x+1.65*dx,.23+random()*.65,z+1.6*dz]
        triangle(shore,[x+dx-.029,-.2,z+dz],[x+dx+.029,-.2,z+dz],tip,reed)
        if(j===1){
          const [u,v,w]=tip
          quad(shore,[u-.017,v-.03,w],[u+.017,v-.03,w],[u+.026,v+.17,w+.04],[u-.009,v+.17,w+.04],reed)
        }
      }
      fireflies.push(x+(i%2?1:-1)*random()*3,.25+random()*1.75,z,.128,0,0,random()*80)
    }

    // Crooked bank-side willows. Keep the silhouettes stable as the boat passes.
    function willow(z,side,h){
      const x=(side<0?bankX(z):rightBank(z))+side*1.02
      const at=(u,v,w)=>[x-side*h*u,h*v,z+h*w]
      const lean=.084*Math.sin(z)
      const elbow=at(.065,.23,lean),fork=at(.17,.47,lean*.34)
      const bough=(start,end,r1,r2)=>{
        const ring=(center,r,i)=>[center[0]+h*r*Math.cos(i*Math.PI/3),center[1],center[2]+h*r*Math.sin(i*Math.PI/3)]
        for(let i=0;i<6;i++)quad(shore,ring(start,r1,i),ring(start,r1,i+1),ring(end,r2,i+1),ring(end,r2,i),timber)
      }
      bough(at(0,-.09,0),elbow,.054,.032)
      bough(elbow,fork,.032,.022)
      for(let j=0;j<8;j++){
        const angle=j*2.4+z
        const u=Math.cos(angle),v=Math.sin(angle)
        const reach=.262+.12*Math.sin(z+j*4)
        const height=.84+.153*Math.cos(j*11+z)
        const split=at(.12+u*.137,height-.143,.166*v)
        const tip=at(.12+u*reach,height,v*reach)
        bough(j%3?fork:elbow,split,.015,.009)
        bough(split,tip,.009,.003)
        for(let i=0;i<13;i++){
          const a=angle+i*2.4
          const radius=.18+.051*Math.sin(i+z)
          const dx=radius*Math.cos(a),dz=radius*Math.sin(a)
          const fall=.326+.18*Math.cos(11*z+7*i+j)
          const p=(d,y,w)=>at(.12+u*reach+dx*d+w,height-y,v*reach+dz*d-w*.67)
          const l=p(.79,.046,-.063),r=p(.79,.04,.063)
          const m=p(1.1,fall*.48,-.027),n=p(1.1,fall*.48,.027)
          const frond=16
          triangle(shore,tip,l,r,frond)
          quad(shore,l,m,n,r,frond)
          triangle(shore,m,p(1.09,fall,lean*.77),n,frond)
        }
      }
      for(let j=0;j<9;j++){
        const middle=z+1.73*Math.sin(j*4.1)
        const cx=x-side*(.72+.41*Math.cos(j*3.1))
        const r=.41+.18*Math.sin(j+z)
        const edge=a=>[cx+r*Math.cos(a),-.32,middle+r*1.41*Math.sin(a)]
        const peak=[cx+r*.29,r*.79,middle]
        for(let k=0;k<7;k++)triangle(shore,edge(k*.898),edge((k+1)*.898),peak,plaster)
      }
    }
    for(const args of [[8.2,-1,5.5],[14.7,1,5.7],[33.9,-1,4.45],[34.3,1,5.4],
      [44,-1,4.6],[56.1,1,5.6],[59.4,-1,5.1],[68.1,1,4.2],[81.8,-1,5.65]])willow(...args)

    // Beam wheel at the village mill. Each paddle spans both circular rims.
    function mill(){
      const x=wheelX
      const pt=(a,r,s)=>[x+s,wheelY+Math.sin(a)*r,wheelZ+Math.cos(a)*r]
      const blades=20,R=2.34
      for(const s of [-1,1]){
        const pivot=[x+s*.61,wheelY,wheelZ]
        for(const dir of [-1,1]){
          const foot=[x+s*.61,-.27,wheelZ+dir*1.36]
          rod(shore,pivot,foot,.1,timber)
          box(shore,foot[0],.045,foot[2],.38,.51,.4,masonry)
        }
        box(shore,pivot[0],wheelY-.11,wheelZ,.24,.15,1.08,wood)
        for(let k=0;k<blades;k++){
          const a=k*Math.PI*2/blades,b=(k+1)*Math.PI*2/blades
          for(const r of [R-.12,R-.39]){
            rod(shore,pt(a,r,s*.36),pt(b,r,s*.36),.048,18)
          }
          if(k%2===0){
            rod(shore,pt(a,.11,s*.22),pt(a,R-.13,s*.36),.051,18)
            rod(shore,pt(a,.4,s*.22),pt(b,R-.39,s*.36),.027,18)
          }
          if(s===1){
            quad(shore,pt(a,R-.37,-.43),pt(a+.025,R,-.43),pt(a+.025,R,.43),pt(a,R-.37,.43),18)
            rod(shore,pt(a+.025,R,-.43),pt(a+.025,R,.43),.021,19)
          }
        }
      }
      rod(shore,[x-1.8,wheelY,wheelZ],[x+.83,wheelY,wheelZ],.119,iron)
      box(shore,x,wheelY,wheelZ,.84,.37,.37,18)
      box(shore,x-1.54,.26,wheelZ,.98,.8,5,masonry)
      for(const d of [-1,1]){
        box(shore,x-1.06,1.13,wheelZ+d*2.22,.14,1.24,.14,timber)
        lamp(shore,x-1.06,1.96,wheelZ+d*2.22,.32)
      }
    }
    mill()
    // Courtyard houses have long tiled gables and shaded doors facing the river.
    function house(z,side,r){
      const x=(side<0?bankX(z):rightBank(z))+side*r*.85
      const at=(d,v,u)=>[x-side*r*d,.48+r*v,z+r*u]
      const block=(d,v,u,w,h,l,mat)=>box(shore,...at(d,v,u),w*r,h*r,l*r,mat)
      block(0,-.19,0,1.94,.42,2.92,masonry)
      block(0,.67,0,1.65,1.34,2.65,plaster)
      for(const end of [-1,1]){
        const face=end*1.327
        triangle(shore,at(-.823,1.332,face),at(.823,1.332,face),at(0,1.93,face),plaster)
        for(const s of [-1,1]){
          rod(shore,at(0,1.92,face),at(s*.84,1.33,face),.03*r,timber)
          block(s*.77,.67,face,.086,1.34,.076,timber)
        }
        block(0,.75,face,1.07,.62,.04,timber)
        for(let j=-2;j<=2;j++){
          const u=face+.03*end,a=j*.194-.077,b=j*.194+.077
          quad(shore,at(a,.5,u),at(b,.5,u),at(b,1,u),at(a,1,u),amber)
        }
        block(0,.83,face+.045*end,1.03,.035,.036,timber)
        block(0,1.286,face,1.75,.1,.086,timber)
        const point=(t,u)=>at(t*end*1.09,1.93-.86*t+.16*t*t+.105*Math.abs(u)**5*t,u*1.54)
        for(let i=-6;i<6;i++){
          const a=i/6,b=(i+1)/6
          for(let j=0;j<2;j++)quad(shore,point(j*.5,a),point(j*.5,b),point((j+1)*.5,b),point((j+1)*.5,a),tile)
          rod(shore,point(1,a),point(1,b),.033*r,timber)
        }
        rod(shore,point(0,1),point(1,1),.044*r,tile)
        rod(shore,point(0,-1),point(1,-1),.044*r,tile)
        block(.84,.62,end*.75,.09,.56,.74,timber)
        for(let j=-1;j<=1;j++){
          const a=end*.75+j*.206-.085,b=a+.17
          quad(shore,at(.9,.43,a),at(.9,.43,b),at(.9,.85,b),at(.9,.85,a),amber)
        }
        block(.91,.69,end*.75,.02,.035,.72,timber)
        block(.86,.51,end*.14,.087,1,.26,wood)
        block(.911,.51,end*.064,.026,.036,.036,brass)
        rod(shore,at(1,1.26,end*1.12),at(1,.995,end*1.12),.012*r,iron)
        lamp(shore,...at(1,.979,end*1.12),.22*r)
      }
      block(0,1.938,0,.12,.084,3.22,tile)
      for(let k=0;k<3;k++)block(1.04+.164*k,-.14*k-.04,0,.2,.18,.93,masonry)
    }
    house(25.9,-1,1.49)
    house(29,1,1.71)
    house(48.2,-1,1.4)
    house(45,1,2.01)
    house(51.1,1,1.63)
    // Docks, village and lighthouse are staggered along the voyage.
    function cask(x,z,r){
      const point=(i,y)=>[x+r*Math.cos(i*Math.PI/5),.32+r*y,z+r*Math.sin(i*Math.PI/5)]
      const bands=[0,.27,.45,2.05,2.23,2.5]
      for(let i=0;i<10;i++){
        triangle(shore,[x,.32+r*2.5,z],point(i,2.5),point(i+1,2.5),wood)
        for(let k=0;k<5;k++){
          const a=bands[k],b=bands[k+1]
          quad(shore,point(i,a),point(i,b),point(i+1,b),point(i+1,a),k%2?iron:wood)
        }
      }
    }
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
      const cargo=mix(x+side*1.1,end,.52)
      box(shore,cargo,.58,z+.24,.65,.52,.61,timber)
      for(const s of [-1,1]){
        box(shore,cargo+s*.234,.58,z+.24,.047,.54,.639,brass)
        box(shore,cargo,.58+s*.206,z+.24,.664,.048,.63,wood)
      }
      cask(cargo-side*.63,z+.28,.242)
      cask(cargo-side*.43,z-.24,.177)
      box(shore,end,1.07,z+.83,.082,2.45,.082,timber)
      rod(shore,[end,2.26,z+.83],[end-side*.68,2.26,z+.83],.046,timber)
      rod(shore,[end,1.91,z+.83],[end-side*.34,2.26,z+.83],.032,wood)
      lamp(shore,end-side*.49,1.95,z+.83,.5)
      for(const s of [-1,1]){
        const line=t=>[mix(x+side*1.1,end,t),.69-.18*Math.abs(Math.sin(t*3*Math.PI)),z+s*.8]
        for(let j=0;j<18;j++)rod(shore,line(j/18),line((j+1)/18),.014,brass)
      }
    }
    pavilion(bankX(16)-1.75,16,1.95,2)
    pavilion(rightBank(21)+1.8,21,2.36,3)
    pavilion(bankX(31)-1.86,31,1.82,1)
    pavilion(bankX(54)-2,54,2.85,5)
    for(let i=0;i<6;i++){
      const z=60+i*5.6
      const span=1.65+random()*.67
      if(i===2||i===5)house(z,i%2?-1:1,span*.79)
      else pavilion((i%2?bankX(z)-1.5:rightBank(z)+2),z,span,i%3?1:2)
    }
    pavilion(channelX(92)-2,92,2.57,4)

    // Small moored skiffs with ribs and a curved reed canopy.
    function skiff(x,z,angle){
      const pt=(u,v,w)=>[x+u*Math.cos(angle)+w*Math.sin(angle),v,z+w*Math.cos(angle)-u*Math.sin(angle)]
      const width=t=>.6*(1-.98*t*t)
      const rail=(t,s)=>pt(s*width(t),.22+.18*t*t,2.45*t)
      for(let i=0;i<12;i++){
        const a=i/6-1,b=(i+1)/6-1
        for(const s of [-1,1]){
          const edge=t=>pt(s*width(t)*.72,-.21,2.45*t)
          quad(shore,edge(a),edge(b),rail(b,s),rail(a,s),wood)
          rod(shore,rail(a,s),rail(b,s),.04,timber)
        }
        quad(shore,rail(a,-1),rail(a,1),rail(b,1),rail(b,-1),timber)
        const curve=(t,w)=>pt(.535*Math.cos(t*Math.PI),.26+.78*Math.sin(t*Math.PI),w)
        const t=i/12,u=(i+1)/12
        quad(shore,curve(t,-.93),curve(u,-.93),curve(u,.42),curve(t,.42),wood)
        for(const w of [-.93,-.28,.42])rod(shore,curve(t,w),curve(u,w),.024,timber)
      }
      lamp(shore,...pt(0,.5,1.21),.28)
    }
    skiff(rightBank(15)-1.66,15,-.21)
    skiff(bankX(20.7)+1.42,20.7,.13)
    skiff(rightBank(48)-1.4,48,.27)
    skiff(bankX(61)+1.1,61,-.18)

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
        if(i>=9 && i<39){
          // Radial joints on the stone arch, with a projecting central keystone.
          const outer=z+(z===front?-.073:.073)
          const l=[x,a,outer],r=[x2,b,outer]
          const p=[x+t*.71,a+.4,outer],q=[x2+next*.71,b+.4,outer]
          quad(shore,l,p,q,r,plaster)
          quad(shore,[x,a,z],l,r,[x2,b,z],plaster)
          rod(shore,l,p,.012,iron)
          rod(shore,p,q,.034,tile)
          if(i===24)box(shore,x,a+.238,outer,.47,.55,.18,masonry)
        }
        rod(shore,[x,y+.6,z],[x2,y2+.6,z],.058,masonry)
        rod(shore,[x,y+.23,z],[x2,y2+.23,z],.032,plaster)
        rod(shore,[x,y,z],[x2,y2,z],.072,tile)
        if(i%2===0){
          box(shore,x,y+.33,z,.15,.79,.15,masonry)
          box(shore,x,y+.737,z,.205,.065,.205,plaster)
        }
        if(i===15||i===33){
          rod(shore,[x,a,z],[x,a-.37,z],.018,iron)
          lamp(shore,x,a-.54,z,.38)
        }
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
      const first=shore.length,phase=(i+2)*16
      if(i%3===0){
        box(shore,x,-.104,z,.31,.092,.31,timber)
        box(shore,x,.047,z,.186,.21,.186,amber)
        box(shore,x,.159,z,.21,.021,.21,timber)
        box(shore,x,.175,z,.158,.019,.158,brass)
      }else{
        const petal=(j,y,r)=>[x+r*Math.cos(j*Math.PI/4+z),y,z+r*Math.sin(j*Math.PI/4+z)]
        const heart=[x,-.155,z],candle=[x,.146,z]
        for(let j=0;j<8;j++){
          const a=petal(j,-.044,.148),b=petal(j+1,-.044,.148)
          triangle(shore,heart,a,b,vermilion)
          triangle(shore,candle,a,b,goldLight)
          triangle(shore,a,petal(j+.5,.091,.236),b,j%2?vermilion:amber)
        }
      }
      for(let j=first+6;j<shore.length;j+=7)shore[j]+=phase
      lights.push(x,.139,z,.74,0,0,phase+1)
    }
    mesh(shore,6)

    // Boat-local geometry; all fittings share one draw call and follow the hull.
    {
      const hemp=13,bronze=14,oak=15,turn=2*Math.PI
      const beam=z=>.735-.031*z*z-.0088*Math.abs(z)**3
      const sheer=z=>.223+.012*z*z+.003*Math.max(0,z-1)**4
      const sole=z=>.112+.013*Math.max(0,z-1)+.054*Math.max(0,z-2.27)**2
      const rail=(side,z,dx=0,dy=0)=>[side*(beam(z)+dx),sheer(z)+dy,z]
      function lathe(x,z,profile,n=12,offset=Math.PI/n){
        const pt=(j,i)=>{
          const [y,r]=profile[j],a=turn*i/n+offset
          return [x+r*Math.cos(a),y,z+r*Math.sin(a)]
        }
        for(let j=1;j<profile.length;j++)for(let i=0;i<n;i++){
          const a=pt(j-1,i),b=pt(j-1,i+1),c=pt(j,i+1),d=pt(j,i)
          if(profile[j-1][1])triangle(hull,a,b,c,profile[j][2])
          if(profile[j][1])triangle(hull,a,c,d,profile[j][2])
        }
      }
      const stern=-1.9,bow=3.3
      for(let i=0;i<26;i++){
        const a=stern+i*.2,b=a+.2
        for(const side of [-1,1]){
          const base=z=>[side*beam(z)*.78,-.26,z]
          quad(hull,rail(side,a),rail(side,b),base(b),base(a),oak)
          // Joinery: solid bulwark, rub rail, capped gunwale and lower chine.
          rod(hull,rail(side,a),rail(side,b),.041,wood)
          rod(hull,rail(side,a,-.032,-.048),rail(side,b,-.032,-.048),.012,timber)
          rod(hull,rail(side,a,-.026,.041),rail(side,b,-.026,.041),.004,bronze)
          rod(hull,rail(side,a,.043,-.078),rail(side,b,.043,-.078),.023,oak)
          if(i%3===0){
            rod(hull,rail(side,a,-.038,-.022),[side*(beam(a)-.106),sole(a)-.013,a],.026,wood)
            box(hull,side*beam(a),sheer(a)+.042,a,.016,.005,.016,bronze)
          }
        }
        // Parallel floorboards cut to the hull, with dark caulking between them.
        for(let j=-5;j<5;j++){
          const corner=(z,k)=>{
            const width=beam(z)*.9
            return [clamp(k*.143,-width,width),sole(z),z]
          }
          if(Math.min(Math.abs(j),Math.abs(j+1))*.143>=beam(a)&&
             Math.min(Math.abs(j),Math.abs(j+1))*.143>=beam(b))continue
          const p=corner(a,j),q=corner(b,j),r=corner(b,j+1),s=corner(a,j+1)
          if(p[0]!==s[0])triangle(hull,p,s,q,wood)
          if(r[0]!==q[0])triangle(hull,q,s,r,wood)
          if(p[0]===q[0])rod(hull,p,q,.0026,iron)
        }
      }
      box(hull,0,.004,stern,beam(stern)*2,.49,.082,oak)
      for(const z of [-1.84,-.83,.94,2.24,2.86]){
        const w=beam(z)-.05,y=sole(z)
        box(hull,0,y+.014,z,2*w,.04,.104,oak)
        for(const s of [-1,1])for(const dz of [-.027,.027])
          box(hull,s*(w-.071),y+.035,z+dz,.015,.003,.015,bronze)
      }
      // The curved stem continues the two rails instead of ending in a block.
      const prow=z=>[0,sheer(z)+.006,z]
      for(const z of [2.7,2.9,3.1]){
        const a=prow(z),b=prow(z+.2)
        for(const s of [-1,1])quad(hull,a,b,rail(s,z+.2),rail(s,z),wood)
        rod(hull,a,b,.012,oak)
      }
      box(hull,0,.174,bow,.183,.622,.074,oak)
      box(hull,0,.455,bow,.196,.042,.094,bronze)
      for(const s of [-1,1]){
        box(hull,s*.113,.238,2.77,.05,.205,.057,oak)
        box(hull,s*.113,.338,2.77,.068,.016,.074,bronze)
      }
      // Hempen line lies on the planks; lead its free end up to the bow cleat.
      const coil=t=>{
        const a=t*turn*3.2-.4,r=.084+.11*t
        const x=-.18+r*Math.cos(a),z=1.82+1.23*r*Math.sin(a)
        return [x,sole(z)+.013+.002*Math.sin(a*2),z]
      }
      for(let i=0;i<128;i++)rod(hull,coil(i/128),coil((i+1)/128),.0105,hemp)
      rod(hull,coil(0),[-.14,.139,1.746],.0105,hemp)
      rod(hull,[-.14,.139,1.746],[-.195,.138,1.766],.0105,hemp)
      const lead=[coil(1),[-.106,.138,2.04],[-.15,.145,2.125],[-.17,.179,2.22],
        [-.166,.181,2.294],[-.128,.231,2.51],[-.148,.295,2.753],
        [-.143,.3,2.805],[-.079,.304,2.8],[-.076,.303,2.733],[-.185,.302,2.714]]
      for(let j=1;j<lead.length;j++)rod(hull,lead[j-1],lead[j],.011,hemp)
      // Spare paddle secured inside the port rail.
      const oar=t=>[-.635+t*.252,.211+t*.03,-.48+t*2.94]
      rod(hull,oar(0),oar(1),.022,wood)
      for(const t of [.57,.84])for(let j=0;j<4;j++){
        const a=t+j*.0047
        rod(hull,oar(a),oar(a+.0044),.027,hemp)
      }
      rod(hull,oar(.945),oar(.96),.024,bronze)
      rod(hull,oar(.96),oar(1),.027,oak)
      box(hull,...oar(1),.076,.05,.036,wood)

      // Turned stand, aged metal ferrules and a silk lantern in a fluted cage.
      const lx=.44,lz=1.94
      lathe(lx,lz,[
        [.115,.098],[.166,.098,oak],[.18,.077,bronze],[.205,.061,wood],
        [.428,.05,oak],[.432,.06,bronze],[.456,.061,iron],[.49,.055,wood],
        [.526,.118,oak],[.533,.125,bronze],[.55,.125,oak],[.556,.109,bronze],
        [.577,.107,iron],[.581,.095,brass],[.581,0,oak]
      ])
      const branch=z=>[lx,.269,z]
      rod(hull,branch(lz-.08),[beam(lz)-.018,.284,lz],.029,oak)
      const light=(a,t)=>{
        const r=.095+.05*Math.sin(Math.PI*t)
        return [lx+r*Math.cos(a),.579+.304*t,lz+r*Math.sin(a)]
      }
      for(let i=0;i<24;i++){
        const a=turn*i/24,b=turn*(i+1)/24
        for(let j=0;j<8;j++){
          const t=j/8,v=(j+1)/8
          quad(hull,light(a,t),light(a,v),light(b,v),light(b,t),amber)
          if(i%3===0)rod(hull,light(a,t),light(a,v),.0036,oak)
        }
      }
      lathe(lx,lz,[
        [.88,0],[.88,.105,iron],[.895,.117,bronze],[.898,.13,brass],
        [.909,.132,oak],[.924,.083,iron],[.941,.065,oak],
        [.945,.069,brass],[.962,.056,bronze],[.966,0,iron]
      ],16)
      for(let i=0;i<18;i++){
        const handle=t=>[lx+.079*Math.cos(t* Math.PI/18),.924+.109*Math.sin(t*Math.PI/18),lz]
        rod(hull,handle(i),handle(i+1),.005,iron)
      }
      cabinLights.push(lx,.739,lz-.168,.64,0,0,1)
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

    // Draw opaque surfaces front to back before the sky, then add glowing sprites.
    const order=[5,6,10,2,0,4,1,3,7,8,9,11]
    sets.sort((a,b)=>order.indexOf(a.mode)-order.indexOf(b.mode))
    gl.enable(gl.DEPTH_TEST)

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
    let previousView='',lastReflection=null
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
        lastReflection=null
      }
      aspect=w/h
      focal=aspect<.9?1.13:1.55
      gl.uniform3f(u.eye,x,y,z)
      gl.uniform4f(u.angles,Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch))
      gl.uniform2f(u.lens,focal/aspect,focal)
      gl.uniform1f(u.seconds,time)
      gl.uniform1f(u.completed,completed?1:0)
      gl.uniform1f(u.discoveries,discoveries)
      gl.uniform4f(u.vessel,x,z,Math.sin(heading),Math.cos(heading))
      gl.uniform1f(u.speed,speed)
      // Water ripples run at the display rate. Refresh the mirror on camera
      // motion or moving light changes, at a lower rate while moored.
      const ref=lastReflection
      if(!ref||Math.abs(time-ref.time)>.075||Math.abs(yaw-ref.yaw)+Math.abs(pitch-ref.pitch)>.002||
          Math.abs(y-ref.y)>.008||Math.abs(z-ref.z)>.09||ref.discoveries!==discoveries){
        drawScene(true,mirrorWidth,mirrorHeight)
        lastReflection={time,yaw,pitch,y,z,discoveries}
      }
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
