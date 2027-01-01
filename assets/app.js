

async function boot(){
 const files=['counts','museums','geo','river','register']
 if(location.protocol==='file:'){
  await new Promise((ok,err)=>{let s=document.createElement('script');s.src='data/local.js';s.onload=ok;s.onerror=()=>err(Error('请先运行启动.bat'));document.head.append(s)})
  return window.OFFLINE
 }
 return Object.fromEntries(await Promise.all(files.map(async k=>{let r=await fetch('data/'+k+'.json',{cache:'no-store'});if(!r.ok)throw Error(k+'.json 加载失败');return [k,await r.json()]})))
}
boot().then(DB=>{
'use strict'
// 精选资料仅在用户进入对话时加载。
const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
const PROVINCES = ['青海', '四川', '甘肃', '宁夏', '内蒙古', '陕西', '山西', '河南', '山东'];
const PROV_FULL = {
  '青海': '青海省', '四川': '四川省', '甘肃': '甘肃省', '宁夏': '宁夏回族自治区',
  '内蒙古': '内蒙古自治区', '陕西': '陕西省', '山西': '山西省', '河南': '河南省', '山东': '山东省'
};
const LEVELS = ['一级', '二级', '三级', '未定级'];
const GRADES = ['一级文物', '二级文物', '三级文物'];
const GRADE_SHORT = { '一级文物': '一级', '二级文物': '二级', '三级文物': '三级' };
const GRADE_COLORS = { '一级文物': '#7fb9ff', '二级文物': '#6fd9c0', '三级文物': '#ffcb7a' };
const GRADE_CLASS = { '一级文物': 'st-g1', '二级文物': 'st-g2', '三级文物': 'st-g3' };
const STATUS_CLASS = { '已核实': 'st-ok', '待核实': 'st-pending', '未查到': 'st-missing', '近似值': 'st-approx' };
const SECTION_NAMES = { home: '首页', map: '总览地图', atlas: '文化版图', timeline: '文化脉络', book: '时空穿越', museum: '单馆详情', about: '数据来源' };
function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function fmt(n) {
  if (n === null || n === undefined || n === '') return '';
  const v = Number(n);
  return Number.isNaN(v) ? String(n) : v.toLocaleString('zh-CN');
}
function isNum(v) { return v !== null && v !== undefined && v !== '' && !Number.isNaN(Number(v)); }
function pct(v, total) { return isNum(v)&&total > 0 ? (v / total * 100).toFixed(1) + '%' : '—'; }
function short(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n) + '…' : s; }
function hostOf(url) { const m = String(url || '').match(/^https?:\/\/([^/]+)/); return m ? m[1] : ''; }
function firstUrl(s) { const m = String(s || '').match(/https?:\/\/[^\s|；;，,）)]+/); return m ? m[0] : ''; }
function normProvince(name) { return String(name || '').replace(/特别行政区|维吾尔自治区|壮族自治区|回族自治区|自治区|省|市/g, ''); }
function stBadge(st) { return `<span class="st ${STATUS_CLASS[st] || 'st-missing'}">${esc(st || '未查到')}</span>`; }
function gradeBadge(g) {
  if (GRADES.includes(g)) return `<span class="st ${GRADE_CLASS[g]}">${esc(g)}</span>`;
  return '<span class="st st-missing">等级未核实</span>';
}
function extLink(url, text) {
  if (!/^https?:\/\//i.test(url||'')) return NA;
  return `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text || '原始出处')}</a>`;
}
function safeId(id) { return String(id).replace(/[^A-Za-z0-9_-]/g, ''); }
const systemMotion=window.matchMedia('(prefers-reduced-motion: reduce)')
const reducedMotion=new EventTarget()
Object.defineProperty(reducedMotion,'matches',{get(){return this.override??systemMotion.matches}})

function chartMotion() {
  return { animation: !reducedMotion.matches, animationDuration: 580, animationDurationUpdate: 330, animationEasing: 'cubicOut' };
}

function renderChips() {
  const pc = $('#province-chips');
  if (pc) {
    pc.innerHTML = ['全部'].concat(PROVINCES.filter(p=>!state.segment||partOf(p)===state.segment)).map((p) => {
      const val = p === '全部' ? '' : p;
      return `<button type="button" class="chip${state.province === val ? ' active' : ''}" data-kind="province" data-value="${esc(val)}">${esc(p)}</button>`;
    }).join('');
    $$('.chip', pc).forEach((b) => { b.onclick = () => { drill({province:b.dataset.value},'map',{mapSel:'',mid:''}); }; });
  }
  const lc = $('#level-chips');
  if (lc) {
    lc.innerHTML = ['全部'].concat(LEVELS).map((p) => {
      const val = p === '全部' ? '' : p;
      return `<button type="button" class="chip${state.level === val ? ' active' : ''}" data-kind="level" data-value="${esc(val)}">${esc(p)}</button>`;
    }).join('');
    $$('.chip', lc).forEach((b) => { b.onclick = () => { drill({level:b.dataset.value},'map',{mapSel:'',mid:''}); }; });
  }
}

function filteredMuseums() {
  return DATA.museums.filter((m) => (!state.segment||m.河段===state.segment)&&(!state.province || m['省区'] === state.province) && (!state.level || m['馆级'] === state.level));
}

function startLights(home) {
  const c = $('#fireflies');
  if (!c) return;
  const ctx = c.getContext('2d');
  if (!ctx) return;
  const motes = Array.from({ length: 80 }, () => ({ x: Math.random(), y: Math.random(), z: .18 + Math.random() ** 3 * .82, phase: Math.random() * 6.28 }));
  let width, height, frame, last = 0;
  function size() {
    const dpr = Math.min(1.6, window.devicePixelRatio || 1);
    width = home.clientWidth; height = home.clientHeight;
    c.width = width * dpr; c.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function paint(time) {
    frame = requestAnimationFrame(paint);
    if (time - last < 40) return;
    last = time;
    const t = time / 1000;
    ctx.clearRect(0, 0, width, height);
    for (const p of motes) {
      const u = (p.x + t * .009 * p.z) % 1, v = 1 - ((p.y + t * .026 * p.z) % 1);
      const x = u * width + Math.sin(1.1 * t + p.phase) * p.z * 8;
      const y = height * v, r = .45 + p.z * 1.55;
      ctx.fillStyle = 'rgba(190,222,255,' + p.z * (.5 + .43 * Math.sin(t * 1.5 + p.phase)) * Math.sin(v * Math.PI) + ')';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  function update() {
    cancelAnimationFrame(frame);
    c.hidden = reducedMotion.matches || document.hidden || !home.classList.contains('active') || document.body.classList.contains('overlay-open');
    if (!c.hidden) { size(); frame = requestAnimationFrame(paint); }
  }
  reducedMotion.addEventListener('change', update);
  document.addEventListener('visibilitychange', update);
  new MutationObserver(update).observe(home, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('overlaychange',update)
  new ResizeObserver(() => { if (!c.hidden) size(); }).observe(home);
  update();
}

/* 原创五声音阶短句，仅在访客主动打开后播放 */
function bindMusic() {
  const btn = $('#sound');
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) { btn.hidden = true; return; }
  let ctx, output, timer, index = 0;
  const notes = [0, 7, 14, 12, 9, 7, null, 2, 4, 9, 14, 16, 14, 9, 7, null, -5, 2, 7, 9, 12, 7, 4, null, 2, 7, 9, 4, 2, 0, null, null];
  function play() {
    const t = ctx.currentTime, key = notes[index % notes.length];
    if (key !== null) {
      const f = 196 * 2 ** (key / 12);
      [[1, .12, 3.4], [2.002, .037, 2], [3, .019, 1.2], [4.02, .008, .6]].forEach(([n, peak, len]) => {
        const osc = ctx.createOscillator(), g = ctx.createGain();
        osc.frequency.value = f * n;
        g.gain.setValueAtTime(.0001, t);
        g.gain.exponentialRampToValueAtTime(peak, t + .045);
        g.gain.exponentialRampToValueAtTime(.0001, t + len);
        osc.connect(g).connect(output); osc.start(t); osc.stop(t + len + .05);
      });
    }
    timer = setTimeout(play, [1270, 620, 890, 1670, 840, 1360, 730, 900][index++ % 8]);
  }
  btn.onclick = async () => {
    const on = btn.getAttribute('aria-pressed') !== 'true';
    if (on) {
      ctx = ctx || new Audio(); await ctx.resume();
      output = ctx.createGain(); output.gain.value = .53; output.connect(ctx.destination); play();
    } else {
      clearTimeout(timer);
      const old = output;
      old.gain.setTargetAtTime(0, ctx.currentTime, .055);
      setTimeout(() => old.disconnect(), 450);
    }
    btn.setAttribute('aria-pressed', String(on));
    btn.title = on ? '关闭背景音乐' : '开启背景音乐';
  };
}

/* ================= 总览地图 ================= */
let mapChart = null;
let mapReady = false;
let riverFlowEnabled = true;

function renderMap() {

  const list = filteredMuseums();
  $('#filter-count').innerHTML = `<strong>${list.length}</strong> 家馆`;
  renderMuseumList(list);

  if (!mapReady) initMap();
  else updateMapOption(list);
}
function renderMuseumList(list) {
  const el = $('#museum-list');
  const indices = new Map(list.filter(located).map((m,i)=>[m[M],i]));
  if (!list.length) { el.innerHTML = '<p class="empty">该筛选条件下没有博物馆，请更换省区或馆级。</p>'; return; }
  el.innerHTML = list.map((m) => `
    <button type="button" class="museum-item${state.mapSel === m['博物馆唯一编号'] ? ' active' : ''}" data-mid="${esc(m['博物馆唯一编号'])}">
      <span class="mi-name">${esc(m['博物馆名称'])}</span>
      <span class="mi-meta">${esc(m['省区'])} · ${esc(m['馆级'])}</span>
      <span class="mi-addr">${esc(m['馆址']||NA)}</span>
      <span class="mi-badges">${museumBadges(m)}</span>
    </button>`).join('');
  $$('.museum-item', el).forEach((button, dataIndex) => {
    button.onclick = () => selectMapMuseum(button.dataset.mid);
    function hl(type) {
      if (!mapReady || state.space==='shade' || !indices.has(button.dataset.mid)) return;
      const pointIndex=state.space==='bubble'?bubbleIndices.get(button.dataset.mid):indices.get(button.dataset.mid)
      if(pointIndex!=null)mapChart.dispatchAction({type,seriesId:'museum-points',dataIndex:pointIndex})
    }
    button.addEventListener('pointerenter', () => hl('highlight'));
    button.addEventListener('pointerleave', () => hl('downplay'));
    button.addEventListener('focus', () => hl('highlight'));
    button.addEventListener('blur', () => hl('downplay'));
  });
}

let yellowRiverCoordinates = DB.river.coordinates, bubbleIndices=new Map();
const RIVER_FALLBACK = [[96.0, 35.1], [99.6, 33.8], [102.1, 34.0], [103.8, 36.06], [105.2, 37.5], [106.8, 39.7], [110.8, 40.4], [110.5, 36.1], [110.2, 34.6], [113.6, 34.9], [115.9, 36.4], [118.5, 37.8], [119.0, 37.8]];

function showMapFallback(msg) {
  const f = $('#map-fallback');
  if (!f) return;
  f.classList.remove('hidden');
  f.textContent = msg;
  $('#map').style.display = 'none';
}

function initMap() {
  if (mapChart) return;
  const mapEl = $('#map');
  if (!window.echarts) { showMapFallback('图表组件加载失败，请从馆名列表查看博物馆。'); return; }
  try {
    const geo = DB.geo;
    if (!geo || !PROVINCES.every((p) => geo.features.some((f) => f.properties.name === PROV_FULL[p]))) throw new Error('省界底图不完整');
    if (DB.river.coordinates && DB.river.coordinates.length > 1) yellowRiverCoordinates = DB.river.coordinates;
    echarts.registerMap('china-hc', geo);
    mapChart = echarts.init(mapEl);
    let roamFrame
    mapChart.on('georoam',()=>{
      if(roamFrame)return
      roamFrame=requestAnimationFrame(()=>{
        roamFrame=0
        if(state.section!=='map')return
        const geo=mapChart.getModel().getComponent('geo')
        state.mapZoom=geo.get('zoom')
        state.mapCenter=geo.get('center')?.join(',')||''
        writeHash()
        shiftBubbles()
      })
    })
    mapReady = true;
    mapChart.on('mouseover', { seriesId: 'museum-points' }, (p) => {
      const el = $(`#museum-list .museum-item[data-mid="${CSS.escape(p.data.mid)}"]`);
      if (el) el.classList.add('map-point-hover');
    });
    mapChart.on('mouseout', { seriesId: 'museum-points' }, () => { $$('.map-point-hover').forEach((row) => row.classList.remove('map-point-hover')); });
    mapChart.on('click', (p) => {
      if (p.seriesId === 'museum-points') { selectMapMuseum(p.data.mid); return; }
      if (p.componentType !== 'geo' && p.seriesId !== 'river-labels') return;
      const province = normProvince(p.name || '');
      if (PROVINCES.includes(province)) {
        visit('atlas',2,{focus:province,level:state.level});


      }
    });
    const observer = new ResizeObserver(() => {
      if (state.section !== 'map' || !mapEl.clientWidth || !mapEl.clientHeight) return;
      const size = mapEl.clientWidth + 'x' + mapEl.clientHeight;
      if (mapEl.dataset.viewport !== size) updateMapOption(filteredMuseums());
    });
    observer.observe(mapEl);
    $('#map-zoom').hidden = false;
    updateMapOption(filteredMuseums());
    syncRiverFlow();
  } catch (e) {
    showMapFallback('未能载入省界底图，请从馆名列表查看博物馆档案。');
  }
}

function zoomOverview(direction) {
  if (!mapReady) return;
  if (direction === 'reset') { state.mapZoom=state.mapCenter='';writeHash();updateMapOption(filteredMuseums()); return; }
  mapChart.dispatchAction({ type: 'geoRoam', componentType: 'geo', geoIndex: 0, zoom: direction === 'in' ? 1.22 : 1 / 1.22, originX: mapChart.getWidth() / 2, originY: mapChart.getHeight() / 2 });
}

function syncRiverFlow() {
  const control = $('#river-flow');
  if (!control) return;
  control.hidden = !mapReady || reducedMotion.matches || state.section !== 'map';
  control.setAttribute('aria-pressed', String(riverFlowEnabled));
  if(!mapReady||!mapChart)return
  const flowing=riverFlowEnabled&&state.section==='map'&&!reducedMotion.matches
  const flow=mapChart.getModel().getSeries().find(s=>s.id==='river-flow')
  if(flow && flow.get('effect.show')!==flowing)mapChart.setOption({series:[{id:'river-flow',effect:{show:flowing}}]})
  const signal=mapChart.getModel().getSeries().find(s=>s.id==='signal')
  if((state.section!=='map'||reducedMotion.matches)&&signal?.getData().count())mapChart.setOption({series:[{id:'signal',data:[]}]})
}

function updateMapOption(list) {
  if (!mapChart || !mapReady || state.section !== 'map') return;
  const el = $('#map');
  const w = el.clientWidth, h = el.clientHeight;
  if (!w || !h) return;
  el.dataset.viewport = w + 'x' + h;
  if(mapChart.getWidth()!==w||mapChart.getHeight()!==h)mapChart.resize();
  const compact = w < 620;
  const focus = state.province;
  const points = list.filter(located).map((m) => ({
    name: m['博物馆名称'], value: [Number(m['经度']), Number(m['纬度'])], mid: m['博物馆唯一编号'],
    level:m.馆级,addr:m.馆址
  }));
  const labels = { 青海: [95.8, 36.4], 四川: [102.8, 28.9], 甘肃: [99.9, 38.85], 宁夏: [105.45, 37.12], 内蒙古: [111, 42.45], 陕西: [108.7, 35.15], 山西: [112.25, 36.95], 河南: [113.6, 33.25], 山东: [119.2, 36.55] };
  const regions = PROVINCES.map((p) => ({
    name: PROV_FULL[p],
    itemStyle: p === focus ? { areaColor: 'rgba(47,128,167,.70)', borderColor: '#c3f3ff', borderWidth: 1.6 } : { areaColor: focus || (state.segment && partOf(p)!==state.segment) ? 'rgba(23,50,95,.43)' : 'rgba(35,83,134,.64)', borderColor: '#8ebfe1', borderWidth: 1 },
    emphasis: { itemStyle: { areaColor: p === focus ? '#3b819d' : '#315f95',borderWidth:1.5,borderColor:'#fbd69c' } }
  }));
  const {agg,bubbles}=mapScale(list,regions,points);
  bubbleIndices=new Map(bubbles.map((pt,i)=>[pt.mid,i]))
  const pool = focus ? DATA.museums.filter((m) => m['省区'] === focus && located(m)) : state.segment?PROVINCES.filter(p=>partOf(p)===state.segment).map(p=>({经度:labels[p][0],纬度:labels[p][1]})):[];
  const xs = pool.map((m) => +m['经度']), ys = pool.map((m) => +m['纬度']);
  const midOf = (a) => (Math.min(...a) + Math.max(...a)) / 2;
  const span = (a) => Math.max(...a) - Math.min(...a);
  const center = focus && !pool.length ? labels[focus] : pool.length ? [midOf(xs), midOf(ys)] : [107.2, 36];
  const fitW = pool.length ? Math.max(span(xs) * 1.55, 6) : focus ? 10 : 30.5;
  const fitH = pool.length ? Math.max(span(ys) * 1.65, 4.5) : focus ? 8 : 17.7;
  const px = Math.min(w / fitW, h / (fitH * 1.25));
  const dx = w / (2 * px), dy = h / (2.5 * px);
  const viewBox = [[center[0] - dx, center[1] + dy], [center[0] + dx, center[1] - dy]];
  const riverLine = (id, width, color, z, style = {}) => ({
    type: 'lines', id, polyline: true, coordinateSystem: 'geo', silent: true,
    data: [{ coords: yellowRiverCoordinates }], z,
    lineStyle: { color, width, opacity: 1, cap: 'round', join: 'round', ...style }
  });
  const ink = '#071633';
  const baseSize = focus ? 12 : compact ? 6.5 : 9;
  mapChart.setOption({
    ...chartMotion(), backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item', confine: true, hideDelay: 65,
      backgroundColor: 'rgba(5,20,42,.96)', borderColor: '#719dbf',padding:[11,16],borderRadius:9,transitionDuration:.12,
      textStyle: { color: '#e3edff', fontSize: 13, lineHeight: 21 },
      extraCssText: 'max-width:250px;white-space:normal;box-shadow:0 8px 32px #030b1d66;',
      formatter: (p) => {
        if (p.seriesId === 'museum-points') {
          if(state.space==='bubble'){
            const m=byMid.get(p.data.mid);return '<b>'+esc(m[N])+'</b><br>'+[m.省区,m.河段,m.馆级+'馆'].join(' · ')+'<br>'+[T,...GRADES].map(g=>g+'　'+num(money(m,g),' 件（套）')).join('<br>')
          }
          return '<b>' + esc(p.data.name) + '</b> · ' + esc(p.data.level || '—') +
            '<br/><span style="color:#bdd1ed">' + esc(p.data.addr || '') + '</span><br/><span style="color:#9fc6ff">点击查看单馆档案</span>';
        }
        const pv = normProvince(p.name || '');
        if(state.space==='shade'){
          const x=agg.find(a=>a.p===pv)
          return x?pv+' · 平台入选 '+x.size+' 家<br>'+ranges[state.shade]+' '+(x.lost?'资料不全，未设色':x.size?num(x.v,unit(state.shade)):'暂无数据')+'<br>有效 '+x.n+' 家 · 缺失 '+x.lost+' 家<br>'+list.filter(m=>m.省区===pv).map(m=>esc(m[N])+'　'+num(money(m),'件（套）')).join('<br>'):''
        }
        return PROVINCES.includes(pv) ? esc(pv) + ' · 当前筛选 '+list.filter(m=>m.省区===pv).length+' 家馆<br><span style="color:#f6d18e">点击查看省内排名 →</span>' : '';
      }
    },
    geo: {
      map: 'china-hc', tooltip:{show:true}, roam: true, zoom: Number(state.mapZoom)||1, center:state.mapCenter?state.mapCenter.split(',').map(Number):null, scaleLimit: { min: .65, max: 15 },
      left: 0, right: 0, top: 0, bottom: 0, boundingCoords: viewBox, regions,
      itemStyle: { areaColor: 'rgba(15,32,62,.18)', borderColor: '#455e88', borderWidth: .6 },
      emphasis: { itemStyle: { areaColor: 'rgba(36,72,125,.2)' }, label: { show: false } },
      selectedMode: false, label: { show: false }
    },
    series: [
      riverLine('river-outline', compact ? 4 : 6, '#439be4', 2, { opacity: .85, shadowBlur: 12, shadowColor: '#6ad4ff' }),
      riverLine('river', compact ? 2 : 3.5, '#c9e8ff', 3),
      riverLine('river-light', compact ? .7 : 1.2, '#f7fcff', 4),
      { ...riverLine('river-flow', 0, 'transparent', 5), animation: false, zlevel: 1, effect: { show: riverFlowEnabled && !reducedMotion.matches, color: '#ffffff', symbol: 'circle', symbolSize: 8, trailLength: .34, period: 5.6, loop: true } },
      {id:'signal',type:'effectScatter',silent:true,coordinateSystem:'geo',zlevel:1,z:5,symbolSize:baseSize+3,
       data:state.space||reducedMotion.matches?[]:points.filter(pt=>state.mapSel?pt.mid===state.mapSel:!reason(data(pt.mid))),
       itemStyle:{color:'#f6c477'},rippleEffect:{period:3.7,scale:2.6,number:1,brushType:'stroke'}},
      {
        id: 'museum-points', name: '博物馆', type: 'scatter', coordinateSystem: 'geo',
        data:state.space==='shade'?[]:state.space==='bubble'?bubbles:points.map((pt) => pt.mid === state.mapSel ? { ...pt, symbolSize: baseSize + 4, itemStyle: { color: '#fff3d6', borderColor: '#ffb84c', borderWidth: 2.4, shadowBlur: 14, shadowColor: '#ffb85c' } } : pt),
        animationDuration:450,animationDelay:i=>i*6,animationEasing:'cubicOut',symbolSize: baseSize, zlevel: 2, z: 6,
        itemStyle: { opacity: 1, color: '#ffd083', borderColor: '#1b223e', borderWidth: 1.6, shadowBlur: 6, shadowColor: '#ffbe5cbf' },
        emphasis: { scale: 1.65, itemStyle: { color: '#ffb84c', borderColor: '#fff6df', borderWidth: 2, shadowBlur: 14, shadowColor: '#ffa844' } }
      },
      {
        id: 'river-labels', type: 'scatter', coordinateSystem: 'geo', symbolSize: 1,
        itemStyle: { opacity: 1, color: 'transparent' }, z: 7, zlevel: 2,
        label: { show: true, position: 'inside', color: '#eff7ff', formatter: '{b}', fontSize: compact ? 12 : w < 850 ? 14 : 16, fontFamily: 'STSong, SimSun, serif', fontWeight: 600, textBorderColor: ink, textBorderWidth: 3 },
        emphasis: { label: { color: '#c5e9ff' } },
        data: PROVINCES.filter((p) => !focus || p === focus).map((p) => ({ name: p, value: labels[p] }))
      }
    ]
  }, true);
  shiftBubbles();
}
function tools(){
  const header = $('.topbar'), menu = $('#hamburger');
  function toggleMenu(open) { header.classList.toggle('open', open); menu.setAttribute('aria-expanded', String(open)); }
  menu.onclick = () => toggleMenu(!header.classList.contains('open'));
  document.addEventListener('click', (e) => { if (!menu.contains(e.target)) toggleMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { toggleMenu(false); return; }
    if (e.target.closest('dialog,input,select,textarea') || document.querySelector('dialog[open]')) return;
    if (e.key === '/' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); $('#find').click(); }


  });
  const full = $('#full');
  if (!document.fullscreenEnabled) full.hidden = true;
  full.onclick = async () => {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); }
    catch (err) { full.hidden = true; }
  };
  document.addEventListener('fullscreenchange', () => {
    full.title = document.fullscreenElement ? '退出全屏' : '进入全屏';
    full.setAttribute('aria-pressed', String(!!document.fullscreenElement));
  });
  const home=$('#view-home');
  startLights(home);
  bindMusic();
  bindSearch();
  $('#map-zoom').addEventListener('click', (e) => {
    const b = e.target.closest('[data-map-zoom]');
    if (b) zoomOverview(b.dataset.mapZoom);
  });
  $('#river-flow').onclick = () => {
    riverFlowEnabled = !riverFlowEnabled;
    syncRiverFlow();
  };
}

