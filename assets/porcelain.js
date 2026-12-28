// Shared ECharts styling. The analytical datasets and click targets stay unchanged.
window.porcelain=function(id,option,enabled){
 const grad=(start,end,vertical=false)=>new echarts.graphic.LinearGradient(0,0,vertical?0:1,vertical?1:0,[{offset:0,color:start},{offset:1,color:end}])
 const tones=['#56cbb9','#f3c17a','#76a9ef','#d99ca4','#9eb893','#afa9ee','#84d0e2','#e48f63','#c8b67d','#79a8a4']
 const contrast=['#285e70','#388a96','#416a9b','#a56f52','#386577','#854f64','#456952','#5d5786']
 const maxDelay=(n,j=0)=>Math.min(340,n*24+j*22)
 const o={...option,animation:enabled,animationDuration:850,animationDurationUpdate:420,animationEasing:'cubicOut',animationEasingUpdate:'cubicOut',animationThreshold:2500,color:tones,
 textStyle:{color:'#d5e5ee',fontFamily:'Segoe UI, Microsoft YaHei, sans-serif',fontSize:13},
 tooltip:{confine:true,backgroundColor:'rgba(5,20,37,.97)',borderColor:'#547c8a',padding:[10,14],textStyle:{color:'#edfafc',fontSize:13,lineHeight:22},extraCssText:'box-shadow:0 9px 28px #010d20aa;border-radius:10px',...option.tooltip}}
 if(o.legend)Object.assign(o.legend,{icon:'roundRect',top:8,itemGap:17,itemWidth:14,itemHeight:8,selectedMode:false})
 for(const key of ['xAxis','yAxis']){
  const axis=o[key]
  if(!axis)continue
  const cat=axis.type==='category'
  axis.axisLabel={color:cat?'#daebf7':'#9cbad1',fontSize:cat?13:12,margin:13,hideOverlap:true,...axis.axisLabel}
  if(!cat){
   axis.splitLine={show:true,lineStyle:{type:'dashed',color:'#36536c78'}}
   axis.axisLine={show:false};axis.axisTick={show:false}
  }else axis.axisLine={lineStyle:{color:'#3c5b74'}}
 }
 if(o.grid)o.grid={...o.grid}
 if(o.title&&id===7)Object.assign(o.title,{top:4,backgroundColor:'#162e42',borderRadius:6,padding:[6,12]})
 if(id===7)o.grid.top=52
 if(id===16||id===12)o.grid.top=52
 if(id===2)o.grid.top=45
 if([3,5,11,21].includes(id)&&o.legend)o.grid.top=55
 if(id===19)o.grid.top=55
 const horizontal=o.yAxis?.type==='category'
 o.series=o.series.map((src,j)=>{
  const s={...src,animationDelay:n=>maxDelay(n,j),animationDuration:enabled?850:0,animationEasing:'cubicOut'}
  if(s.type==='bar'){
   const stacked=s.stack&&id!==8
   s.barMaxWidth=stacked?27:id===19?13:id===20?31:17
   s.emphasis={focus:stacked?'series':'self',itemStyle:{shadowBlur:9,shadowColor:'#86e5e340'}}
   s.blur={itemStyle:{opacity:stacked?.38:.69}}
   s.itemStyle={...s.itemStyle,borderRadius:stacked?0:id===8&&j===0?[6,1,1,6]:horizontal?[1,6,6,1]:[5,5,0,0]}
   if(stacked){
    s.itemStyle.borderWidth=.5;s.itemStyle.borderColor='#0c1e30'
    if([3,5].includes(id)){
     s.itemStyle.color=[tones[1],tones[0],tones[2]][j]
     s.label={show:true,position:'inside',color:'#102437',fontWeight:700,fontSize:12,formatter:p=>p.value>13?p.value.toFixed(1)+'%':''}
    }
    if(id===11)s.itemStyle.color='hsl('+((179+137*j)%360)+',43%,'+(54+j%3*7)+'%)'
   }else{
    s.showBackground=id!==8&&id!==12
    s.backgroundStyle={color:'#a2cce00c',borderRadius:5}
    const fills=[grad('#21677b','#67e0c5'),grad('#8a583f','#f6c47a'),grad('#395d99','#94bffb')]
    if(id===8||id===19)s.itemStyle.color=j===1?fills[1]:id===8?grad('#67e0c5','#21677b'):fills[0]
    else s.data=src.data.map((v,k)=>{
     let pt=typeof v==='object'&&v!==null?{...v}:{value:v}
     const hot=['#f3c47f','#f1c581'].includes(pt.itemStyle?.color)
     const fill=id===20?fills[k]:id===12?grad(hot?'#ffdb95':'#69d8c9',hot?'#a26a42':'#285679',true):hot?fills[1]:[14,6].includes(id)?fills[2]:fills[0]
     pt.itemStyle={...pt.itemStyle,color:fill}
     return pt
    })
    if(s.label)s.label={...s.label,color:'#e2f3fb',distance:10,fontSize:13,fontWeight:500}
    if(id===12)s.label={show:true,position:'top',color:'#daedff'}
    if(id===19)s.label={show:true,position:'right',color:'#daedff',formatter:'{c} / 5'}
    if(id===8)s.barMaxWidth=22
   }
  }
  if(s.type==='scatter'){
   const diamond=s.symbol==='diamond'
   s.itemStyle={...s.itemStyle,opacity:.9,borderColor:diamond?'#ffe7b1':'#c0fbf74d',borderWidth:1.3,shadowBlur:diamond?12:5,shadowColor:diamond?'#f8a23370':'#41f1cf35'}
   s.emphasis={scale:1.45,itemStyle:{borderColor:'#ffefcc',shadowColor:'#fcb175',shadowBlur:14,opacity:1}}
   s.animationDuration=enabled?680:0
   if(diamond)s.label={...s.label,distance:7,backgroundColor:'#172839',padding:[3,6],borderRadius:4}
  }
  if(s.type==='boxplot'){
   s.boxWidth=[28,62];s.itemStyle={color:'#22556a',borderWidth:2,borderColor:'#7adacc'}
   s.emphasis={itemStyle:{borderColor:'#ffd598',color:'#38616a'}}
  }
  if(s.type==='heatmap'){
   o.visualMap={...o.visualMap,inRange:{color:['#142b43','#1c5772','#228894','#54b99f','#ead388','#f5b565']},itemHeight:145,itemWidth:10,bottom:10}
   s.itemStyle={borderColor:'#0c1d32',borderWidth:2.5,borderRadius:5}
   s.label={...s.label,fontSize:12,formatter:p=>p.value[3]?'{'+(p.value[2]>o.visualMap.max*.55?'ink':'light')+'|'+p.value[3]+'}':'',rich:{ink:{color:'#0d2737',fontWeight:700},light:{color:'#e6f4fa'}},textBorderWidth:0}
   s.emphasis={itemStyle:{borderWidth:2,borderColor:'#ffdc91',shadowBlur:8,shadowColor:'#fbbd5a70'}}
   s.animationDelay=n=>Math.min(390,(n%o.xAxis.data.length)*14+Math.floor(n/o.xAxis.data.length)*9)
  }
  if(s.type==='line'){
   s.lineStyle={width:3,color:'#71ddce',shadowBlur:10,shadowColor:'#58dbc448'}
   s.areaStyle={opacity:1,color:grad('#44cbb75e','#41a0bf00',true)}
   s.symbol='circle';s.symbolSize=10
   s.itemStyle={borderWidth:2,borderColor:'#173445'}
   s.label={show:true,position:'top',color:'#d3f8f4',distance:9}
   s.animationDuration=enabled?1100:0
  }
  if(s.type==='pie'){
   s.radius=['49%','72%'];s.color=[tones[1],tones[0],tones[2]]
   s.itemStyle={borderColor:'#0a1a2c',borderWidth:3,borderRadius:5}
   s.labelLine={length:14,length2:13,smooth:.28}
   s.emphasis={scale:true,scaleSize:7,itemStyle:{shadowColor:'#578ba3aa',shadowBlur:14}}
   s.animationType='expansion';s.animationDelay=0
  }
  if(s.type==='treemap'){
   o.color=contrast;s.color=contrast;s.animationDelay=0;s.animationDurationUpdate=470
   s.itemStyle={borderWidth:2,borderColor:'#0e2031',gapWidth:3,borderRadius:6}
   s.label={...s.label,lineHeight:22,fontSize:14,fontWeight:600,textBorderWidth:2,textBorderColor:'#10263777'}
   s.emphasis={itemStyle:{borderColor:'#ffcc84',borderWidth:3}}
  }
  return s
 })
 return o
}

