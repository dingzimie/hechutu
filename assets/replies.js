// Offline, record-scoped answers. No fuzzy two-character fallbacks.
(function(root){
const highlights={
 B0002:[
 [/磬王|为什么.*(珍贵|重要|有名)/,'据馆藏介绍，在我国发现的青铜时代早期同类器物中，我的体量最大，年代也最早，因此被称为“黄河磬王”。','为什么叫黄河磬王？'],
 [/价值|意义|研究什么/,'研究者能通过我了解古代音乐史、乐器制作工艺和齐家文化的社会风貌。','研究你有什么意义？']],
 B0003:[
 [/原藏|原来.*哪|以前.*哪|哪座寺/,'我原藏于青海瞿昙寺，后来由青海省博物馆收藏。','你原来藏在哪座寺？'],
 [/布施|谁送|皇帝/,'档案记载，布施这尊观音像的是明朝永乐皇帝朱棣。','哪位皇帝布施了你？'],
 [/外观|特点|样子|长什么/,'我高146厘米，遍体鎏金，面含微笑，身姿婀娜。','造像有什么特点？']],
 B0004:[
 [/铜锡|铜和锡|合范|工艺|怎么铸/,'鉴定发现，我的铜锡配比为 1∶0.096，制作时采用了合范铸造技术。','铜和锡的比例是多少？'],
 [/纹饰|七星|星纹|图案|镜背/,'镜背铸有七角星纹和斜线纹，边缘有两个穿孔。','镜背有什么图案？'],
 [/镜柄|怎么拿|怎么握/,'出土时，我的镜背还留有用细绳捆绑木质镜柄的痕迹。','怎么知道你有镜柄？']],
 B0005:[
 [/谁.*(发现|锄|挖)|发现者/,'1989年9月，村民赵菊花在兴修农田水利时把我锄了出来。','是谁发现了你？'],
 [/图案|画了什么|纹饰|花纹/,'靴面用黑彩画了双线条、折线纹和三角纹，合起来是一幅完整的几何图案。','靴面上画了什么？']],
 B0001:[
 [/几组|分组|多少组|几个人|多少人/,'舞蹈人像分成两组，大家头戴宽大的头饰，穿着裙子，手拉着手。档案没有写明总人数。','舞蹈人像分成几组？'],
 [/画的|画着|画了|舞姿|图案|纹饰|跳舞|特点|外观/,'我的内壁上画着两组舞者。他们戴着宽大的头饰，下身穿裙，手拉着手跳集体舞。','内壁上画的是什么？'],
 [/为什么.*(重要|珍贵)|价值|意义|反映|记录了什么|说明了什么/,'这两组手拉手的舞者，让人能从一件陶盆上看到五千多年前河湟谷地先民集体舞蹈的场景。','这幅画记录了什么？']],
 B0046:[
 [/平衡|不倒|站稳|支撑|几只脚|踩着|踏着|脚下/,'我的三只蹄子腾空，右后蹄踏在一只展翅回望的飞鸟上。整匹马的重量集中在这个支点上。','只靠一只蹄子，怎么保持平衡？'],
 [/^(?!.*为什么).*旅游.*(标志|标识)/,'1983 年，我被确定为中国旅游标志。','何时成为中国旅游标志？']],
 B0047:[
 [/伏羲|龙图腾|寓意|象征/,'有人把图案与伏羲或早期龙图腾联系起来。这只是对人面、手指和鱼身组合的解释，档案没有给出定论。','这条鱼和伏羲有关吗？'],
 [/画的|画着|画了|像人|鲵鱼纹|图案|纹饰|特点/,'我的腹部画着一条弯身折尾的黑色鲵鱼。仔细看，鱼头很像人脸，两侧还画出了像人的手臂和手指。','为什么鱼头看起来像人？']],
 B0131:[
 [/材质|材料|什么做|什么制成/,'杯身用一整块五彩缠丝玛瑙雕成，兽嘴处还镶了金。','杯身是什么材质？'],
 [/杯塞|兽嘴|镶金|用途|做什么用|什么用|干嘛/,'我是酒杯。兽嘴处镶金的部分是杯塞。','兽嘴上的金饰有什么用？'],
 [/工艺|俏色|怎么做|如何制/,'工匠顺着玛瑙天然的形状和色带雕出兽首，再给兽嘴处镶金。这种利用原料颜色来设计造型的手法叫俏色。','什么是俏色？']],
 B0167:[
 [/铭文|刻.*字|写.*什么|哪几个字/,'我的盖内和腹底铸有“晋侯作向太室宝尊彝”。这段铭文是判断我用于宗庙祭祀的重要依据。','铭文写在哪里，写了什么？'],
 [/谁的墓|墓主|哪位晋侯|谁的陪葬/,'我出土的 114 号墓是第一代晋侯燮父的墓。','墓主人是谁？'],
 [/用途|祭祀|什么用|用来|做什么的/,'我是宗庙祭祀用的礼器。盖内和腹底的铭文“晋侯作向太室宝尊彝”说明了这一用途。','怎么知道你是祭祀用的？']],
 B0506:[
 [/为什么.*(叫|星云)|星云纹|纹饰|图案/,'镜背的四枚圆乳划出四个区域，每区有九枚小乳钉，用曲线连起来就像星座。钮座外和镜缘各有一周十六连弧纹。','星云纹是什么样的？'],
 [/断代|判断年代/,'这类纹饰出现于汉武帝初年前后，西汉中期流行，到王莽时期消失。这段流行时间有助于考古人员判断墓葬年代。','为什么能用它判断年代？']]
}
const clean=s=>String(s||'').trim().replace(/[。；]+$/,'')
const valid=s=>s&&!/暂无|暂未|未查|未见|未披露|不详|未知|待核|未公开|无记录|^无$|未载|未公布/.test(s)
const date='(?:1[89]\\d{2}|20[0-2]\\d|[一二][〇零○九][〇零○一二三四五六七八九]{2})(?:[—至-]\\d{4})?年(?:[一二三四五六七八九十\\d]+月(?:[一二三四五六七八九十\\d]+日)?)?'
const numeral='[约近余零〇一二三四五六七八九十百千两点\\\\d.．—~至～]+'.replace('\\\\d','\\d')
const units='(?:毫米|厘米|公分|千米|米|cm|mm|m)'
const sizes={高度:'通高|器高|总高|残高|高',长度:'通长|全长|总长|残长|长',宽度:'通宽|宽',口径:'口径|口直径',底径:'底径|足径',腹径:'腹径|最大腹径',直径:'直径|径',厚度:'厚度|厚',重量:'重量|重|质量',纵向:'纵',横向:'横'}
const weightUnit='(?:公斤|千克|毫克|克|斤|kg|g)'
function measure(text){
 const re=new RegExp('('+Object.values(sizes).join('|')+')(?:为|约为|约|仅|达|是|有)?('+numeral+'(?:'+units+'|'+weightUnit+'))','ig')
 let found={}
 for(const m of text.matchAll(re)){
  const key=Object.keys(sizes).find(k=>sizes[k].split('|').includes(m[1]))
  if(!key||found[key]||key==='重量'!==new RegExp(weightUnit+'$','i').test(m[2]))continue
  if(/(?:耳|颈|眼|鼻|柄|嘴|足|头|座|盖|尾|边|手|翼|蹄|钮|心|刃|带|纹|环|身上|距今)$/.test(text.slice(0,m.index))&&key!=='重量')continue
  found[key]=m[0]
 }
 return found
}
function excavation(c,story){
 // Some supplied "excavation" fields contain a dynasty, custody address or donation date.
 let place='',when=''
 const rawP=clean(c.出土地点),rawT=clean(c.出土时间)
 const site=/天宫|沉船|墓|遗址|窖藏|遗迹|地宫|俑坑|遗存|陪葬坑|考古|废墟/
 const reject=/征集|移交|收藏|博物|捐|传世|旧藏|存放|原置|出版|现藏|调拨|馆藏|待核|纪念馆|原藏|原立|收购|购入|据传/
 if(valid(rawP)&&!reject.test(rawP)&&site.test(rawP))place=rawP
 const chunks=story.split(/[。！？；\n]/)
 for(const s of chunks){
  if(!/出土|发掘|考古发现/.test(s)||!valid(s)||/出土时间不|出土地不|同类|其他文物|据传|出土情况/.test(s))continue
  const fragment=s.match(/[^，：]{0,65}(?:出土|发掘|考古发现)[^，：]{0,55}/)?.[0]||''
  const before=fragment.split(/出土|发掘|考古发现/)[0]
  const time=before.match(new RegExp(date,'g'))?.at(-1)
  if(!when&&time&&!reject.test(before)&&!/(制作|铸造|创作|印刷|刻立|绘制|修复|入藏)/.test(before))when=time
  let p=fragment.match(/(?:出土于|出土自|发掘于)([^，：、]{2,45})/)?.[1]
  if(!p&&before){
   p=before.split(new RegExp(date)).at(-1).split(/在|于|从|来自/).at(-1).replace(/(?:抢救性|科学|考古|发掘|清理|中|内|时)+$/,'').trim()
   if(!/县|村|镇|市|乡|墓|坑|遗址|窖藏|地宫|寺|区|省|陵|湾|山|沟|塔|堆|城|屯|街|河|滩|庄|路|旗|窑|洞|寨/.test(p))p=''
  }
  if(!place&&p&&!/还有几件|境$|展出|进行|维修|与同墓|文中|曾$|它与|展示/.test(p)&&p.length>=2&&p.length<=36&&!reject.test(p)&&!/[的“”]|出土|发现|遗物|考古队|研究所|该件|这件|最早|文物|发掘/.test(p))place=p
 }
 if(valid(rawT)&&!reject.test(rawT)&&new RegExp(date).test(rawT)&&(/出土|发掘/.test(rawT)||place&&/出土|发掘/.test(story)&&!reject.test(story)))when=rawT
 // The narrative can mention a different object, or record discovery without the word 出土.
 const checked={
  B0001:['青海省同德县宗日遗址','1995年','青海省文物考古研究所发掘了宗日遗址。'],
  B0004:['青海贵南县尕马台齐家文化墓地M25号墓','1977年','考古工作者为配合龙羊峡水库施工，在墓主人胸前发现了我。'],
  B0005:['青海乐都柳湾原始社会公共墓地以东三百米处','1989年9月','村民赵菊花在兴修农田水利时发现了我。'],
  B0110:['呼和浩特市万部华严经塔','1986年'],
  B0197:['北魏墓群',''],B0334:[rawP,'1985年11月','档案记载，我由广河县文化馆发掘出土。'],
  B0395:['',''],B0404:[rawP,'1990年'],B0473:['北周李贤夫妇合葬墓','1983年']
 }[c.藏品唯一编号]
 if(checked)return {place:checked[0],when:checked[1],discoverer:checked[2]}
 if(place&&valid(rawT)&&/^\d{4}年(\d+月)?$/.test(rawT)&&/出土|发掘|天宫|沉船/.test(story)&&!reject.test(rawT))when=rawT
 return {place,when}
}
function build(c,m,p,peers,chat){
 const id=c.藏品唯一编号,title=c.规范藏品名,story=c.故事||'',era=c.馆方标注的年代||c.统一年代分组,cat=c['类别(平台统一)'],museum=m.博物馆名称
 const link=c.故事来源||c.来源链接,gradeLink=c.文物等级证明链接||link
 const sentences=story.match(/[^。！？\n]+[。！？]?/g)||[]
 const pieces=story.split(/[。！？；\n]/).filter(Boolean)
 const history=c.来源经历
 const catalogueOnly=c.资料口径==='名录档案'
 const archeo=c.资料口径?{}:excavation(c,story)
 const dims=measure(valid(c.文物尺寸)?c.文物尺寸:story)
 const material=({B0002:'石',B0003:'铜质鎏金',B0004:'铜锡合金',B0005:'夹砂红陶'})[id]|| (valid(c.文物材质)?c.文物材质:({'青铜器':'青铜','彩陶':'彩陶','瓷器':'瓷','陶器':'陶','金器':'金','银器':'银','玉器':'玉'}[c['类别(馆方原文)']]||title.match(/青铜|青瓷|白瓷|彩陶|灰陶|红陶|黑陶|玛瑙|白玉|青玉|陶瓷/)?.[0]))
 const openings={
  B0001:'看我的内壁，手拉着手的舞者已经在这里跳了五千多年。你想先看看他们的动作，还是听听我在宗日遗址出土的故事？',
  B0003:'我曾藏在青海瞿昙寺。走近看，能看到造像上的一层鎏金，还有嘴角的微笑。',
  B0004:'镜背的七角星和边缘的两个穿孔，分别留下了纹饰和使用方式的线索。你想先看哪一处？',
  B0046:'仔细看我的四只蹄子，只有一只落在飞鸟背上。想知道我是怎么站稳的吗？',
  B0047:'看看我腹部的那条鱼。它有弯曲的尾巴，也有一张像人的脸。想知道人们怎样解读这幅图案吗？',
  B0131:'留意兽首上深浅交错的色带。它们来自一整块五彩缠丝玛瑙，工匠顺着这些色带雕出了我的模样。',
  B0167:'我的盖内和腹底藏着一段铭文。正是这些字，让人们知道了我在西周的用途。',
  B0506:'看我的镜背，四组小乳钉被曲线连起来，像夜空里的星座。这就是星云纹。'
 }
 const archive='我是'+title+'，馆方标注的年代为'+era+'，现由'+museum+'收藏。'
 const special=highlights[id]||[]
 const first=(re)=>{const t=pieces.find(t=>re.test(t)&&valid(t));return t?t+'。':''}
 const fact={
  discoverer:archeo.discoverer,storage:id==='B0334'?'1988年12月，我被转交临夏州博物馆收藏。':'',
  name:archive,era:'馆方标注的年代是'+era+'。',museum:'我收藏在'+museum+'。',address:m.馆址?museum+'的地址是'+m.馆址+'。':'',
  place:archeo.place?'出土地点是'+archeo.place+'。':'',time:archeo.when?'出土或发掘时间为'+archeo.when+'。':'',
  category:cat?'档案将我归在“'+cat+'”类。':'',grade:c.珍贵等级?'我的登记等级是'+c.珍贵等级+'。':'我的档案中没有核定等级的记录。',honor:c.荣誉称号?'档案记录的称号或保护信息为“'+c.荣誉称号+'”。':'',
  size:valid(c.文物尺寸)&&new RegExp(units+'|开本|开、').test(c.文物尺寸)?clean(c.文物尺寸)+'。':Object.entries(dims).filter(([k])=>k!=='重量').map(x=>x[1]).join('，'),
  material:material&&!catalogueOnly?'档案记载的材质为'+clean(material)+'。':'',
  value:valid(c.历史文化价值)?clean(c.历史文化价值)+'。':first(/重要依据|反映了|重要实物|提供了|见证了|体现了|研究.{2,16}的重要/),
  use:({B0131:'我是酒杯。',B0220:'经专家考证，我是墓主人生前饮酒用的白玉杯。',B0297:'这件内彩陶钵用于日常盛放食物。'})[id]||first(/用来|用于|用作|用途是|盛酒|盛水|饮酒|祭祀的礼器|专供|是.{1,12}的(容器|工具|用具|乐器)/),
  design:first(/饰有|绘有|图案|纹样|纹饰|刻有|装饰|彩绘出|内壁描绘|外壁|造型|作.{1,8}状|呈.{1,8}形/),
  craft:first(/铸造|铸成|烧制|烧成|制成|雕刻而成|采用.{1,15}工艺|锤揲|制作工艺|镶嵌|锻造|绘制/),
  meaning:first(/象征|寓意|寄托|意指/),inscription:first(/铭文|题字|刻有.{0,15}字|刻写|铸有.{0,12}字|题记|款识|落款|可辨.{0,15}字/),
  maker:first(/由.{2,12}(制作|创作|绘制|铸造)|是.{2,20}的(代表作|成名作|作品)|作者是/),
  source:'档案编号 '+id+'。'+(c.来源标题?'资料来自《'+c.来源标题+'》。':'')+(c.查阅日期?'查阅日期为 '+c.查阅日期+'。':''),
  photo:p?(p.路径?'图源署名为':'可以在来源页查看图片或图版。来源为')+(p.署名||'未注明')+'。'+(p.图注?p.图注+'。':'')+'授权状态为'+(p.授权||'待核实')+'。':'这件文物的图片和图源仍待补充。'
 }
 const labels={address:'馆址',category:'类别',time:'出土时间',place:'出土地点',discoverer:'发现者',maker:'制作者',size:'尺寸',material:'材质',value:'历史价值',use:'具体用途',design:'外观与纹饰',craft:'制作工艺',meaning:'图案的寓意',inscription:'铭文信息',honor:'荣誉称号',age:'确切年岁',owner:'原主人',excavate:'出土经过',storage:'入藏时间',color:'颜色',origin:'制作地点',exhibit:'当前展出情况',price:'市场价格',reason:'具体原因',count:'确切数量',museumTime:'参观与预约信息',naming:'名称由来'}
 function missing(k){return '现有档案没有明确记载'+(labels[k]||k)+'。'}
 const respond=(text,url=link,ids=[])=>[text,url,ids]
 const suggest=special.map(x=>x[2])
 if(history)suggest.push('你有怎样的流传经历？')
 for(const [k,t] of [['place','你在哪里出土？'],['material','你是什么材质？'],['size','你的尺寸是多少？'],['time','你是哪年出土的？'],['value','你有什么历史价值？'],['inscription','有哪些铭文？'],['use','你是做什么用的？'],['design','外观有什么特点？'],['era','你来自哪个年代？'],['museum','你收藏在哪里？'],['grade','你是几级文物？']])if(fact[k]&&(k!=='grade'||c.珍贵等级))suggest.push(t)
 if(story)suggest.push('讲讲你的故事')
 if(peers.length)suggest.push('同馆还有谁？')
 suggest.push('资料来源是什么？')


 function reply(raw){
  const q=raw.trim().replace(/[\s？?！!。]+/g,'').replace(/^(你好|您好|谢谢)[，,、]?(.+)/,'$2').replace(/^(请问|我想知道|请告诉我)[，,、]?/,'').replace(/^(?:你|您|它)?是?从哪里来(的)?$/,'来自哪里')
  const result=(text,url=link,ids=[])=>{chat.lastSource=url;return respond(text,url,ids)}
  if(/^(你好|您好|在吗|嗨|你好呀|hello|hi)$/i.test(q))return result('你好！'+archive)
  if(/^(谢谢你?|感谢|再见|拜拜|多谢)$/.test(q))return respond('很高兴和你聊这件文物。')
  if(/^(讲|说|介绍|聊)(一讲|一说|一下|一聊|讲|说|聊)?(你|自己|这件文物)?(吧|好吗|可以吗)?$/.test(q))return result(archive)
  if(/为什么.*(跳舞|手拉手|穿裙|画.*舞)/.test(q)&&id==='B0001')return result('档案记载了舞者的装束和动作，没有说明他们为何起舞，也没有交代画这幅图的用意。')
  if(/为什么.*(成为|选).{0,6}旅游/.test(q)&&id==='B0046')return result('档案只记载了我在1983年被确定为中国旅游标志，没有说明具体评选理由。')
  if(/(你|它)?是国宝吗|是不是国宝|算国宝吗/.test(q)&&/国宝级/.test(story))return result('收录的介绍称我为“国宝级文物”。'+fact.grade)
  if(/^(资料|出处|来源|依据|证据|参考|原文|(?:你)?怎么知道(的|呢|的呢)?$|从哪知道|有链接|靠谱吗|真的假的|信息来源|数据来源|给我出处)/.test(q)&&!/出土|照片|图片|图源|等级|流传|入藏/.test(q)){
   const text=chat.topic==='history'&&chat.lastSource===history?.依据?'刚才的流传经历见这条资料。':chat.lastSource===gradeLink&&gradeLink!==link?'刚才的等级信息来自这件文物的等级证明。':fact.source
   return respond(text,chat.lastSource||link)
  }
  const asksHistory=/流传|传承|递藏|原藏|旧藏|怎么.{0,6}(发现|出现在|进馆)|怎么来到|入藏|征集|捐赠|捐献|被谁收藏过|来自哪里/.test(q)
  const asksExcavation=/出土|发掘|何处发现|在哪.{0,5}发现/.test(q)
  const historyFollowup=chat.topic==='history'&&/^(那|那么|后来|具体)?(在哪|哪里|谁|什么时候|何时|哪年|后来的事)(呢|吗)?$/.test(q)
  if((history||c.资料口径)&&!/照片|图片|图源/.test(q)&&(asksHistory||asksExcavation||historyFollowup)){
   chat.topic='history'
   if(!history)return result('现有档案没有明确记载这件文物的出土或入藏经过。'+fact.museum)
   if(asksExcavation&&!history.类型.includes('出土'))return result('现有档案没有明确记载考古出土时间或地点。已记录的经历为'+history.类型+'。'+history.说明,history.依据)
   return result(history.说明,history.依据)
  }
  if(/同馆|伙伴|其他文物|别的文物|同伴|朋友/.test(q)&&!/同馆.{0,3}吗/.test(q))return result(peers.length?'还可以和同馆的这些文物聊聊。':'目前没有收录其他同馆对话文物。','',peers.slice(0,3))
  if(/^(继续|接着|再讲|然后|后来|还有|再说|下一段|讲下去|多说|能再讲|接下来)(讲讲|讲|一点|一些|呢|吗|吧|说说|说|下去|什么|你的故事|故事|讲下去|多一点)*$/.test(q)){
   if(chat.topic==='story'){
    if(chat.index>=sentences.length)return result('这件文物的故事已经讲完了。你可以换一个具体问题。')
    return result(sentences[chat.index++])
   }
   if(chat.topic==='place'&&fact.time){chat.topic='time';return result(fact.time)}
   if(chat.topic==='time'&&fact.place){chat.topic='place';return result(fact.place)}
   if(chat.topic==='size'||dims[chat.topic])return result(fact.size?'档案中的尺寸记录是'+clean(fact.size)+'。':missing('size'))
   return respond('你想继续听文物故事，还是追问刚才的某个细节？可以直接说“讲故事”或写下问题。')
  }
  if(/^(讲讲|讲|说说|介绍|我想听|听听|再讲讲|从头讲|再讲一遍).{0,9}(故事|经历|生平)(吗|吧)?$|^(你|它|这件文物)?(背后|的|背后的|有什么|有哪些|有啥|有什么特别的|有什么样的)?(故事|经历|历史故事|传说)(吗|呢|是什么)?$/.test(q)){
   chat.topic='story';chat.index=1
   return result(sentences[0]||'这件文物没有收录故事正文。'+archive)
  }
  const asks=[],want=k=>{if(!asks.includes(k))asks.push(k)}
  const event=/出土|挖出|发掘|发现|找到|挖到|挖掘|挖出来|锄出/.test(q)
  const time=/啥时候|什么时候|何时|哪年|哪一年|几时|几几年|哪一年的|时间|日期|年代|年份|多久|哪天|哪一年的|何年/.test(q)
  const where=/哪[里儿]|何地|什么地方|何处|地址|地点|什么位置|哪里|在哪|哪个|哪座|哪被|哪出|哪挖|哪发现|哪发掘/.test(q)
  const follow=/^(那|那么|还有|具体|那是|是)?(啥时候|什么时候|哪年|哪一年|何时|时间|在哪里|在哪儿|在哪|哪里|地点|何地|哪儿|是什么地方|谁)(呢|啊|呀|的|吗)*$/.test(q)
  const archaeology=event||follow&&['time','place','discoverer','excavate'].includes(chat.topic)
  if(/价格|市值|值多少|多少钱|卖多少|市价|值钱|价值多少|估价/.test(q))return result('档案没有市场估价，不能根据文物等级推算价格。','')
  if(/门票|几点|开放时间|预约|开馆时间|闭馆/.test(q))return result(missing('museumTime')+'请查阅'+museum+'的最新公告。',m.官网||'')
  if(/在展|展厅|展出|展柜|能看到|能见到/.test(q))return result('收藏单位是'+museum+'，目前是否展出需要向馆方确认。',m.官网||link)
  if(archaeology){
   if(/谁|什么人|哪支队/.test(q))want('discoverer')
   if(time||/哪[个一]?(朝代|时期|世纪)出土/.test(q))want('time')
   const eventSite=q.replace(/(现[在今]?|由|后来?|目前|又)?(收藏|保管|现藏|入藏|存放|藏在).*/,'').replace(/哪[个一]?(年代|时期|朝代|年份|世纪|时间)/g,'')
   if(where&&/哪里|哪儿|在哪|哪座|哪个|哪[挖出发]|何地|何处|什么地方|地址|地点|位置/.test(eventSite)||/出土地|发现地|哪座墓/.test(q))want('place')
   if(!asks.length)want('excavate')
  }
  if(/入藏|进馆|被收藏|收藏时间|征集|什么时候收藏|何时收藏/.test(q)&&time)want('storage')
  else if(/馆址|博物馆.*(在哪|地址|怎么走)|地址|怎么去/.test(q)&&!event)want('address')
  else if(/馆藏|收藏|现藏|哪个馆|哪家馆|哪个博物馆|哪家博物馆|哪座博物馆|在哪个博物院|谁收藏|哪里可以看|在哪能看|藏于|哪个博物院|保管|存放|藏在|在哪里能看|现在哪|现在在哪|现存于/.test(q)&&!/(原藏|原来)/.test(q))want('museum')
  const unspecifiedDate=/^(那|那么|你是|你在|你|它是|这件文物是|是)?(啥时候|什么时候|何时|哪一年|哪年|年代|时间|哪个年代|什么年代|哪朝|年代是|哪一年的)(的|呢|啊|呀|吗)*$/.test(q)
  if(/年代和|年代与|年代、|和年代|年代呢|属于什么年代|哪个年代|什么年代|朝代|什么时期|哪个时期|哪朝|什么朝|属于哪一朝|什么时代|哪个时代|制作时间|制作年代|哪一朝|年代是什么|哪一代|哪一时期/.test(q)&&(!event||/属于|制作|制造|又是|文物年代|哪个朝代的/.test(q))||!archaeology&&!asks.length&&(unspecifiedDate||time&&/制作|铸造|造的|造出|做的|做出|生产|诞生|烧制|制成|创作|历史|文物|属于|生活/.test(q)||/哪代|多大了|诞生于|几世纪|多少年历史|几岁|多大岁数|多老|距今|有多少年|多大年纪|年龄|多少岁/.test(q)))want('era')
  if(/^(你|您|这件文物|它)?(从)?(来自哪里|哪里来的|从哪来|来自哪儿|在哪儿?|在哪里|来自哪|是哪里人|哪里|哪儿)(呢|啊|的)?$/.test(q)&&!archaeology){
   chat.topic='place'
   if(fact.place)return result(fact.place+fact.museum)
   return result(fact.museum+missing('place'))
  }
  if(/哪里制作|在哪里制|哪儿制造|哪儿制作|哪里做的|哪里制成|哪造的|哪里造的|制作地|产地|哪生产|哪里生产|哪里制造|烧造地/.test(q))want('origin')
  if(/谁.{0,10}(制作|造|做|画|绘|写|设计|创作|铸|刻)|作者|制作者|工匠是谁|谁做|谁制/.test(q))want('maker')
  if(/主人|谁用过|属于谁|谁使用|谁的东西|是谁的$/.test(q))want('owner')
  if(/等级|几级|定级|珍贵吗|什么级|一级|二级|三级|级别/.test(q))want('grade')
  if(/荣誉|镇馆|镇院|国宝|称号/.test(q))want('honor')
  if(/照片|图片|图源|摄影|拍摄|版权/.test(q)&&!/(图案|颜色)/.test(q))want('photo')
  if(/材质|材料|(?<!为)什么做|什么制成|什么制的|什么造的|什么铸|什么烧|原料|质地|什么金属|青铜做|是铜|是陶|是玉|用什么做|用什么制/.test(q))want('material')
  const measures=[['重量',/重量|多重|重多少|多少斤|几斤|多少克|公斤|几克|千克/],['高度',/多高|高度|通高|高多少/],['长度',/多长|长度|长多少/],['宽度',/多宽|宽度|宽多少/],['厚度',/多厚|厚度|厚多少/],['口径',/口径/],['底径',/底径|足径/],['腹径',/腹径/],['直径',/直径/]]
  for(let [k,re] of measures.filter(([,re])=>re.test(q)).sort((a,b)=>q.search(a[1])-q.search(b[1])))want(k)
  if(/尺寸|大小|多大|几厘米|多少厘米/.test(q)&&!asks.some(k=>k in sizes||k==='era')&&!/价值|影响|意义|作用|面积|年纪|年龄|岁数|重要|多大程度|多大了/.test(q))want('size')
  if(/铭文|刻.*字|写.*什么|题字|题记|款识|上面有字/.test(q))want('inscription')
  if(/用途|用来|干嘛|有何用|有什么用|有什么实际用|用做什么|干什么|做什么用|用处|功能|怎么用|作用|干啥|用来干|做什么的|有用吗|有啥用|有什么功能|用在哪|派什么用|用来做什么/.test(q))want('use')
  if(/历史价值|文化价值|价值|历史意义|为什么.{0,7}(重要|珍贵|出名|有名)|重要性|有何意义|有什么意义|为什么值得|说明了|反映/.test(q))want('value')
  if(/象征|寓意|代表什么|含义/.test(q))want('meaning')
  if(/什么颜色|什么色|颜色|色彩/.test(q))want('color')
  if(/工艺|怎么做|怎样做|怎么制|如何制|怎么造|如何做|如何造|怎样制|怎么铸|怎么烧|制作方法|手法|技术|制作过程/.test(q)&&!asks.includes('maker'))want('craft')
  if(/图案|样子|纹饰|纹样|形状|造型|长相|长什么|外观|特点|长得|样貌|什么样|画的什么|画了什么|有什么特色/.test(q)&&!asks.some(k=>['meaning','craft','color','material','inscription'].includes(k)))want('design')
  if(/类别|类型|哪一类|哪类|什么类/.test(q))want('category')
  if(/谁.{0,6}(起|取|命).{0,3}名|名字是谁/.test(q))return result('现有档案没有记载是谁给我取的名字。')
  if(/为什么叫|为何叫|得名|名字的由来|名称由来|名字由来/.test(q))want('naming')
  else if(!asks.length&&/叫什么|你是谁$|你是什[么麽]$|^(你|它)?的?名字(是什么)?$|你是啥$|自我介绍|介绍一下你|介绍下你|介绍自己|^介绍$|说说你$|讲讲你$|什么文物$/.test(q))want('name')
  if(!asks.length&&/哪一年|什么时候|何时/.test(q)&&/修复|破损|丢失|归还/.test(q))return result('现有档案没有明确记载这件事发生的时间。')
  if(!asks.length&&/编号|来源|依据|出处|参考文献|原文|资料/.test(q))want('source')
  if(!asks.length&&/^(为什么|为什么呢|怎么知道的|为什么这么说)$/.test(q))return respond('你想问哪一点的原因？可以把具体的说法写出来。',chat.lastSource||link)
  const exact=special.find(x=>x[2]===q+'？')
  const specific=exact||special.find(([re])=>re.test(q.replaceAll(title,'')))
  if(specific&&(exact||id==='B0046'&&specific===special[1]&&time||(!asks.length||asks.length===1&&['inscription','use','design','craft','value','meaning','material','naming'].includes(asks[0])))&&!/多少(钱|厘米)|几米|几岁|多高|长多少/.test(q)){
   chat.topic=asks[0]||'special'
   return result(specific[1])
  }
  if(!asks.length)return respond('这件文物的资料里没有找到能直接回答这一问的内容。可以换个说法，或选下方的问题。','')
  if(asks.includes('excavate')&&asks.length>1)asks.splice(asks.indexOf('excavate'),1)
  chat.topic=asks.at(-1)
  const answers=asks.map(k=>{
   if(k==='discoverer'&&id==='B0005')return special[0][1]
   if(k==='excavate'&&/怎么|如何|经过/.test(q)&&archeo.discoverer)return [fact.time,fact.place,archeo.discoverer].join('')
   if(k==='excavate')return [fact.time,fact.place].filter(Boolean).join('')||missing(k)
   if(k==='era'&&/年龄|岁|距今|多老|多大了|多少年/.test(q)){
    const found=story.match(/距今[约近有达零〇一二三四五六七八九十百千万两多余\d—至]+年/)
    return found?'资料记载，'+found[0]+'。':fact.era+'没有足够信息确定具体年数。'
   }
   if(k==='color')return first(/呈.{0,6}色|釉色|底色|通体.{0,5}色/)||missing(k)
   if(k in sizes)return dims[k]?dims[k]+'。':missing(k)
   if(k==='size'&&fact.size)return clean(fact.size)+'。'
   if(k==='grade'&&/为什么|凭什么|如何评|标准/.test(q))return fact.grade+'档案没有列出具体评定理由。'
   if(k==='honor'&&/国宝/.test(q)&&!/国宝/.test(c.荣誉称号||'')&&!/国宝/.test(story))return '档案没有明确标注为国宝。'
   if(k==='honor'&&/镇馆|镇院/.test(q)&&!/镇馆|镇院/.test(c.荣誉称号||''))return '档案没有明确标注为镇馆之宝。'
   if(k==='material'&&id==='B0131')return special[0][1]
   if(k==='use'&&id==='B0167')return special[2][1]
   if(k==='inscription'&&id==='B0167')return special[0][1]
   return fact[k]||missing(k)
  })
  return result([...new Set(answers)].join('\n'),asks.length===1&&asks[0]==='grade'?gradeLink:asks[0]==='photo'?p?.来源||'':link)
 }
 return {reply,storyLength:sentences.length,suggest:[...new Set(suggest)],intro:openings[id]||(title.length>18?'我的年代是'+era+'，现由'+museum+'收藏。':archive)+'你想先了解哪一方面？'}
}
root.relicReplies=build
})(globalThis)