const M='博物馆唯一编号',B='藏品唯一编号',N='博物馆名称',K='规范藏品名',C='类别(平台统一)',G='珍贵等级',NA='—',T='珍贵文物总数'
const DATA=DB,mapOf=(xs,k)=>{let a=new Map;for(let x of xs){if(!/^[\w-]+$/.test(x[k]||'')||a.has(x[k]))throw Error('缺少或重复编号 '+x[k]);a.set(x[k],x)}return a}
const byMid=mapOf(DB.museums,M),byCid=new Map(),pics=new Map()

const measures=[...GRADES,T]
const snapshot=x=>String(x.统计年份??'未注明')
const filings=new Map
for(const x of DB.counts){
 let a=filings.get(x[M])||[]
 if(a.some(y=>snapshot(x)===snapshot(y)))throw Error('同馆同年请先复核并保留一条主记录 '+x[M])
 a.push(x)
 a.sort((p,q)=>(q.统计年份||0)-(p.统计年份||0)||String(q.查阅日期||'').localeCompare(String(p.查阅日期||'')))
 filings.set(x[M],a)
}
function verified(x,g){
 const k=g===T?T:g+'数量'
 return Number.isSafeInteger(x[k])&&x[k]>=0?x[k]:null
}
const latest=new Map()
for(const [id,rows] of filings){
 const selected={}
 for(const g of measures)selected[g]=rows.find(r=>verified(r,g)!==null)||rows[0]
 latest.set(id,{...rows[0],selected})
}
const data=id=>latest.get(id)||{}
const record=(x,g)=>x.selected?.[g]||x
function value(x,g){
 let r=record(x,g),v=r[g===T?T:g+'数量']
 if(g===T&&/总数按已查到的等级填/.test(r.清洗说明||''))return null
 if((g===T||g===GRADES[2])&&/三级原文.*近万件/.test(r.清洗说明||''))return null
 if(g===GRADES[0]&&/累计展出/.test(r['口径说明(原文)']||'')&&/总数按已查到/.test(r.清洗说明||''))return null
 if(['待核实','未核实','近似值'].includes(r[g===T?'总数状态':g+'数量状态']))return null
 return verified(r,g)
}
const part=(x,g)=>value(x,g)===null?'暂无数据':fmt(value(x,g))+' 件（套）'
const origins=x=>[...new Set(measures.filter(g=>value(x,g)!==null).map(g=>record(x,g)))]
function provenance(x){
 return x.来源链接?`<p class="annual">2024 年 · ${extLink(x.来源链接,'查看该馆年报 ↗')}</p>`:`<p class="annual">${esc(x.备注||'当前范围暂无年报数据')}</p>`
}
function valid(c){return GRADES.includes(c[G])&&c.是否参与分级统计==='是'}
const located=m=>Number.isFinite(m.经度)&&Number.isFinite(m.纬度)&&m.坐标使用!=='隔离旧点位'
function reason(x){return GRADES.every(g=>value(x,g)!==null)&&value(x,T)>0&&GRADES.reduce((n,g)=>n+value(x,g),0)===value(x,T)?'':GRADES.some(g=>value(x,g)==null)?'分级数量不完整，不计算比例。':!value(x,T)?'年报列为 0，无法计算等级占比。':'分级合计与总数不符，不计算比例。'}
function photo(c){
 let p=pics.get(c[B])
 return p?.路径&&/^photos\/[\w\u4e00-\u9fff.-]+$/.test(p.路径)?`<img loading="lazy" src="${esc(p.路径)}" alt="${esc(c[K])}">`:`<div class="noimg"><b>${p?'图源可查':'暂无配图'}</b></div>`
}
document.addEventListener('error',e=>{if(e.target.matches?.('.art img,.portrait img,.chatTile img'))e.target.outerHTML='<div class="noimg"><b>图片暂不可用</b></div>'},true)
// 对话档案独立于统计名录。
const dialogues=new Map()
function talk(cid){
 const c=byCid.get(cid)
 if(!c)return
 const d=$('#talk'),p=pics.get(cid),m=byMid.get(c[M]),verified=valid(c),title=c[K]||NA,story=c.故事||''
 let chat=dialogues.get(cid)
 if(!chat){
  chat={messages:[],seen:new Set(),last:'',index:0};dialogues.set(cid,chat)
 }
 const peers=samples(c[M]).filter(y=>y[B]!==cid).sort((a,b)=>Number(pics.has(b[B]))-Number(pics.has(a[B]))).map(y=>y[B])
 const guide=window.relicReplies(c,m,p,peers,chat)
 const pieceLink=c.来源链接||c.故事来源
 function reply(q){
  const mentioned=[...byCid.values()].filter(x=>x[K]?.length>=3&&q.includes(x[K])&&!title.includes(x[K]))
  if(mentioned.length){
   const longest=Math.max(...mentioned.map(x=>x[K].length))
   const matches=mentioned.filter(x=>x[K].length===longest)
   return [`你现在和“${title}”对话。要问“${matches[0][K]}”的资料，可以点下面的名字切换。`,'',matches.slice(0,4).map(x=>x[B])]
  }
  return guide.reply(q)
 }
 const back=d.querySelector('.upper-dialog-exit')
 d.dataset.cid=cid
 d.innerHTML=`<header><h2><img src="assets/emblem.svg" alt="">与文物对话</h2><div class="chat-tools"><button class="switchChat" data-switch="all">换件文物</button><button type="button" class="erase">清空对话</button><button class="end" aria-label="关闭对话">×</button></div></header>
 <div class="conversation">
 <aside class="portrait"><div class="artWindow">${p?.路径?`<button class="enlarge" aria-label="放大馆藏图">${photo(c)}<span>⤢</span></button>`:photo(c)}</div>
 <div class="caption-info"><div class="idLine">精藏　/　${esc(cid)}<span>${esc(verified?c[G]:'未核定')}</span></div><h2 id="talk-title">${esc(title)}</h2><p>${esc(c.馆方标注的年代||c.统一年代分组)}　·　${esc(c[C])}</p>
 <button class="quiet" data-museum="${c[M]}">${esc(name(c[M]))} ↗</button>
 <div class="references">${pieceLink?extLink(pieceLink,c.资料口径==='名录档案'?'查看备案名录 ↗':'文物资料 ↗'):''} ${verified&&c.文物等级证明链接!==pieceLink&&c.文物等级证明链接?extLink(c.文物等级证明链接,'定级依据 ↗'):''}</div>
 ${c.名录定位?`<small>${esc(c.名录定位)}</small>`:''}
 ${p?`<small>${extLink(p.来源,p.路径?'图源 · '+(p.署名||'原页'):'到来源页看图 ↗')} · 授权${esc(p.授权||'待核实')}</small>${p.图注?`<small>${esc(p.图注)}</small>`:''}`:'<small>图片待补</small>'}</div></aside>
 <div class="answers"><div class="chatmode"><i></i>档案问答 <small>${c.资料口径==='名录档案'?'备案名录 · 仅回答已登记信息':'依据本件文物的收录资料'}</small></div>
 <div class="log" aria-label="对话记录" role="log" aria-live="polite"></div>
 <div class="xpLinks">${story?'<button data-story>讲讲故事</button>':''}<button data-switch="same">同馆藏品</button><button data-switch="age">同代同类</button><button data-switch="type">全流域同类</button></div>
 <div class="prompts" aria-label="推荐问题"></div>
 <form class="composer"><input maxlength="200" autocomplete="off" placeholder="问问我，关于这件文物的事…" aria-label="输入问题"><button type="submit">发送 ↑</button></form></div></div>`
 if(back&&$('#upper-world').open)$('.chat-tools',d).prepend(back)
 const log=$('.log',d),input=$('.composer input',d),suggest=$('.prompts',d)
 function bubble(msg){
  let row=document.createElement('div')
  row.className=msg.user?'mine':'theirs'
  let buttons=(msg.more||[]).map(id=>`<button class="badge" data-peer="${id}">${esc(byCid.get(id)[K])} ↗</button>`).join('')
  row.innerHTML=`${msg.user?'':`<small>${esc(title)}</small>`}<div>${esc(msg.text)}${buttons?'<br>'+buttons:''}${hostOf(msg.url)?`<a href="${esc(msg.url)}" target="_blank" rel="noopener">查看依据 ↗</a>`:''}</div>`
  log.append(row);log.scrollTop=log.scrollHeight
 }
 function add(text,user=false,url='',more=[]){const msg={text,user,url,more};chat.messages.push(msg);bubble(msg)}
 function prompts(){
  const fresh=chat.messages.length===1
  $('.answers',d).classList.toggle('fresh',fresh)
  const more=chat.topic==='story'&&chat.index<guide.storyLength
  const narrator=$('[data-story]',d)
  if(narrator){narrator.textContent=more?'接着讲讲':'讲讲故事';narrator.onclick=()=>ask(more?'接着讲讲':'讲讲你的故事')}
  const a=guide.suggest.filter(q=>q!==chat.last&&q!=='讲讲你的故事')
  const start=(chat.batch||0)%a.length
  suggest.innerHTML=(fresh?'<span>从这里开始</span>':'')+a.concat(a).slice(start,start+Math.min(3,a.length)).map(q=>`<button>${esc(q)}</button>`).join('')+(a.length>3?`<button class="reroll" data-next="${(start+3)%a.length}">换一组 ↻</button>`:'')
  suggest.scrollLeft=0
 }
 function start(){
  log.replaceChildren()
  if(!chat.messages.length)add(guide.intro)
  else chat.messages.forEach(bubble)
  prompts();log.scrollTop=chat.messages.length>1?log.scrollHeight:0
 }
 let timer
 function ask(q){
  q=q.trim();if(!q||timer)return
  input.value='';chat.last=q;chat.batch=0;add(q,true);prompts()
  const wait=document.createElement('div');wait.className='typing';wait.innerHTML='<i></i><i></i><i></i>';log.append(wait);log.scrollTop=log.scrollHeight
  $('.composer button',d).disabled=true
  timer=setTimeout(()=>{
   timer=null;wait.remove()
   const [answer,url,more]=reply(q)
   add(answer,false,url,more);prompts();$('.composer button',d).disabled=false
  },reducedMotion.matches?5:420)
 }
 $('.composer',d).onsubmit=e=>{e.preventDefault();ask(input.value);input.focus()}
 suggest.onclick=e=>{if(e.target.dataset.next!==undefined){chat.batch=Number(e.target.dataset.next);prompts()}else if(e.target.matches('button'))ask(e.target.textContent)}
 log.onclick=e=>{let id=e.target.dataset.peer;if(id&&!timer)talk(id)}
 $('.end',d).onclick=()=>d.close()
 $('.erase',d).onclick=()=>{if(!timer){chat.messages=[];chat.batch=0;chat.topic='';chat.lastSource='';chat.index=0;chat.last='';chat.seen.clear();input.value='';start()}}
 d.onclose=()=>{clearTimeout(timer);if(timer&&chat.messages.at(-1)?.user)chat.messages.pop();timer=null}
 if(p?.路径)$('.enlarge',d).onclick=()=>{let canvas=$('#full-photo');canvas.innerHTML=photo(c)+'<button aria-label="收起图片">×</button>';canvas.onclick=()=>canvas.close();canvas.showModal()}
 d.dataset.pending=verified?'no':'yes';if(!d.open)d.showModal()
 start();d.scrollTop=0
 if(innerWidth>700)input.focus({preventScroll:true})
}
function riverSky(){
 const canvas=document.createElement('canvas')
 canvas.className='night-sky';canvas.setAttribute('aria-hidden','true')
 document.body.prepend(canvas)
 const ctx=canvas.getContext('2d')
 let W,H,ratio,px=.6,py=.4,u=.6,v=.4,raf=0,prev=0
 const rand=()=>Math.random()
 const stars=Array.from({length:120},()=>[rand(),rand(),rand(),rand()*6])
 const btn=$('#motion')
 function resize(){
  W=innerWidth;H=innerHeight;ratio=Math.min(devicePixelRatio,1.5)
  canvas.width=W*ratio;canvas.height=H*ratio;ctx.setTransform(ratio,0,0,ratio,0,0)
 }
 const centerY=new Float64Array(111),spread=new Float64Array(111)
 function draw(ts){
  if(document.hidden||document.body.classList.contains('overlay-open'))return
  if(!reducedMotion.matches)raf=requestAnimationFrame(draw)
  if(ts-prev<28&&ts>0)return
  prev=ts
  const t=ts*.001,cover=state.section==='home',mobile=W<740,book=state.section==='book'
  px+=(u-px)*.05;py+=(v-py)*.05
  ctx.clearRect(0,0,W,H)
  ctx.globalCompositeOperation='lighter'
  for(const [x,y,k,p]of stars){
   let sx=x*W+(px-.5)*k*24,sy=((y-t*.004*k+10000)%1)*H
   let a=(.46+.32*Math.cos(t*1.9+p))*k
   ctx.fillStyle=book?`rgba(255,215,138,${a})`:`rgba(161,207,255,${a})`
   ctx.beginPath();ctx.arc(sx,sy,.35+k*.8,0,Math.PI*2);ctx.fill()
   if(k>.95){ctx.fillRect(sx-3,sy-.4,6,.8);ctx.fillRect(sx-.4,sy-3,.8,6)}
  }
  const offset=cover?0:Math.min(270,scrollY)
  const base=cover?H*.82:(mobile?113:140)-offset
  const center=cover?.69:.63
  if(book)return
  if(base>-90){
   const grad=ctx.createLinearGradient(0,0,W,0)
   grad.addColorStop(0,'#195bff00');grad.addColorStop(cover?.22:.27,'#2c6bce16')
   grad.addColorStop(.48,'#258dfba8');grad.addColorStop(.64,'#7dddfa');grad.addColorStop(.74,'#ffd789')
   grad.addColorStop(.97,'#2f7cde35');grad.addColorStop(1,'#417bff05')
   const point=(f,j)=>{
    const w=f*9.4-t*.35,a=Math.sin(w),b=Math.cos(f*19+t*.47),bend=(f-center)*14
    const motion=(py-.5)*Math.exp(-((f-px)**2)*55)
    return base+(cover?H*.037:mobile?15:25)*(a+.5*b+.7*motion)+j*(Math.sin(bend+t*.22)+Math.cos(f*9-1.8-t*.56))*(cover?12:19)+Math.sin(f*28+t*.55+j*3)*4
   }
   ctx.lineWidth=.78;ctx.strokeStyle=grad
   const strands=mobile?13:26
   // 每条光带共享同一条中心线和偏移量。
   for(let i=0;i<=110;i++){
    centerY[i]=point(i/110,0)
    spread[i]=point(i/110,1)-centerY[i]
   }
   for(let j=0;j<strands;j++){
    ctx.beginPath()
    for(let i=0;i<=110;i++)ctx.lineTo(W*i/110,centerY[i]+spread[i]*(j/strands*2-1))
    ctx.globalAlpha=(j%7===0?.62:.25)*(cover?.72:1);ctx.stroke()
   }
   ctx.globalAlpha=1
   for(let n=0;n<48;n++){
    const f=(t*(.044+.007*(n%5))+n*.618)%1
    const a=Math.sin(Math.PI*f)
    if(f<.22)continue
    ctx.fillStyle=`rgba(255,222,148,${a*a*.78})`
    ctx.beginPath();ctx.arc(W*f,point(f,(n%9)/4-1),n%7?1:1.9,0,6.29);ctx.fill()
   }
  }
  if(cover){
   const cx=W*(mobile?.58:.76)+(px-.5)*10,cy=H*(mobile?.33:.47)+(py-.5)*14
   let r=Math.min(W*.34,H*.5)
   ctx.save();ctx.translate(cx,cy);ctx.rotate(-.48)
   for(let i=0;i<3;i++){
    let rx=r*(.96+i*.086),ry=r*(.4+i*.065)
    let k=t*(.35-i*.045)+2.09*i
    ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,k-.92,k)
    ctx.strokeStyle=i===2?'#ffcf8373':'#92e1ff7a';ctx.lineWidth=.85;ctx.stroke()
    let x=rx*Math.cos(k),y=ry*Math.sin(k)
    let g=ctx.createRadialGradient(x,y,0,x,y,14)
    g.addColorStop(0,'#fff9d8');g.addColorStop(.15,'#ffdc8d');g.addColorStop(1,'#ffe89b00')
    ctx.fillStyle=g;ctx.fillRect(x-14,y-14,28,28)
   }
   ctx.restore()
  }
 }
 function reset(){
  cancelAnimationFrame(raf);document.body.classList.toggle('calm',reducedMotion.matches)
  btn.setAttribute('aria-pressed',String(!reducedMotion.matches))
  btn.title=btn.ariaLabel=reducedMotion.matches?'开启动效':'暂停动效'
  if(raf)ctx.clearRect(0,0,W,H)
  if(!reducedMotion.matches)draw(0)
 }
 btn.onclick=()=>{reducedMotion.override=!reducedMotion.matches;reset();reducedMotion.dispatchEvent(new Event('change'));syncRiverFlow();if(state.section==='map')updateMapOption(filteredMuseums());for(const node of $$('.pan>div'))echarts.getInstanceByDom(node)?.setOption({animation:!reducedMotion.matches})}
 addEventListener('pointermove',e=>{
  u=e.clientX/W;v=e.clientY/H
  if(reducedMotion.matches)return
  let art=e.target.closest('.art,.enlarge')
  if(art){
    const box=art.getBoundingClientRect()
    art.style.setProperty('--x',((e.clientX-box.left)/box.width-.5)*10+'deg')
    art.style.setProperty('--y',((e.clientY-box.top)/box.height-.5)*-9+'deg')
  }
 },{passive:true})
 systemMotion.addEventListener('change',()=>{reset();reducedMotion.dispatchEvent(new Event('change'));syncRiverFlow()});addEventListener('resize',()=>{resize();reset()})
 document.addEventListener('visibilitychange',reset)
 document.addEventListener('overlaychange',reset)
 resize();reset()
}
const money=(m,g=T)=>value(data(m[M]),g)

const num=(n,u='')=>n==null?'暂无数据':fmt(Math.round(n*100)/100)+u
const ranges={sum:'珍贵文物总数',avg:'馆均珍贵文物数量',median:'珍贵文物中位数',one:'一级文物数量',two:'二级文物数量',three:'三级文物数量',muse:'入选博物馆数量',sample:'收录藏品条数',group:'分级并列',stack:'分级堆叠',ratio:'等级结构占比'}
const unit=k=>({muse:'家',sample:'条',ratio:'%'})[k]||'件（套）'
const splitMetric=k=>['group','stack','ratio'].includes(k)
function aggregate(ms,k){
 const ok=ms.filter(m=>!reason(data(m[M]))), totals=ok.reduce((s,m)=>s+money(m),0)
 const grades=GRADES.map(g=>ok.length?ok.reduce((s,m)=>s+money(m,g),0):null)
 const g=({one:GRADES[0],two:GRADES[1],three:GRADES[2]})[k]||T
 const vals=ms.map(m=>money(m,g)).filter(Number.isFinite).sort((a,b)=>a-b)
 let n=vals.length,t=vals.reduce((a,b)=>a+b,0),v=n?t:null
 if(k==='avg'&&n)v=t/n
 if(k==='median'&&n)v=(vals[Math.floor((n-1)/2)]+vals[Math.floor(n/2)])/2

 if(splitMetric(k)){n=ok.length;v=n?(k==='ratio'?100*grades[0]/totals:totals):null}
 return {v,n,lost:ms.length-n,grades,totals,size:ms.length}
}
function mapScale(list,regions,points){
 let mode=state.space,k=state.shade
 const agg=PROVINCES.map(p=>({p,...aggregate(list.filter(x=>x.省区===p),k)}))
 const values=agg.filter(x=>x.size&&x.n===x.size).map(x=>x.v),hi=Math.max(0,...values),lo=values.length?Math.min(...values):0
 if(mode==='shade')regions.forEach((r,i)=>{
 const x=agg[i],t=hi===lo?1:(x.v-lo)/(hi-lo)
 r.itemStyle.areaColor=!x.n||x.lost?'#485669':echarts.color.lerp(t,['#1d3e69','#29638a','#289486','#86c4a6','#ffd591'])
 })
 const top=Math.max(1,...list.map(m=>money(m)??0))
 const bubbles=points.map(pt=>{
 let v=money(byMid.get(pt.mid))
 return {...pt,v,symbol:v==null?'diamond':v===0?'emptyCircle':'circle',symbolSize:v>0?54*Math.sqrt(v/top):9,itemStyle:{color:v==null?'#b8c7de':pt.mid===state.mapSel?'#fff4d9':'#ffc673',opacity:.74,borderWidth:1,borderColor:'#ffe8b6'}}
 }).sort((a,b)=>b.symbolSize-a.symbolSize)
 const key=$('.map-key');oldLegend ||= key.innerHTML
 key.innerHTML=mode==='shade'?`${num(lo)} <i class="uRamp"></i> ${num(hi,unit(k))} · 灰色为资料不全或未选入`:mode==='bubble'?`● 面积 ∝ 珍贵文物数　○ 0　◆ 暂无数据`:oldLegend
 $('.map-note').textContent=mode==='bubble'?'相邻气泡错位避让，细线指向馆址。点击查看馆档。':mode==='shade'?'仅统计平台入选馆 · 悬停看有效馆数，点省区查看馆际排名':'点选标记查看博物馆。'
 return {agg,bubbles}
}
let shiftFrame
function shiftBubbles(){
 cancelAnimationFrame(shiftFrame)
 if(state.space!=='bubble'||state.section!=='map')return
 shiftFrame=requestAnimationFrame(()=>{
 if(state.space!=='bubble'||state.section!=='map')return
 let o=mapChart.getOption().series.find(x=>x.id==='museum-points'),used=[],leaders=[]
 if(!o)return
 let moved=o.data.map(p=>{
 const origin=mapChart.convertToPixel({geoIndex:0},p.value),r=Math.max(5,p.symbolSize/2)
 let x,y
 for(let i=0;i<700;i++){
 let a=i*2.4;x=origin[0]+Math.sqrt(i)*4*Math.cos(a);y=origin[1]+Math.sqrt(i)*4*Math.sin(a)
 if(!used.some(q=>Math.hypot(x-q.x,y-q.y)<q.r+r+3))break
 }
 used.push({x,y,r})
 if(Math.hypot(x-origin[0],y-origin[1])>2)leaders.push({coords:[p.value,mapChart.convertFromPixel({geoIndex:0},[x,y])]})
 return {...p,symbolOffset:[x-origin[0],y-origin[1]]}
 })
 mapChart.setOption({series:[{id:'museum-points',data:moved},{id:'leaders',type:'lines',coordinateSystem:'geo',silent:true,zlevel:2,z:4,lineStyle:{color:'#ffe4ad',opacity:.64},data:leaders}]})
 })
}


// 统一名录索引。保留每条的原文、来源和登记单位。
const museums=DB.museums,parts=['上游','中游','下游'],partOf=p=>museums.find(m=>m.省区===p)?.河段||''
const name=id=>byMid.get(id)?.[N]||NA, tag=v=>`<span class="badge">${esc(v)}</span>`,samples=id=>[...byCid.values()].filter(c=>c[M]===id)
const museumBadges=m=>tag('珍贵文物 '+num(money(m),' 件（套）'))
const distinct=a=>[...new Set(a.filter(Boolean))],sum=a=>a.reduce((x,y)=>x+y,0)
const eras='史前 新石器时代 青铜时代 夏 商 周 春秋 战国 秦 汉 三国 晋 南北朝 隋 唐 五代 辽 宋 西夏 金 元 明 清 近现代 跨期 其他 待核'.split(' ')
function normalizeEra(v){
 const s=(v||'').split(/[（(]/)[0].trim()
 if(/^(商周|秦汉|春秋战国|魏晋|东晋十六国)$/.test(s))return '跨期'
 if(/^(旧石器时代|新近纪|新生代)$/.test(s))return '史前'
 if(/^(春秋|战国)时代$/.test(s))return s.slice(0,2)
 if(/^(西周|东周)$/.test(s))return '周'
 if(/^(东汉|西汉)$/.test(s))return '汉'
 if(/^三国/.test(s))return '三国'
 if(/^(东晋|西晋|十六国|东晋十六国成汉)$/.test(s))return '晋'
 if(/^(南朝|北朝|北魏|北齐|东魏|西魏|北周)/.test(s))return '南北朝'
 if(/^五代/.test(s))return '五代'
 if(/^(北宋|南宋)$/.test(s))return '宋'
 if(/^(民国|中华|公元20)/.test(s))return '近现代'
 return eras.includes(s)?s:'待核'
}
const records=[]
for(const m of museums)for(const r of DB.register[m[M]]||[]){
 if(r[9])continue
 records.push({i:records.length,title:r[0],cat:r[1]||'未标类别',era:normalizeEra(r[2]),raw:r[2],pos:r[3],org:r[4],url:r[5],original:r[6],source:r[7],grade:r[8],mid:m[M],segment:m.河段,province:m.省区,level:m.馆级})
}
const filed=records.filter(r=>r.source==='省级备案名录'&&r.grade===GRADES[0])
const axes={segment:'河段',province:'省区',level:'馆级',mid:'博物馆',grade:'文物等级',era:'年代',cat:'类别'}
const dims=Object.keys(axes), label=(k,v)=>k==='mid'?name(v):v
const pool=(a,except=[])=>a.filter(r=>dims.every(k=>except.includes(k)||!state[k]||state[k]===r[k]))
const count=(a,k)=>{let o=new Map;for(let r of a)o.set(r[k],(o.get(r[k])||0)+1);return o}
const group=(a,k)=>[...count(a,k)].sort((x,y)=>y[1]-x[1])
const byEra=a=>eras.filter(e=>a.some(r=>r.era===e))
// 页面、分析范围、指标和选中的馆共同组成可分享的链接。
const initial={section:'home',step:'1',segment:'',province:'',level:'',mid:'',grade:'',era:'',cat:'',metric:'sum',stat:'median',axis:'cat',q:'',page:'',space:'',shade:'median',mapZoom:'',mapCenter:'',mapSel:'',left:'',right:'',pair:'',focus:'',filedOnly:'',full:'',scope:''}
let state={...initial},oldLegend='',jobs=[],live=[],actions=[]
const S=()=>state.section,depth=()=>Number(state.step),annual=()=>S()==='atlas'
function remember(){
 const pans=Object.fromEntries($$('.pan>div').map(x=>[x.id,x.parentNode.scrollLeft]))
 history.replaceState({...history.state,y:scrollY,pans},'')
}
function writeHash(){
 const params=new URLSearchParams(Object.entries(state).filter(([k,v])=>v&&v!==initial[k]))
 history.replaceState({...history.state,y:scrollY},'',location.pathname+location.search+'#'+params)
}
function visit(section,step=1,v={},focus=''){
 remember()
 const next={...initial,section,step:String(step),...v}
 const p=new URLSearchParams(Object.entries(next).filter(([k,v])=>v&&v!==initial[k]))
 if(location.hash.slice(1)!==p.toString())history.pushState({y:0,back:true},'','#'+p)
 route(focus)
}
function change(v,focus=''){visit(S(),depth(),{...state,page:'',...v},focus)}
const area=()=>({segment:state.segment,province:state.province,level:state.level})
function museum(mid,grade=''){const m=byMid.get(mid);if(m)visit('museum',1,{mid,grade,province:m.省区,segment:m.河段},grade?'ledger':'')}
function selectMapMuseum(mid){museum(mid)}
function drill(ch){change({...ch,mapCenter:'',mapZoom:''})}
function entry(k){visit(k)}
function route(focus=''){
 let p=new URLSearchParams(location.hash.slice(1))
 state={...initial}
 for(const k of Object.keys(initial))if(p.has(k))state[k]=p.get(k)
 if(!Object.hasOwn(SECTION_NAMES,S()))state.section='home'
 if(!['1','2','3','4'].includes(state.step))state.step='1'
 if(!dims.includes(state.axis))state.axis='cat'
 if(!byMid.has(state.mid))state.mid=''
 if(!LEVELS.includes(state.level))state.level=''
 if(!eras.includes(state.era))state.era=''
 if(!GRADES.includes(state.grade))state.grade=''
 if(state.cat&&!records.some(r=>r.cat===state.cat))state.cat=''
 if(S()==='museum'&&state.mid){let m=byMid.get(state.mid);state.province=m.省区;state.segment=m.河段}
 if(S()==='timeline')state.grade=''
 if(S()==='atlas'&&depth()===2&&['share','stock'].includes(state.metric))state.metric='sum'
 if(!PROVINCES.includes(state.province))state.province=''
 if(!parts.includes(state.segment))state.segment=''
 if(!['median','avg','ratio'].includes(state.stat))state.stat='median'
 if(!['one','two','three','sum','median','ratio','stock','share','stack'].includes(state.metric))state.metric='sum'
 state.shade='median'
 const y=history.state?.y||0
 render()
 const el=typeof focus==='string'&&focus?document.getElementById(focus):null
 if(el)el.scrollIntoView({block:'start'});else {
 scrollTo(0,y)
 for(const node of $$('.pan>div'))node.parentNode.scrollLeft=history.state?.pans?.[node.id]||0
 }
 if(S()==='timeline'&&depth()===3&&state.cat&&$('#fig15'))$('#fig15').parentNode.scrollLeft=0
}
history.scrollRestoration='manual'
window.addEventListener('pagehide',remember)
window.addEventListener('hashchange',()=>route())
function action(fn){return actions.push(fn)-1}
const button=(t,f,on=false)=>`<button class="op ${on?'on':''}" data-op="${action(f)}">${esc(t)}</button>`
function select(t,entries,v,fn){return `<label class="field">${t}<select data-select="${action(fn)}">${entries.map(z=>{let [k,n]=Array.isArray(z)?z:[z,z];return `<option value="${esc(k)}" ${v===k?'selected':''}>${esc(n)}</option>`}).join('')}</select></label>`}
const row=(...a)=>'<div class="flow">'+a.join('')+'</div>'
const opts=ms=>ms.map(m=>[m[M],m[N]])
const note=t=>`<div class="notice">${t}</div>`
const title=(t,s)=>`<div class="lead"><h1>${t}</h1><p>${s}</p></div>`
function downloadCSV(name,rows){
 if(!rows.length)return
 let quote=x=>'"'+String(x??'').replace(/^([=+@-])/,"'$1").replaceAll('"','""')+'"'
 let csv=[Object.keys(rows[0]),...rows.map(x=>Object.values(x))].map(a=>a.map(quote).join(',')).join('\r\n')
 let url=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));save(url,name+'.csv');setTimeout(()=>URL.revokeObjectURL(url),3000)
}
function save(url,n){let a=document.createElement('a');a.href=url;a.download=n;a.click()}
function exportsFor(id,t,rows){
 const csv=()=>downloadCSV(t,rows)
 const png=()=>{
  if(id!==1)$('#fig'+id)?.ensureChart?.()
  const chart=id===1?mapChart:echarts.getInstanceByDom($('#fig'+id))
  if(!chart)return
  const img=new Image()
  img.onload=()=>{
   const canvas=document.createElement('canvas')
   canvas.width=img.width;canvas.height=img.height+150
   const ctx=canvas.getContext('2d')
   ctx.fillStyle='#101e33';ctx.fillRect(0,0,canvas.width,canvas.height)
   ctx.drawImage(img,0,135)
   ctx.fillStyle='#f8e5bb';ctx.font='bold 36px sans-serif'
   ctx.fillText('河出图   /   '+t,38,57,canvas.width-76)
   ctx.font='25px sans-serif';ctx.fillStyle='#b2d6e6'
   const scope=dims.filter(k=>state[k]).map(k=>label(k,state[k]))
   const source=id>=10&&id<=18||id===21?(annual()?'正式名录':'一级备案名录'):id===19?'年报与名录':'2024 年报'
   ctx.fillText([source,...scope,id===5||id===6?metricName[state.metric]:id===2?state.stat==='ratio'?'一级占比':ranges[state.stat]:''].filter(Boolean).join('  ·  '),38,106,canvas.width-76)
   save(canvas.toDataURL(),t+'.png')
  }
  img.src=chart.getDataURL({pixelRatio:2,backgroundColor:'#101e33'})
 }
 return row(button('CSV',csv),button('PNG',png))
}
const palette=['#7ecfc8','#f1c581','#84adf0','#cba7ee','#f28e87','#94c491','#d7a875','#7db7cc','#d894b5','#a6b6c5']
const pct2=x=>x==null?'—':x.toFixed(2)+'%'
const amount=x=>x==null?'—':fmt(x)
const line={lineStyle:{color:'#263e56'}},ax={axisLabel:{color:'#c5d5e6'},axisLine:{lineStyle:{color:'#4d637b'}},axisTick:{show:false},splitLine:{show:false}}
const category=(data,extra={})=>({...ax,type:'category',data,triggerEvent:true,...extra})
const numberAxis=(extra={})=>({...ax,type:'value',splitLine:line,...extra})
const bar=(data,more={})=>({type:'bar',data,barMaxWidth:29,itemStyle:{borderRadius:3},...more})
const grid={left:24,right:42,top:35,bottom:24,containLabel:true}
function fig(i,t,s,opt,click,rows,h=318,min=490,controls=''){
 if(opt)jobs.push(()=>{
  const el=$('#fig'+i),chart=echarts.init(el)
  const option=window.porcelain(i,{grid,...opt},true)
  window.polishChart?.(i,option)
  if([10,12,15,16,17].includes(i)){
   el.classList.add('wideChart')
   el.style.minWidth=Math.max(520,option.xAxis.data.length*(i===15||i===17?39:40)+(i===15?224:115))+'px'
   if(el.clientWidth>el.parentElement.clientWidth+10){
    const msg=document.createElement('small')
    msg.className='scrollHint';msg.textContent='↔  左右滑动可查看全部'
    el.parentElement.before(msg)
   }
   chart.resize()
  }
  const play=()=>{
   chart.clear()
   const moving=!reducedMotion.matches
   chart.setOption({...option,animation:moving,series:option.series.map(s=>({...s,animation:moving}))})
   if(moving&&el.animate&&[10,15,17,18].includes(i))el.animate([{opacity:.15,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:560,easing:'ease-out'})
  }
  let started=false
  function start(){if(!started){started=true;play()}}
  el.ensureChart=start
  const io=new IntersectionObserver(items=>{if(items.some(x=>x.isIntersecting)){start();io.disconnect()}},{rootMargin:'0px 0px 10px 0px'})
  io.observe(el)
  if(reducedMotion.matches)start()
  chart.on('click',click)
  const ro=new ResizeObserver(()=>{if(el.clientWidth&&chart.getWidth()!==el.clientWidth)chart.resize()})
  ro.observe(el)
  const card=$('#card'+i),cap=$('.cap .flow',card)
  window.polishPan?.(card,el,live)
  const zoom=document.createElement('button')
  zoom.type='button';zoom.className='op zoomPlot';zoom.textContent='放大'
  zoom.setAttribute('aria-expanded','false')
  cap.prepend(zoom)
  for(const b of $$('button',cap))if(['CSV','PNG'].includes(b.textContent))b.classList.add('download')
  const originalHeight=el.style.height
  const toggle=()=>{
   const open=card.classList.toggle('zoomed')
   zoom.textContent=open?'收起':'放大'
   zoom.setAttribute('aria-expanded',String(open))
   el.style.height=open?Math.max(parseInt(originalHeight),innerHeight*.64)+'px':originalHeight
   chart.resize()
  }
  zoom.onclick=toggle
  const escape=e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&card.classList.contains('zoomed'))toggle()}
  window.addEventListener('keydown',escape)
  live.push(()=>window.removeEventListener('keydown',escape))
  $('#card'+i+' .replay').onclick=play
  live.push(()=>{ro.disconnect();io.disconnect();chart.dispose()})
 })
 const info=i===19?'2024 年报与备案名录':i===18&&annual()?'正式文物名录':i===21||i>=10&&i<=18?'省级备案 · 一级文物':'博物馆年报 · 2024'
 const measure=({2:state.stat==='ratio'?'一级占比':'件（套）',3:'等级占比',4:'珍贵占比',5:metricName[state.metric],6:metricName[state.metric],7:'对数坐标',8:state.pair==='pct'?'等级占比':'件（套）',9:'件（套）',10:'条数与行内占比',11:'省内占比',12:'条',13:'类 / 20 条',14:'馆内占比',15:'条数与行内占比',16:'条',17:'条',18:'条',19:'家',20:'件（套）',21:'省内占比'})[i]
 return `<article class="sheet" id="card${i}"><div class="cap"><h2><small>${String(i).padStart(2,'0')}</small>${t}</h2>${opt?exportsFor(i,t,rows):''}</div><p class="chartHelp">${s}</p>${controls}${opt?`<div class="pan"><div id="fig${i}" role="img" aria-label="${esc(t)}" style="height:${h}px;min-width:${min}px"></div></div><div class="chartMeta">${info}　·　${measure}<span></span><button class="op replay" type="button">↻ 重播动效</button></div>`:note('此范围暂无可比记录，请调整上方条件。')}</article>`
}
function barRank(i,t,s,a,fn,controls='',percent=false,mark=null){
 let rows=a.map(x=>({对象:x.n,数值:x.v,单位:percent?'%':x.u||'件（套）',有效馆:x.valid||''}))
 const opt=a.length?{grid:{...grid,right:100},xAxis:numberAxis(),yAxis:category(a.map(x=>x.n),{inverse:true,axisLabel:{interval:0,color:'#d8e6f4'}}),series:[bar(a.map(x=>({value:x.v,itemStyle:{color:x.highlight?'#f3c47f':'#72c4c3'}})),{label:{show:true,position:'right',color:'#e5effb',formatter:p=>percent?pct2(p.value):num(p.value)},markLine:mark==null?undefined:{silent:true,symbol:'none',data:[{xAxis:mark}],label:{formatter:'中位数 '+num(mark)}}})]}:null
 return fig(i,t,s,opt,p=>{const x=a.find(x=>x.n===(p.name||p.value));if(x)fn(x)},rows,Math.max(205,36*a.length+65),530,controls)
}
function matrix(i,t,s,X,Y,cells,fn,controls='',pc=true){
 let rows=cells.map(([x,y,v,n])=>({行:Y[y],列:X[x],条数:n,...(pc?{行内占比百分数:v}:{})}))
 let high=Math.max(1,...cells.map(c=>c[2]))
 const opt=cells.length?{grid:{...grid,bottom:66,top:14},tooltip:{confine:true,formatter:p=>{let [x,y,v,n]=p.value;return esc(Y[y]+' · '+X[x])+'<br>'+n+' 条'+(pc?' · '+pct2(v):'')}},xAxis:category(X,{axisLabel:{rotate:38,interval:0,color:'#c9dded'}}),yAxis:category(Y,{inverse:true,axisLabel:{interval:0,color:'#c9dded'}}),visualMap:{min:0,max:high,dimension:2,orient:'horizontal',left:'center',bottom:4,text:[pc?'高占比':'多','0'],textStyle:{color:'#dae8f2'},inRange:{color:['#192f48','#266782','#56b9af','#f4cf87']}},series:[{type:'heatmap',data:cells,itemStyle:{borderWidth:2,borderColor:'#0f1e32'},label:{show:true,formatter:p=>p.value[3]||'',color:'#fff',textBorderWidth:2,textBorderColor:'#16384e'}}]}:null
 return fig(i,t,s,opt,fn,rows,Math.max(248,Y.length*36+172),Math.max(540,180+X.length*52),controls)
}


// 文化版图：年报数量与结构。
const gradeKeys=['one','two','three'],metricName={sum:'珍贵文物总数',one:'一级数量',two:'二级数量',three:'三级数量',ratio:'一级占比',median:'中位数',stock:'全馆藏品',share:'珍贵占比',stack:'等级构成'}
const gradeMetric=()=>GRADES[gradeKeys.indexOf(state.metric)]||''
const ratio=m=>reason(data(m[M]))?null:money(m,GRADES[0])/money(m)*100
const share=m=>m.全馆藏品总量>0&&money(m)!=null?money(m)/m.全馆藏品总量*100:null
const metric=m=>state.metric==='ratio'?ratio(m):state.metric==='share'?share(m):state.metric==='stock'?m.全馆藏品总量:money(m,gradeMetric()||T)
const metricMenu=(keys,i)=>row(...keys.map(k=>button(metricName[k],()=>change({metric:k},'card'+i),state.metric===k)))
function spaceRiver(){
 const groups=parts.map(p=>filteredMuseums().filter(m=>m.河段===p))
 const open=(segment,metric='sum')=>visit('atlas',2,{segment,metric,level:state.level})
 const isRatio=state.stat==='ratio',unitLabel=isRatio?'%':' 件（套）'
 const totalRows=groups.map((g,i)=>{let a=aggregate(g,'sum');return {河段:parts[i],珍贵文物总数:a.v,数量有效馆数:a.n,比例有效馆数:aggregate(g,'ratio').n,入选馆数:g.length}})
 const summary=fig(20,'三段河的珍贵文物总数','2024 年报 · 件（套）。标签为有同期数量的馆数，含明确报零的馆。点条形看省区总量。',{grid:{...grid,right:160},xAxis:numberAxis(),yAxis:category(parts,{inverse:true}),series:[bar(totalRows.map(x=>x.珍贵文物总数),{label:{show:true,position:'right',formatter:p=>num(p.value)+' · '+totalRows[p.dataIndex].数量有效馆数+' 家',color:'#f8db9e'}})]},p=>open(p.name||p.value),totalRows,218,490)
 const fieldValue=m=>isRatio?ratio(m):money(m)
 const points=groups.flatMap((g,i)=>g.filter(m=>fieldValue(m)!=null).map(m=>({name:m[N],value:[fieldValue(m),i],mid:m[M]})))
 const marks=groups.map((g,i)=>[aggregate(g,state.stat).v,i]).filter(x=>x[0]!=null)
 const base={xAxis:numberAxis(),yAxis:category(parts,{inverse:true}),tooltip:{confine:true,formatter:p=>esc(p.data.name||(isRatio?'河段一级占比':ranges[state.stat]))+' · '+num(p.value[0],unitLabel)}}
 let html=summary+fig(2,'三段河的馆藏分布',isRatio?'每点为单馆一级占比，菱形为同批有效馆一级总数 ÷ 珍贵总数。点击菱形看省区占比。':'每点为一馆的珍贵文物数量，金色菱形为组内统计值。点河段名比较省区，点圆查看馆档。',{...base,series:[{type:'scatter',symbolSize:13,data:points},{type:'scatter',data:marks,symbol:'diamond',symbolSize:21,label:{show:true,position:'top',formatter:p=>isRatio?pct2(p.value[0]):num(p.value[0]),color:'#ffdc9c'}}]},p=>p.data?.mid?museum(p.data.mid):open(p.componentType==='yAxis'?p.value:parts[p.value[1]],isRatio&&p.componentType==='series'?'ratio':'sum'),points.map(x=>({河段:parts[x.value[1]],馆名:x.name,单馆数值:x.value[0],单位:unitLabel,统计指标:isRatio?'一级占比':ranges[state.stat],统计值:aggregate(groups[x.value[1]],state.stat).v})),265,480,row(...['median','avg','ratio'].map(k=>button(k==='ratio'?'一级占比':ranges[k],()=>change({stat:k},'card2'),state.stat===k)),...parts.map(p=>button(p,()=>open(p)))))
 const totals=groups.map(g=>aggregate(g,'ratio'))
 html+=fig(3,'珍贵文物等级构成','各级数量合计 ÷ 有效馆珍贵文物总数。点击色块，带入河段与等级。',{grid:{...grid,top:52},legend:{textStyle:{color:'#ccddea'}},xAxis:numberAxis({max:100,axisLabel:{formatter:'{value}%'}}),yAxis:category(parts,{inverse:true}),tooltip:{formatter:p=>p.name+' · '+p.seriesName+' '+pct2(p.value)},series:GRADES.map((g,j)=>bar(totals.map(x=>x.totals?100*x.grades[j]/x.totals:null),{stack:'levels',name:g}))},p=>open(p.name||p.value,p.componentType==='series'?gradeKeys[p.seriesIndex]:'sum'),totals.map((x,i)=>({河段:parts[i],有效馆:x.n,一级:x.grades[0],二级:x.grades[1],三级:x.grades[2],合计:x.totals})),219)
 const vals=groups.map(g=>g.filter(m=>share(m)!=null).sort((a,b)=>share(a)-share(b)))
 const boxes=vals.map(a=>[0,.25,.5,.75,1].map(f=>{let j=(a.length-1)*f;return a.length?share(a[Math.floor(j)])+(share(a[Math.ceil(j)])-share(a[Math.floor(j)]))*(j%1):null}))
 for(const b of boxes){let span=1.5*(b[3]-b[1]),xs=vals[boxes.indexOf(b)].map(share);if(xs.length){b[0]=xs.find(v=>v>=b[1]-span);b[4]=xs.reverse().find(v=>v<=b[3]+span)}}
 const dots=vals.flatMap((a,i)=>a.map(m=>({name:m[N],mid:m[M],value:[i,share(m)]})))
 return html+fig(4,'珍贵文物占全馆藏品的比例','每馆先算珍贵数 ÷ 全馆总量。箱体为中间 50%，须线止于 1.5 倍四分位距内的最远点。点箱体看该段馆际排名。',{xAxis:category(parts.map((p,i)=>p+' · '+vals[i].length+' 馆')),yAxis:numberAxis({axisLabel:{formatter:'{value}%'}}),tooltip:{confine:true,formatter:p=>p.data.mid?p.name+' '+pct2(p.value[1]):p.name+'<br>中位数 '+pct2(boxes[p.dataIndex][2])},series:[{type:'boxplot',data:boxes,itemStyle:{color:'#326880',borderColor:palette[0]}},{type:'scatter',data:dots,symbolSize:9}]},p=>p.data?.mid?museum(p.data.mid):visit('atlas',3,{segment:p.componentType==='xAxis'?p.value.split(' ')[0]:parts[p.dataIndex],metric:'share',level:state.level}),dots.map(d=>({博物馆:d.name,河段:parts[d.value[0]],珍贵占比百分数:d.value[1]})))
}
function provincePage(){
 let ps=PROVINCES.filter(p=>!state.segment||partOf(p)===state.segment),k=state.metric
 const rows=ps.map(n=>{let ms=filteredMuseums().filter(m=>m.省区===n),a=aggregate(ms,k);return {n,v:a.v,valid:a.n+'/'+a.size,highlight:n===state.focus,stats:a,ok:a.n&&ms.every(m=>money(m)!=null)}})
 const go=(x,metric=k)=>visit('atlas',3,{...area(),segment:partOf(x.n),province:x.n,metric,focus:x.n},metric==='ratio'?'card7':'card6')
 const missing=rows.filter(x=>!x.ok),good=rows.filter(x=>x.ok).sort((x,y)=>y.v-x.v)
 const controls=metricMenu(['sum',...gradeKeys,'median','ratio','stack'],5)
 const extra=row(...rows.map(x=>button(x.n+' '+x.valid+' 家'+(x.ok?'':' · 另列'),()=>go(x),x.highlight)))+(missing.length?note('缺项或不适用，未参与排序：'+missing.map(x=>x.n).join('、')):'')
 if(k==='stack')return fig(5,'各省珍贵文物等级构成','每省合计 100%，分母为等级有效馆的珍贵文物总数。点色块看该省各馆对应等级。',good.length?{grid:{...grid,top:45},legend:{textStyle:{color:'#cde1ed'}},xAxis:numberAxis({max:100,axisLabel:{formatter:'{value}%'}}),yAxis:category(good.map(x=>x.n),{inverse:true}),tooltip:{formatter:p=>p.name+' · '+p.seriesName+' '+pct2(p.value)},series:GRADES.map((g,j)=>bar(good.map(x=>100*x.stats.grades[j]/x.stats.totals),{stack:'g',name:g}))}:null,p=>go(good.find(x=>x.n===(p.name||p.value)),gradeKeys[p.seriesIndex]||'stack'),good.map(x=>({省区:x.n,一级:x.stats.grades[0],二级:x.stats.grades[1],三级:x.stats.grades[2],有效馆:x.valid})),Math.max(240,good.length*46+90),500,controls)+extra
 return barRank(5,'省区馆藏比较','仅比较当前范围资料齐全的省区。一级占比按数量汇总后相除，零分母馆不参与。点击省名查看各馆。',good,x=>go(x),controls,k==='ratio')+extra
}
function corr(a){
 if(a.length<3)return '样本不足'
 const mean=k=>sum(a.map(x=>x.value[k]))/a.length,dx=mean(0),dy=mean(1)
 let xx=0,yy=0,xy=0
 for(let {value:[x,y]} of a){x-=dx;y-=dy;xx+=x*x;yy+=y*y;xy+=x*y}
 return xx*yy?(xy/Math.sqrt(xx*yy)).toFixed(2):'—'
}
function spaceMuseums(){
 const ms=filteredMuseums(),good=ms.filter(m=>metric(m)!=null),k=state.metric
 const entries=good.map(m=>({n:m[N],v:metric(m),m,highlight:m[M]===state.left||m[M]===state.right})).sort((a,b)=>b.v-a.v)
 let h=barRank(6,'入选馆排名',`2024 年报 · ${entries.length} / ${ms.length} 家有数据。点馆名打开单馆档案。${k==='median'?'虚线为珍贵文物中位数。':''}`,entries,x=>museum(x.m[M],gradeMetric()),metricMenu(['stock','sum',...gradeKeys,'ratio','share'],6),['ratio','share'].includes(k),k==='median'?aggregate(ms,'median').v:null)
 const lost=ms.filter(m=>!good.includes(m))
 if(lost.length)h+=row('缺项或不适用',...lost.map(m=>button(m[N],()=>museum(m[M]))))
 const a=(state.focus&&k==='ratio'?museums.filter(m=>!state.level||m.馆级===state.level):ms).filter(m=>ratio(m)!=null&&m.全馆藏品总量>0)
 const dots=a.map(m=>({name:m[N],mid:m[M],value:[m.全馆藏品总量,ratio(m)],itemStyle:{color:palette[parts.indexOf(m.河段)],opacity:state.focus&&k==='ratio'&&m.省区!==state.focus ? .17 : .93}}))
 let left=ms.find(m=>m[M]===state.left)||ms[0],right=ms.find(m=>m[M]===state.right&&m!==left)||ms.find(m=>m!==left)
 const choosePair=(key,id)=>change({left:left[M],right:right[M],[key]:id},'card8')
 h+=fig(7,'馆藏规模与一级占比',`横轴为全馆藏品数量（对数），纵轴为一级占珍贵文物比例。${a.length} 家可比。${state.focus&&k==='ratio'?'突出显示'+state.province+'，其余馆作参照。':''}青色上游，金色中游，蓝色下游。`,dots.length?{title:{text:'Pearson r = '+corr(dots)+'  ·  原始规模',right:26,top:0,textStyle:{fontSize:13,color:'#f5cf91'}},xAxis:{...numberAxis(),type:'log'},yAxis:numberAxis({axisLabel:{formatter:'{value}%'}}),tooltip:{confine:true,formatter:p=>{let m=byMid.get(p.data.mid);return m[N]+'<br>全馆 '+fmt(p.value[0])+' 件（套）<br>一级 '+money(m,GRADES[0])+' / '+money(m)+' · '+pct2(p.value[1])}},series:[{type:'scatter',data:dots,symbolSize:15}] }:null,p=>{if(state.pair==='pick'){if(!state.left)change({left:p.data.mid},'card7');else if(state.left!==p.data.mid)change({right:p.data.mid,pair:''},'card8')}else museum(p.data.mid)},dots.map(x=>({馆名:x.name,全馆总量:x.value[0],一级占比百分数:x.value[1]})),330,510,row(button(state.pair==='pick'?'取消点选':'点选两馆对照',()=>change({pair:state.pair==='pick'?'':'pick',left:'',right:'',...(state.focus&&k==='ratio'?{province:'',segment:'',focus:'',level:''}:{})},'card7'),!!state.pair&&state.pair==='pick'),state.pair==='pick'?(state.left?'已选 '+name(state.left)+'，请点另一馆':'请点第一个馆'):'点散点查看馆档'))
 if(!right)return h+note('当前范围不足两馆，放宽筛选后可对照。')
 let pc=state.pair==='pct',gs=pc?GRADES:[T,...GRADES]
 const get=(m,g)=>pc?(ratio(m)==null?null:100*money(m,g)/money(m)):money(m,g)
 return h+fig(8,'两馆对照','同一尺度，左右对开。点击等级条查看正式名录。'+([left,right].some(m=>get(m,gs[0])==null)?' 部分馆缺项或不适用。':''),{grid:{...grid,top:58},legend:{textStyle:{color:'#bfd5e9'}},xAxis:numberAxis({min:r=>-Math.max(1,r.max,-r.min),max:r=>Math.max(1,r.max,-r.min),axisLabel:{formatter:x=>Math.abs(x)+(pc?'%':'')}}),yAxis:category(gs,{inverse:true}),tooltip:{formatter:p=>p.seriesName+' · '+p.name+' '+(pc?pct2(Math.abs(p.value)):num(Math.abs(p.value)))},series:[left,right].map((m,i)=>bar(gs.map(g=>get(m,g)==null?null:get(m,g)*(i?1:-1)),{name:m[N],stack:'pair'}))},p=>{if(p.data!=null)museum([left,right][p.seriesIndex][M],p.name===T?'':p.name)},gs.map(g=>({指标:g,单位:pc?'%':'件（套）',[left[N]]:get(left,g),[right[N]]:get(right,g)})),290,540,row(select('左馆',opts(ms.filter(m=>m!==right)),left[M],v=>choosePair('left',v)),select('右馆',opts(ms.filter(m=>m!==left)),right[M],v=>choosePair('right',v)),button('数量',()=>change({pair:''},'card8'),!pc),button('比例',()=>change({pair:'pct'},'card8'),pc)))
}


const catalog=(v={},target='ledger')=>visit(annual()||S()==='museum'?'atlas':'timeline',4,{...area(),mid:state.mid,era:state.era,cat:state.cat,grade:state.grade,...v},target)
function heat(i,t,s,a,key,ys,fn,pc=true,controls=''){
 let xs=key==='era'?distinct(a.map(r=>r.cat)).sort():byEra(a),cells=[]
 ys.forEach((y,j)=>{let b=a.filter(r=>r[key]===y),map=count(b,key==='era'?'cat':'era')
 if(b.length)xs.forEach((x,k)=>{let n=map.get(x)||0;cells.push([k,j,pc?n*100/b.length:n,n])})})
 return matrix(i,t,s,xs,ys,cells,p=>{if(p.componentType==='yAxis')fn(p.value,'');else if(p.componentType==='series')fn(ys[p.value[1]],xs[p.value[0]])},controls,pc)
}
// 文化脉络：备案名录；各馆类别比较另设最低样本要求。
function timeRiver(){
 const a=pool(filed)
 return heat(10,'河段与年代','颜色为河段内占比，格内为备案条数。点行名比较各省，点格同时选中年代。灰色空行无资料。',a,'segment',parts,(segment,era)=>visit('timeline',2,{segment,era}),true,row(...parts.map(x=>button(x+' · '+a.filter(r=>r.segment===x).length+' 条',()=>visit('timeline',2,{segment:x})))))
}
const eligibleIds=new Set(group(filed.filter(r=>r.cat!=='未标类别'),'mid').filter(x=>x[1]>=20).map(x=>x[0]))
const comparable=filed.filter(r=>eligibleIds.has(r.mid)&&r.cat!=='未标类别')
function categoryProvince(){
 const a=comparable.filter(r=>!state.segment||r.segment===state.segment)
 const ps=PROVINCES.filter(p=>!state.segment||partOf(p)===state.segment)
 const ys=ps.filter(y=>a.some(r=>r.province===y)),xs=group(a,'cat').map(x=>x[0])
 const sets=ys.map(y=>a.filter(r=>r.province===y)),counts=sets.map(b=>count(b,'cat'))
 const enter=(province,cat='')=>visit('timeline',3,{province,segment:partOf(province),cat},'card15')
 const option={grid:{...grid,top:60},legend:{type:'scroll',textStyle:{color:'#cddfee'},pageTextStyle:{color:'#ffd587'},pageIconColor:palette[0]},xAxis:numberAxis({max:100,axisLabel:{formatter:'{value}%'}}),yAxis:category(ys,{inverse:true}),tooltip:{confine:true,formatter:p=>p.name+' · '+p.seriesName+'<br>'+counts[p.dataIndex].get(p.seriesName)+' 条 · '+pct2(p.value)},series:xs.map((k,j)=>bar(ys.map((_,i)=>100*(counts[i].get(k)||0)/sets[i].length),{name:k,stack:'cat',itemStyle:{opacity:!state.cat||k===state.cat?1:.16,color:'hsl('+((j*137+166)%360)+',48%,'+(56+(j%3)*6)+'%)'}}))}
 return fig(21,'各省备案类别构成','全年代 · 各馆至少 20 条有效一级备案记录。全范围 '+eligibleIds.size+' 家、'+fmt(comparable.length)+' 条。反映已收录内容，不代表总体类别结构。点色块查看该类覆盖的馆。'+(state.era?' 切入类别比较后清除年代，返回可恢复。':'')+(ps.length!==ys.length?' 未达门槛：'+ps.filter(y=>!ys.includes(y)).join('、'):''),ys.length?option:null,p=>p.componentType==='series'?enter(p.name,p.seriesName):p.componentType==='yAxis'&&enter(p.value),sets.flatMap((b,i)=>xs.map(k=>({省区:ys[i],类别:k,记录数:counts[i].get(k)||0,有效记录:b.length}))),Math.max(225,ys.length*50+102),565,row(select('突出类别',[['','全部'],...xs],state.cat,cat=>change({cat},'card21')),...ys.map((y,i)=>button(y+' · '+sets[i].length+' 条',()=>enter(y,state.cat)))))
}
function timeProvince(){
 let a=pool(filed,['era']),ys=PROVINCES.filter(p=>!state.segment||partOf(p)===state.segment),xs=byEra(a)
 let sets=ys.map(y=>a.filter(r=>r.province===y)),maps=sets.map(a=>count(a,'era'))
 const enter=(province,era)=>visit('timeline',3,{segment:partOf(province),province,era})
 const options={grid:{...grid,top:65,right:30},legend:{type:'scroll',textStyle:{color:'#bfd8ee'},pageTextStyle:{color:'#ffcf91'},pageIconColor:palette[0]},xAxis:numberAxis({max:100,axisLabel:{formatter:'{value}%'}}),yAxis:category(ys,{inverse:true}),tooltip:{confine:true,formatter:p=>p.name+' · '+p.seriesName+'<br>'+maps[p.dataIndex].get(p.seriesName)+' 条 · '+pct2(p.value)},series:xs.map(e=>bar(maps.map((m,i)=>100*(m.get(e)||0)/sets[i].length),{name:e,stack:'era',itemStyle:{opacity:!state.era||e===state.era?1:.23}}))}
 return fig(11,'各省备案年代构成','每省合计 100%。点色块查看相应馆，点省名沿用当前年代。按钮显示覆盖馆数及条数，空行表示暂无备案记录。',xs.length?options:null,p=>p.componentType==='series'?enter(p.name,p.seriesName):p.componentType==='yAxis'&&enter(p.value,state.era),sets.flatMap((b,i)=>xs.map(e=>({省区:ys[i],年代:e,条数:maps[i].get(e)||0,省内合计:b.length}))),Math.max(205,ys.length*49+110),550,row(select('突出年代',[['','所有年代'],...xs],state.era,era=>change({era})),...ys.map((y,i)=>{let b=sets[i].filter(r=>!state.era||r.era===state.era);return button(y+' '+distinct(b.map(r=>r.mid)).length+' 馆 · '+b.length+' 条',()=>enter(y,state.era))})))
}
function timemuse(){
 const all=pool(filed,['mid','era','cat']), visible=all.filter(r=>(!state.era||r.era===state.era)&&(!state.cat||r.cat===state.cat&&eligibleIds.has(r.mid)))
 const ms=filteredMuseums().filter(m=>visible.some(r=>r.mid===m[M]))
 const mid=ms.find(m=>m[M]===state.mid)?.[M]||ms[0]?.[M]
 const a=all.filter(r=>r.mid===mid),es=byEra(a),map=count(a,'era')
 let out=fig(12,'单馆年代分布',mid?name(mid)+' · '+a.length+' 条。金色标注所选年代。点击柱形查看年代与类别。':'当前范围没有相应备案记录。',a.length?{grid:{...grid,bottom:40},xAxis:category(es,{axisLabel:{interval:0,rotate:34,color:'#cedbea'}}),yAxis:numberAxis(),series:[bar(es.map(x=>({value:map.get(x),itemStyle:{color:state.era===x?palette[1]:palette[0]}})))]}:null,p=>catalog({mid,era:p.name||p.value},'card17'),es.map(x=>({馆名:name(mid),年代:x,条数:map.get(x)})),300,Math.max(530,es.length*49),row(select('博物馆',opts(ms),mid,v=>change({mid:v})),mid?button('单馆档案',()=>museum(mid)):'',mid?button('查看名录',()=>catalog({mid})):'',...ms.map(m=>button(m[N]+' '+visible.filter(r=>r.mid===m[M]).length,()=>change({mid:m[M]}),mid===m[M]))))
 if(state.era)return out+note('图 13–15 使用全年代样本。'+button('清除年代，比较类别',()=>change({era:'',mid},'card13')))
 const ranks=ms.map(m=>{
  let a=all.filter(r=>r.mid===m[M]&&r.cat!=='未标类别'),n=a.length,g=group(a,'cat')
  if(n<20)return null
  const score=sum(g.map(([,k])=>{let miss=1;for(let j=0;j<20;j++)miss*=Math.max(0,n-k-j)/(n-j);return 1-miss}))
  return {m,n:m[N],total:n,g,score,top:g[0][0],share:g[0][1]/n*100,highlight:m[M]===state.mid}
 }).filter(Boolean)
 const rank=(k,u)=>ranks.map(x=>({...x,v:x[k],u})).sort((a,b)=>b.v-a.v)
 const pick=x=>change({mid:x.m[M]},'card15')
 out+=barRank(13,'类别丰富度',`${ranks.length} 家达到 20 条。每馆不放回抽取 20 条，计算预期覆盖类别数。点馆定位下方热力图。`,rank('score','类'),pick)
 out+=barRank(14,'第一大类别集中度','占比越高，名录越集中于单一类别。点击查看该类别的记录。',rank('share','%').map(x=>({...x,n:x.n+' · '+x.top})),x=>catalog({mid:x.m[M],cat:x.top}), '',true)
 const ys=ranks.sort((x,y)=>Number(y.highlight)-Number(x.highlight)),xs=distinct(ys.flatMap(x=>x.g.map(g=>g[0]))).sort((a,b)=>Number(b===state.cat)-Number(a===state.cat)),cells=[]
 ys.forEach((y,i)=>{let m=new Map(y.g);xs.forEach((x,j)=>cells.push([j,i,(m.get(x)||0)*100/y.total,m.get(x)||0]))})
 return out+matrix(15,'各馆一级文物类别','格内为条数，颜色为馆内占比。已选馆排在首行。点格查看该类的年代分布。',xs,ys.map(y=>y.n),cells,p=>{if(p.componentType==='series')catalog({mid:ys[p.value[1]].m[M],cat:xs[p.value[0]]},'card16')},(state.cat?note('仅列收录“'+esc(state.cat)+'”的馆，该类别置于首列。各行仍按本馆全部有效类别计算。'):'')+(state.mid?note('当前馆 · '+esc(name(state.mid))):''))
}
// 正式名录、单件档案与单馆查询。
const featuredRows=window.FEATURED||[]
const featured=new Map(featuredRows.map(([id, , , image='local',batch=0,kind])=>[id,{image,batch:Number(batch),kind}]))
const dialogueBatches=[...new Set([...featured.values()].map(x=>x.batch))].filter(Boolean).sort((a,b)=>b-a)
const newestDialogueBatch=dialogueBatches[0]||0
const chatEra=c=>normalizeEra(c.统一年代分组||c.馆方标注的年代)
const priority=c=>({local:2,link:1,none:0})[featured.get(c[B])?.image]??0
const recordPhotos=new Map(),photoRecords=new Map()
for(const [id,mid,title] of featuredRows){
 const matches=records.filter(r=>r.mid===mid&&r.grade===GRADES[0]&&r.title===title)
 if(matches.length===1){recordPhotos.set(matches[0],id);photoRecords.set(id,matches[0])}
}
const photoFirst=(a,b)=>Number(recordPhotos.has(b))-Number(recordPhotos.has(a))
function fillHighlights(host,keyword,global=false){
 if(!host)return
 loadTalk().then(()=>{
  if(!host.isConnected)return
  const list=[...byCid.values()].filter(c=>{
   const m=byMid.get(c[M]),r=photoRecords.get(c[B])
   if(!global){
    if(state.mid&&state.mid!==c[M]||state.province&&state.province!==m.省区||state.segment&&state.segment!==m.河段||state.level&&state.level!==m.馆级)return false
    if(state.cat&&state.cat!==(r?.cat||c[C])||state.era&&state.era!==(r?.era||normalizeEra(c.馆方标注的年代)))return false
   }
   return [c[B],c[K],c.藏品名称,c.别名,c[G],m[N],m.省区,c[C],c.馆方标注的年代,c.统一年代分组,r?.pos,r?.cat,r?.org,r?.raw].join(' ').toLowerCase().includes(keyword)
  }).sort((a,b)=>priority(b)-priority(a))
  if(!list.length){host.hidden=true;return}
  const limit=global?4:10
  host.innerHTML='<div class="cap"><strong>一级文物对话 · '+list.length+' 件</strong>'+(list.length>limit?'<button class="op" type="button">展开全部</button>':'')+'</div><div class="chatShelf"></div>'
  const grid=$('.chatShelf',host),more=$('button',host)
  function show(all){
   grid.innerHTML=list.slice(0,all?list.length:limit).map(chatTile).join('')
   if(more){more.textContent=all?'收起':'展开全部';more.setAttribute('aria-expanded',String(all));more.onclick=()=>show(!all)}
  }
  show(false)
 }).catch(()=>host.hidden=true)
}
function showRecord(r){
 const d=$('#filecard')
 d.innerHTML=`<div class="cap"><small>正式名录　/　${esc(r.grade)}</small><button class="op" onclick="this.closest('dialog').close()">关闭 ×</button></div><h2>${esc(r.title)}</h2><p>${esc(name(r.mid))}　·　${esc(r.cat)}</p><p>登记年代　${esc(r.raw||'未填')}　 ·　分组　${r.era}</p><p>登记单位　${esc(r.original||name(r.mid))}</p><p>${esc(r.source)}　${esc(r.org)}<br>${esc(r.pos)}</p>${extLink(r.url,'查阅原始出处 ↗')}`
 if(recordPhotos.has(r)){
  const host=document.createElement('div');host.className='chatShelf';d.append(host)
  loadTalk().then(()=>{const c=byCid.get(recordPhotos.get(r));if(c&&host.isConnected)host.innerHTML=chatTile(c)}).catch(()=>{})
 }else if(r.grade===GRADES[0]){
  d.insertAdjacentHTML('beforeend','<p>本件目前提供正式名录查询，图片和单件对话资料待补。</p>')
 }
 d.showModal();return d
}
function ledger(a){
 const q=state.q.trim().toLowerCase(),b=a.filter(r=>!q||[r.title,r.pos,r.org,r.raw,r.cat,name(r.mid),r.grade,recordPhotos.get(r)].join(' ').toLowerCase().includes(q)).sort(photoFirst),pages=Math.ceil(b.length/16),page=Math.max(0,Math.min(pages-1,parseInt(state.page)||0))
 const paging=row(button('上一页',()=>page>0&&change({page:String(page-1)},'ledger')),`${pages?page+1:0} / ${pages}`,button('下一页',()=>page+1<pages&&change({page:String(page+1)},'ledger')),button('导出结果 CSV',()=>downloadCSV('文物名录',b.map(r=>({博物馆:name(r.mid),名称:r.title,等级:r.grade,年代原文:r.raw,分组:r.era,类别:r.cat,出处:r.url,定位:r.pos})))))
 return `<article id="ledger" class="sheet"><div class="cap"><h2>名录明细 · ${fmt(b.length)} 条</h2>${paging}</div><form id="lookup" class="flow"><input name="q" placeholder="名称、馆名、编号或年代" value="${esc(state.q)}"><button class="op">搜索</button>${state.q?button('清空关键词',()=>change({q:''},'ledger')):''}</form>${!page&&(S()!=='museum'||state.grade===GRADES[0]||q)&&(!state.grade||state.grade===GRADES[0])?'<div class="highlights" id="ledgerPhotos"></div>':''}${b.slice(page*16,page*16+16).map(r=>recordBtn(r)).join('')||note('未收录符合条件的记录。名录覆盖有限，不能据此判断馆内无此类文物。')}</article>`
}
const recordBtn=r=>`<button class="entryRow" data-record="${r.i}"><b>${recordPhotos.has(r)?'<i class="photoTag">可对话</i>':''}${esc(r.title)}</b><span>${esc(name(r.mid))}　·　${esc(r.grade)}　·　${esc(r.cat)}　·　${esc(r.raw||'年代待核')}　↗</span></button>`
function refine(k,v){
 let o={[k]:v,focus:''}
 if(k==='segment')Object.assign(o,{province:'',mid:'',left:'',right:'',...(depth()===4?{}:{cat:'',era:''})})
 if(k==='province')Object.assign(o,{segment:v?partOf(v):state.segment,mid:'',left:'',right:''})
 if(k==='level')o.mid=''
 if(k==='mid'&&v)Object.assign(o,{segment:byMid.get(v).河段,province:byMid.get(v).省区})
 change(o,'queries')
}
function filters(base,ks){
 return row(...ks.map(k=>{
 let ignore=[k,...({segment:['province','mid'],province:['mid'],level:['mid']}[k]||[])]
 let opts=distinct([state[k],...pool(base,ignore).map(r=>r[k])])
 if(k==='era')opts=eras.filter(e=>opts.includes(e))
 return select(axes[k],[['','全部'],...opts.map(x=>[x,label(k,x)])],state[k],v=>refine(k,v))
 }),button('清空条件',()=>visit(S(),depth())))
}
function readPage(){
 const file=S()==='timeline',base=file?filed:records,a=pool(base)
 const ks=dims.filter(k=>!file||k!=='grade')
 let out=`<div id="queries" class="sheet">${row(button('一级备案',()=>visit('timeline',4,{...area(),mid:state.mid,cat:state.cat,era:state.era}),file),button('全部正式名录',()=>visit('atlas',4,{...area(),mid:state.mid,cat:state.cat,era:state.era}),!file))}${filters(base,ks)}</div>`
 if(file){
 let b=pool(base,['era']),es=byEra(b),stats=es.map(e=>b.filter(r=>r.era===e))
 out+=fig(16,'备案文物时间轴','按年代分组展示条数，横向距离不表示时长。再次点选同一年代取消限制。',b.length?{xAxis:category(es,{axisLabel:{interval:0,rotate:32,color:'#c5d4e5'}}),yAxis:numberAxis(),tooltip:{formatter:p=>es[p.dataIndex]+' · '+stats[p.dataIndex].length+' 条 · '+distinct(stats[p.dataIndex].map(r=>r.mid)).length+' 馆'},series:[{type:'line',smooth:false,areaStyle:{opacity:.13},symbolSize:13,data:stats.map((v,i)=>({value:v.length,itemStyle:{color:es[i]===state.era?palette[1]:palette[0]}}))}]}:null,p=>change({era:(p.name||p.value)===state.era?'':p.name||p.value},'card17'),stats.map((v,i)=>({年代:es[i],条数:v.length,馆数:distinct(v.map(r=>r.mid)).length})),270,Math.max(460,es.length*54))
 out+=heat(17,'年代与类别','格内为当前范围的备案条数。点击交叉格查看记录。',a,'era',byEra(a),(era,cat)=>change({era,cat},'ledger'),false)
 }
 const axis=ks.includes(state.axis)?state.axis:'cat',groups=group(a,axis)
 out+=fig(18,'多维名录筛选','矩形面积表示记录数。选择分组后点击矩形继续细分。一级备案中仅选河段时，点类别进入省区构成。'+(file?' 一级备案固定等级，切到全部正式名录可选等级。':''),groups.length?{series:[{type:'treemap',roam:false,nodeClick:false,breadcrumb:{show:false},width:'98%',height:'94%',itemStyle:{borderWidth:2,borderColor:'#0d1e33',gapWidth:2},label:{color:'#fff',textBorderWidth:3,textBorderColor:'#25425a',formatter:'{b}\n{c} 条'},data:groups.map(([k,v])=>({name:label(axis,k),key:k,value:v}))}]}:null,p=>{if(!p.data?.key)return;let next={...area(),[axis]:p.data.key};if(file&&axis==='cat'&&!state.mid&&!state.province&&!state.era&&!state.level)return visit('timeline',2,next,'card21');refine(axis,p.data.key)},groups.map(([k,v])=>({[axes[axis]]:label(axis,k),条数:v})),300,360,row(...ks.map(k=>button(axes[k],()=>change({axis:k},'card18'),axis===k))))
 return out+ledger(a)
}


function single(){
 const m=byMid.get(state.mid),selectM=select('查询博物馆',[['','选择一家馆'],...opts(museums)],state.mid,v=>v?museum(v):entry('museum'))
 if(!m)return row(selectM)+PROVINCES.map(p=>`<div class="sheet"><h2>${p}</h2>${row(...museums.filter(m=>m.省区===p).map(m=>button(m[N],()=>museum(m[M]))))}</div>`).join('')
 const mid=m[M],x=data(mid),a=records.filter(r=>r.mid===mid&&(!state.grade||state.grade===r.grade))
 return row(selectM,button('省内比较',()=>visit('atlas',3,area())),button('查看年代',()=>visit('timeline',4,{...area(),mid})),button('与本馆文物对话',()=>dialogue('same',mid)))+
 `<article class="sheet"><h2>${esc(m[N])}</h2><p>${esc(m.馆址)}　${extLink(m.官网,'官网 ↗')}</p><div class="stats">全馆藏品　${num(m.全馆藏品总量)}　　珍贵文物　${num(money(m))}　　一级占比　${pct2(ratio(m))}</div><div class='bigShare'>${pct2(share(m))}<span>珍贵占比　·　${amount(money(m))} ÷ ${amount(m.全馆藏品总量)}</span></div>${provenance(x)}</article><article id="museumChats" class="sheet"><div class="cap"><h2>与本馆文物对话</h2><button class="op" data-switch="all">全部一级精选 →</button></div><p>点击文物图片或名称，听它讲述自己的故事。</p><div class="chatShelf">正在加载本馆文物…</div></article>`+
 fig(9,'珍贵文物等级构成',reason(x)||'2024 年报 · 件（套）。点扇区查看相应等级的正式名录。',reason(x)?null:{title:{text:fmt(money(m)),subtext:'珍贵文物合计',left:'center',top:'41%',textStyle:{color:'#f3d49b'},subtextStyle:{color:'#c6d6e6'}},series:[{type:'pie',radius:['44%','71%'],label:{formatter:'{b}  {d}%',color:'#d9ebff'},data:GRADES.map(g=>({name:g,value:money(m,g)}))}]},p=>change({grade:p.name},'ledger'),GRADES.map(g=>({馆名:m[N],等级:g,数量:money(m,g)})),290,450,row(button('全部名录',()=>change({grade:''},'ledger'),!state.grade),...GRADES.map(g=>button(g+' · '+amount(money(m,g)),()=>change({grade:g},'ledger'),g===state.grade))))+ledger(a)
}
function sources(){
 const a=PROVINCES.map(p=>{let b=museums.filter(m=>m.省区===p);return {省区:p,年报有效:b.filter(m=>money(m)!=null).length,一级备案覆盖:distinct(filed.filter(r=>r.province===p).map(r=>r.mid)).length,入选馆:b.length}})
 return fig(19,'数据覆盖进度','每省入选 5 家。覆盖馆数仅表示有记录的馆数。点条形展开对应年报与名录来源。',{legend:{textStyle:{color:'#cee2f6'}},xAxis:numberAxis({max:5,interval:1}),yAxis:category(PROVINCES,{inverse:true}),series:['年报有效','一级备案覆盖'].map(k=>bar(a.map(x=>x[k]),{name:k,showBackground:true,label:{show:true,position:'right',color:'#d4edff'}}))},p=>change({province:p.name||p.value},'sourceTable'),a,430)+
 `<article class="sheet"><h2>统计口径</h2><p>全国博物馆年度报告信息系统 · 2024 年。45 家入选，42 家有同期数量，41 家可计算一级占比。缺项不补零。珍贵占比为珍贵文物数 ÷ 全馆总量，一级占比为一级数量 ÷ 珍贵文物总数。省区和河段比例先汇总后相除。</p><p>正式名录 ${fmt(records.length)} 条，含 ${fmt(filed.length)} 条省级备案一级文物。二、三级名录主要覆盖青海，名录条数不等于年报件数。类别分析要求每馆至少 20 条有类别的备案记录。各地收录范围不同。</p><p>年代按名录原文分组，西汉与东汉并入汉，南北宋并入宋。跨期、待核另列，原始年代可在单件档案中查看。17 条零散报道已列为补充线索，不计入正式名录。</p><p>对话档案覆盖 39 家馆，共 460 条一级文物档案，全部有站内图片。档案按项目编号计数，部分编号可能对应同件或同组文物。图像包含实物照片、展览合照、图录及拓片。署名、出处及核对说明见各件图注，图片授权尚未核实。正式名录与年报单独统计。</p><p><a href="全配图核对.html" target="_blank" rel="noopener">核对全部配图 ↗</a>　<a href="替换清单.csv" download>下载替换清单 ↓</a></p></article>
 <article class="sheet" id="sourceTable">${row(select('省区',[['','全部'],...PROVINCES],state.province,province=>change({province},'sourceTable')))}${museums.filter(m=>!state.province||m.省区===state.province).map(m=>{let x=data(m[M]);return `<div class="sourceLine"><b>${esc(m[N])}</b><span>${esc(x.备注||'')}　${num(money(m),' 件（套）')}</span>${extLink(x.来源链接,'2024 年报 ↗')||'年报缺项'}${button('名录 '+records.filter(r=>r.mid===m[M]).length+' 条',()=>museum(m[M]))}</div>`}).join('')}</article>`
}
function levels(){
 let time=!annual(),step=depth()
 const link=n=>visit(S(),n,{...(n>=2&&annual()?{metric:state.metric}:{}),...(n>=2?{segment:state.segment}:{}),...(n>=3?{province:state.province,level:state.level}:{}),...(time&&n>=2?{era:state.era}:{}),...(n===4?{mid:state.mid}:{})})
 const names=time?['河段年代','省区构成','馆藏特征','备案文物']:['上中下游','九省区比较','馆际比较','文物名录']
 const tabs=row(...names.map((t,i)=>button('0'+(i+1)+'　'+['流域','省区','博物馆','文物'][i]+' · '+t,()=>link(i+1),step===i+1)))
 const text=time?'省级备案一级文物 · 35 家馆 · '+fmt(filed.length)+' 条。仅反映已收录名录。':step===4?'正式名录 · '+fmt(records.length)+' 条，按等级、类别和年代筛选。':'2024 年报 · 珍贵文物以件（套）计。数量可比 42 家，比例可比 41 家。'
 let filtersBar=step>1&&step<4?row(select('河段',[['','全部'],...parts],state.segment,segment=>change({segment,province:'',mid:'',focus:'',left:'',right:'',cat:'',era:''})),step===3?select('省区',[['','全部'],...PROVINCES.filter(p=>!state.segment||partOf(p)===state.segment)],state.province,province=>change({province,mid:'',focus:'',left:'',right:''})):'',step===3?select('馆级',[['','全部'],...LEVELS],state.level,level=>change({level,mid:'',focus:'',left:'',right:''})):'',button('全部范围',()=>visit(S(),step))):''
 return title(SECTION_NAMES[S()]+'　/　'+names[step-1],text)+tabs+filtersBar+(time?[timeRiver,()=>timeProvince()+categoryProvince(),timemuse,readPage]:[spaceRiver,provincePage,spaceMuseums,readPage])[step-1]()
}
function render(){
 live.forEach(f=>f());live=[];jobs=[];actions=[]
 if(S()!=='map')upperExplore?.leave()
 document.body.dataset.view=S()
 $$('.view').forEach(v=>v.classList.toggle('active',v.id==='view-'+S()))
 $$('#nav button').forEach(b=>{b.classList.toggle('active',b.dataset.section===S());b.setAttribute('aria-current',b.dataset.section===S()?'page':'false')})
 $$('.desk').forEach(x=>{x.innerHTML='';x.classList.add('dual')})
 if(S()==='book'){
   live.push(folio.open(state.page,page=>{state.page=String(page);writeHash()}))
 }else if(S()==='home'){
 $('#pv-total').textContent=9;$('#mus-total').textContent=museums.length;$('#rec-total').textContent=fmt(records.length)
 }else if(S()==='map'){
 const modes=['博物馆分布','珍贵文物规模','省区中位数'],modeKeys=['','bubble','shade']
 $('#mapRoute').innerHTML=row('<h1>总览地图</h1>','<div class="map-modes" role="group" aria-label="地图图层">',...modeKeys.map((k,i)=>button(modes[i],()=>change({space:k}),k===state.space)),'</div>',button('河段汇总 →',()=>visit('atlas',1,{},'card20')),exportsFor(1,modes[modeKeys.indexOf(state.space)]||modes[0],filteredMuseums().map(m=>({省区:m.省区,馆名:m[N],珍贵文物数:money(m),经度:m.经度,纬度:m.纬度}))))
 $('#riverChoice').innerHTML=['',...parts].map(p=>button(p||'全部',()=>change({segment:p,province:'',mapCenter:'',mapZoom:''}),state.segment===p)).join('')
 renderChips();renderMap();$('#upper-entry').hidden=false
 }else{
 const crumbs=row(button('首页',()=>entry('home')),'›',button(SECTION_NAMES[S()],()=>entry(S())),...dims.filter(k=>state[k]).map(k=>button(label(k,state[k])+' ×',()=>refine(k,''))),button('← 返回',()=>history.state?.back?history.back():entry('home')),button('复制链接',async()=>{try{await navigator.clipboard.writeText(location.href)}catch{prompt('复制链接',location.href)}}))
 const el=$('#view-'+S())
 el.innerHTML=`<div class="wrap"><div class="pathway">${crumbs}</div>${S()==='museum'?title('单馆详情','按馆查询年报、等级构成和已收录名录。')+single():S()==='about'?title('数据来源','年报、名录与各馆覆盖范围')+sources():levels()}</div>`
 const cards=$$('.sheet[id]',el).filter(c=>$('h2',c))
 if(cards.length>1){
 const shortcuts=document.createElement('nav')
 shortcuts.className='flow jumpList';shortcuts.setAttribute('aria-label','本页图表')
 shortcuts.innerHTML='<span>本页直达</span>'+cards.map(c=>button($('h2',c).textContent.replace(/^(\d\d)/,'$1 '),()=>c.scrollIntoView({block:'start'}))).join('')
 cards[0].before(shortcuts)
 }
 $$('.cap .op',el).filter(b=>['PNG','CSV'].includes(b.textContent)).forEach(b=>b.classList.add('download'))
 window.polishAnalysis?.({el,state,museums,geo:DB.geo,money,share,ratio,pct2,num,esc,filed,live})
 jobs.forEach(f=>f())
 fillHighlights($('#ledgerPhotos'),state.q.trim().toLowerCase())
 const shelf=$('#museumChats .chatShelf'),mid=state.mid
 if(shelf&&(state.grade||state.q))$('#museumChats').hidden=true
 else if(shelf)loadTalk().then(()=>{shelf.innerHTML=samples(mid).sort((a,b)=>priority(b)-priority(a)).map(chatTile).join('')||'本馆暂未收录可对话的一级文物，仍可查阅下方名录。'}).catch(()=>shelf.textContent='暂时无法加载，请点击上方按钮重试。')
 }
 syncRiverFlow()
}
function bindSearch(){
 const d=$('#finder'),q=$('#keywords')
 function run(){
 const k=q.value.trim().toLowerCase(),ms=museums.filter(m=>m[N].includes(k)),hits=k?records.filter(r=>[r.title,r.cat,r.pos,r.raw,r.grade,recordPhotos.get(r)].join(' ').toLowerCase().includes(k)).sort(photoFirst):[]
 $('.find-status',d).textContent=ms.length+' 家馆 · '+hits.length+' 条名录'+(hits.length>60?'（显示前 60 条）':'')
 $('.results',d).innerHTML=(k?'<div class="highlights"></div>':'')+ms.map(m=>`<button class="entryRow" data-id="${m[M]}">${esc(m[N])}</button>`).join('')+hits.slice(0,60).map(recordBtn).join('')
 if(k)fillHighlights($('.highlights',d),k,true)
 }
 $('#find').onclick=()=>{q.value='';run();d.showModal();q.focus()}
 $('#close-find').onclick=()=>d.close();q.oninput=run
}
let loadingTalk
function loadTalk(){
 if(loadingTalk)return loadingTalk
 loadingTalk=(async()=>{
  if(location.protocol==='file:')await new Promise((ok,no)=>{let s=document.createElement('script');s.src='data/dialogue.js';s.onload=ok;s.onerror=no;document.head.append(s)})
  else window.DIALOGUE=Object.fromEntries(await Promise.all(['collections','photos'].map(async k=>{
   const res=await fetch('data/'+k+'.json?v=photo460-1');if(!res.ok)throw Error(k);return [k,await res.json()]
  })))
  for(const c of DIALOGUE.photos)if(featured.has(c[B]))pics.set(c[B],c)
  for(const c of DIALOGUE.collections)if(featured.has(c[B])&&valid(c)&&c[G]===GRADES[0])byCid.set(c[B],c)
 })().catch(e=>{loadingTalk=null;throw e})
 return loadingTalk
}
function chatTile(c){
 return `<button type="button" class="chatTile" data-chat="${esc(c[B])}">${photo(c)}<b>${esc(c[K])}</b><small>${esc(name(c[M]))}<br>${esc(c.统一年代分组)} · ${esc(c[G]||'未核定')}</small><span>与它对话 ↗</span></button>`
}
async function dialogue(mode='all',mid=''){
 const d=$('#choose'),current=$('#talk').open?byCid.get($('#talk').dataset.cid):null
 d.innerHTML=`<div class="cap"><h2 id="treasuryTitle">一级文物 · 与文物对话</h2><button class="op" data-close-choose>关闭 ×</button></div>
 <div class="flow groups"></div>
 <div class="flow browseFilters"><input type="search" aria-label="查找一级文物" placeholder="文物名称、编号、博物馆或年代">
 <select aria-label="筛选对话档案"><option value="">全部对话档案</option>${dialogueBatches.map(n=>`<option value="batch-${n}">${n===newestDialogueBatch?'本次替换（108）':'第 '+n+' 批新增'}</option>`).join('')}<option value="added">原件补图（155）</option><option value="kept">原有配图（197）</option></select>
</div>
 <p aria-live="polite">加载中…</p><div class="pick"></div>`
 d.setAttribute('aria-labelledby','treasuryTitle')
 if(!d.open)d.showModal()
 const q=$('input',d),filter=$('select',d)
 q.focus()
 try{await loadTalk()}catch{if(q.isConnected)$('p',d).textContent='加载失败，请关闭后重试。';return}
 if(!q.isConnected)return
 const groups={all:'全部一级精选',same:'同馆藏品',age:'同代同类',type:'全流域同类'}
 function display(){
  const list=[...byCid.values()].filter(c=>{
   const {image,batch}=featured.get(c[B])
   if(filter.value.startsWith('batch-')&&batch!==Number(filter.value.slice(6)))return false
   if(filter.value==='added'&&featured.get(c[B]).kind!=='原件补图'||filter.value==='kept'&&featured.get(c[B]).kind!=='原有配图')return false
   if(mode==='same'&&c[M]!== (mid||current?.[M]))return false
   if(mode==='age'&&(!current||chatEra(c)!==chatEra(current)))return false
   if((mode==='type'||mode==='age')&&c[C]!==current?.[C])return false
   return [c[B],c.旧编号,c.别名,c[K],c.藏品名称,c[C],name(c[M]),c.省区,c.统一年代分组,c.馆方标注的年代].join(' ').toLowerCase().includes(q.value.trim().toLowerCase())
  }).sort((a,b)=>Number(a===current)-Number(b===current)||priority(b)-priority(a))
  $('.flow',d).innerHTML=Object.entries(groups).filter(([k])=>k==='all'||current||k==='same'&&mid).map(([k,v])=>`<button class="op ${mode===k?'on':''}" data-group="${k}">${v}${k==='all'?' '+byCid.size:''}</button>`).join('')
  $('p',d).textContent=(mode==='same'?name(mid||current?.[M])+' · ':'')+(list.length?list.length+' 件可对话'+(current?'　切换后保留本次浏览的对话记录':''):'没有匹配的文物，试试其他关键词或清除筛选。')
  $('.pick',d).innerHTML=list.map(chatTile).join('')
  $('.pick',d).scrollTop=0
 }
 $('.flow',d).onclick=e=>{if(e.target.dataset.group){mode=e.target.dataset.group;q.value='';display()}}
 q.oninput=display;filter.onchange=display;display()
}
$('#to-atlas').onclick=()=>visit('atlas',3,area())
$('#reset-filter').onclick=()=>entry('map')
document.addEventListener('submit',e=>{if(e.target.id==='lookup'){e.preventDefault();change({q:e.target.q.value},'ledger')}})
document.addEventListener('change',e=>{if(e.target.dataset.select!=null)actions[e.target.dataset.select](e.target.value)})
document.addEventListener('click',e=>{
 let b=e.target.closest('button');if(!b)return
 const d=b.dataset
 if(d.op!=null){e.preventDefault();return actions[d.op]?.()}
 if(d.section||d.goto)return entry(d.section||d.goto)
 if(d.rule)return entry('about')
 if(d.catalog!=null)return visit('atlas',4)
 if(d.record!=null)return showRecord(records[d.record])
 if(d.id||d.museum){b.closest('dialog')?.close();return museum(d.id||d.museum)}
 if(d.openPiece!=null)return dialogue()
 if(d.switch)return dialogue(d.switch,d.switch==='same'&&!$('#talk').open?state.mid:'')
 if('closeChoose' in d)return $('#choose').close()
 if(d.chat){if($('#choose').open)$('#choose').close();talk(d.chat)}
 if(d.refmid){const c=byCid.get(d.cid);if(hostOf(c?.来源链接))window.open(c.来源链接,'_blank','noopener')}
})




let upperExplore
$('#upper-reduced').checked=matchMedia('(prefers-reduced-motion: reduce)').matches
$('#upper-enter').addEventListener('click',async function(){
 if(upperExplore)return
 this.disabled=true;this.textContent='正在准备夜航…'
 try{
 await loadTalk()
 const piece=byCid.get('B0047'),pic=pics.get('B0047')
 upperExplore=window.UpperExplore.attach({
 piece:piece&&{name:piece[K],museum:name(piece[M]),era:piece.统一年代分组},
 photograph:pic&&{path:pic.路径,url:pic.来源},
 finds:[...byCid.values()].filter(c=>pics.get(c[B])?.路径&&c.故事).map(c=>({id:c[B],name:c[K],photo:pics.get(c[B]).路径,segment:byMid.get(c[M]).河段})),
 openDialogue(id){talk(id);return $('#talk')},
 mapSnapshot(){
  const host=$('#map'),layers=$$('canvas',host)
  if(!layers.length||!host.clientWidth||!host.clientHeight)return null
  const snapshot=document.createElement('canvas')
  snapshot.width=host.clientWidth;snapshot.height=host.clientHeight
  const context=snapshot.getContext('2d')
  context.fillStyle='#08142b'
  context.fillRect(0,0,snapshot.width,snapshot.height)
  for(const layer of layers){
   if(layer.width&&layer.height)context.drawImage(layer,0,0,snapshot.width,snapshot.height)
  }
  return snapshot
 }
})

 if(S()==='map')upperExplore.start()
 }catch(e){console.error(e);this.textContent='加载失败，点此重试'}
 finally{this.disabled=false;if(upperExplore)this.textContent='登船探索 →'}
})
const folio=setupFolio({loadTalk,byCid,byMid,pics,B,M,K,talk,museum,esc,reducedMotion})
tools();riverSky();route();setupHunt({loadTalk,byCid,byMid,pics,B,M,K,PROVINCES,talk,esc});
}).catch(e=>{console.error(e);document.querySelector('main').textContent='平台加载失败：'+e.message})

