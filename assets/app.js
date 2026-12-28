

async function boot(){
 const files=['config','collections','counts','photos','museums','geo','river','register']
 if(location.protocol==='file:'){
  await new Promise((ok,err)=>{let s=document.createElement('script');s.src='data/local.js';s.onload=ok;s.onerror=()=>err(Error('请先运行启动.bat'));document.head.append(s)})
  return window.OFFLINE
 }
 return Object.fromEntries(await Promise.all(files.map(async k=>{let r=await fetch('data/'+k+'.json',{cache:'no-store'});if(!r.ok)throw Error(k+'.json 加载失败');return [k,await r.json()]})))
}
boot().then(DB=>{
'use strict'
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
const SECTION_NAMES = { home: '首页', map: '总览地图', atlas: '文化版图', timeline: '文化脉络', museum: '单馆详情', about: '数据来源' };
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

function scrollToRule(rule) {
  const el = document.getElementById(rule);
  if (!el) return;
  $$('.rule-block.rule-flash').forEach((x) => x.classList.remove('rule-flash'));
  el.scrollIntoView({ block: 'start', behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  el.classList.add('rule-flash');
  setTimeout(() => el.classList.remove('rule-flash'), 2800);
}

function render() {
 state.rawTime='';state.shade='median'
 if(state.atlasMode==='river'&&!['median','avg','ratio'].includes(state.stat))state.stat='median'
 if(state.atlasMode==='province'&&!['sum','one','two','three','median'].includes(state.stat))state.stat='sum'

 disposeLabs()
 if(tree){tree.dispose();tree=null}
  const oldView=document.body.dataset.view,previous=captureRanks()
  if(pieChart){pieChart.dispose();pieChart=null}
  document.body.dataset.view = state.section;
  $$('.view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + state.section));
  $$('#nav button').forEach((b) => {
    const active = b.dataset.section === state.section;
    b.classList.toggle('active', active);
    if (active) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  for(let node of $$('.desk'))if(node.id!=='view-'+state.section)node.innerHTML='';
  renderChips();
  if (state.section === 'home') syncHome();
  if (state.section === 'map') renderMap();
  if(state.section==='atlas')state.atlasMode?atlasGroups():renderAtlas();
  if (state.section === 'timeline') state.deep?explore():state.timeMode?chronology():renderTimeline();
  if (state.section === 'museum') renderMuseum();
  if (state.section === 'about') renderAbout();
  syncRiverFlow();trail();mountLab();bindBook()
  reveal(oldView,previous);writeHash();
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

const homeState = { slide: 0 };

function syncHome() {
  $('#pv-total').textContent = fmt(PROVINCES.length);
  $('#mus-total').textContent = fmt(COVERAGE.museumsTotal);
  $('#rec-total').textContent = fmt(COVERAGE.collectionsTotal);
}

function selectSlide(delta) {
  const scenes = $$('.scene');
  homeState.slide = (homeState.slide + delta + COVER_SLIDES.length) % COVER_SLIDES.length;
  scenes.forEach((img, i) => img.classList.toggle('on', i === homeState.slide));
  const s = COVER_SLIDES[homeState.slide];
  const c = byCid.get(s.cid);
  const m = c ? byMid.get(c['博物馆唯一编号']) : null;
  $('#view-home').dataset.slide = s.cid.slice(2);
  $('#cover-name').textContent = (c?.规范藏品名||NA);
  $('#cover-museum').textContent = [c ? c['统一年代分组'] : s.era, m ? m['博物馆名称'] : ''].filter(Boolean).join(' · ');
  $('#step').textContent = String(homeState.slide + 1).padStart(2, '0');
  $$('#view-home [data-open-piece]').forEach((b) => { b.dataset.openPiece = s.cid; });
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
    c.hidden = reducedMotion.matches || document.hidden || !home.classList.contains('active');
    if (!c.hidden) { size(); frame = requestAnimationFrame(paint); }
  }
  reducedMotion.addEventListener('change', update);
  document.addEventListener('visibilitychange', update);
  new MutationObserver(update).observe(home, { attributes: true, attributeFilter: ['class'] });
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
  renderMapPopover();
  if (!mapReady) initMap();
  else updateMapOption(list);
}

function renderMuseumList(list) {
  const el = $('#museum-list');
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
    function hl(type) { if (mapReady && located(list[dataIndex])) mapChart.dispatchAction({ type, seriesId: 'museum-points', dataIndex:list.filter(located).indexOf(list[dataIndex]) }); }
    button.addEventListener('pointerenter', () => hl('highlight'));
    button.addEventListener('pointerleave', () => hl('downplay'));
    button.addEventListener('focus', () => hl('highlight'));
    button.addEventListener('blur', () => hl('downplay'));
  });
}

function selectMapMuseum(mid) {
  if (!byMid.has(mid)) return;
  state.mapSel = state.mapSel === mid ? '' : mid;state.mid=state.mapSel;state.cat='';state.grade='';state.pending=false;
  const scroll=$('#museum-list').scrollTop;renderMuseumList(filteredMuseums());$('#museum-list').scrollTop=scroll;
  renderMapPopover();
  updateMapOption(filteredMuseums());if(innerWidth<850&&state.mapSel)$('#map-popover').scrollIntoView({block:'center'});
  trail();mountLab();writeHash();
}

function renderMapPopover() {
  const pop = $('#map-popover');
  if (!pop) return;
  const m = state.mapSel ? filteredMuseums().find(m=>m[M]===state.mapSel) : null;
  if (!m) { pop.hidden = true; return; }
  
  const colCount = (collsByMid.get(m['博物馆唯一编号']) || []).length;
  pop.hidden = false;
  $('#pop-body').innerHTML = `
    <h3>${esc(m['博物馆名称'])}</h3>
    <p class="pop-meta"><b>${esc(m['省区'])} · ${esc(m['馆级'])}</b> · ${esc(m['城市'])}</p>
    <p class="pop-meta">馆址：${esc(m['馆址']||NA)}</p>
<p class="pop-meta">${m.官网?extLink(m.官网,'官网')+' · ':''}收录藏品 ${colCount} 条</p>
    <div class="pop-status">${museumBadges(m)}</div>
    ${shortcuts(m[M],samples(m[M])).replace(/<button class="quiet" data-goto="map".*?<\/button>/,'').replace(/<button class="quiet" data-jump.*?<\/button>/,'').replace('data-goto="atlas">等级排名','data-goto="timeline">类别对照')}`;
}

let yellowRiverCoordinates = DB.river.coordinates;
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
    mapChart.on('georoam',()=>{let g=mapChart.getOption().geo[0];state.mapZoom=g.zoom;state.mapCenter=g.center?.join(',')||'';writeHash();shiftBubbles()})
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
        drill({province:state.province===province?'':province},'map',{mapSel:'',mid:''});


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
  if (direction === 'reset') { state.mapZoom=state.mapCenter='';updateMapOption(filteredMuseums()); return; }
  mapChart.dispatchAction({ type: 'geoRoam', componentType: 'geo', geoIndex: 0, zoom: direction === 'in' ? 1.22 : 1 / 1.22, originX: mapChart.getWidth() / 2, originY: mapChart.getHeight() / 2 });
}

function syncRiverFlow() {
  const control = $('#river-flow');
  if (!control) return;
  control.hidden = !mapReady || reducedMotion.matches || state.section !== 'map';
  control.setAttribute('aria-pressed', String(riverFlowEnabled));
  if(mapReady&&mapChart&&state.section!=='map')mapChart.setOption({series:[{id:'signal',data:[]}]})
  if (mapReady && mapChart) {
    mapChart.setOption({ series: [{ id: 'river-flow', effect: { show: riverFlowEnabled && state.section === 'map' && !reducedMotion.matches } }] });
  }
}

function updateMapOption(list) {
  if (!mapChart || !mapReady || state.section !== 'map') return;
  const el = $('#map');
  const w = el.clientWidth, h = el.clientHeight;
  if (!w || !h) return;
  el.dataset.viewport = w + 'x' + h;
  mapChart.resize();
  const compact = w < 620;
  const focus = state.province;
  const points = list.filter(located).map((m) => ({
    name: m['博物馆名称'], value: [Number(m['经度']), Number(m['纬度'])], mid: m['博物馆唯一编号'],
    level:m.馆级,addr:m.馆址
  }));
  const labels = { 青海: [95.8, 36.4], 四川: [102.8, 28.9], 甘肃: [99.9, 38.85], 宁夏: [105.45, 37.12], 内蒙古: [111, 42.45], 陕西: [108.7, 35.15], 山西: [112.25, 36.95], 河南: [113.6, 33.25], 山东: [119.2, 36.55] };
  const regions = PROVINCES.map((p) => ({
    name: PROV_FULL[p],
    itemStyle: p === focus ? { areaColor: 'rgba(64,115,187,.76)', borderColor: '#cbe4ff', borderWidth: 1.6 } : { areaColor: focus ? 'rgba(23,50,95,.43)' : 'rgba(37,79,141,.66)', borderColor: '#81acdf', borderWidth: 1 },
    emphasis: { itemStyle: { areaColor: p === focus ? '#426db1' : '#345c99' } }
  }));
  const {agg,bubbles}=mapScale(list,regions,points);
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
      backgroundColor: 'rgba(10,24,50,.97)', borderColor: '#668bc1', padding: [10, 14],
      textStyle: { color: '#e3edff', fontSize: 13, lineHeight: 21 },
      extraCssText: 'max-width:250px;white-space:normal;box-shadow:0 8px 32px #030b1d66;',
      formatter: (p) => {
        if (p.seriesId === 'museum-points') {
          if(state.space==='bubble'){
            const m=byMid.get(p.data.mid);return '<b>'+esc(m[N])+'</b><br>'+[m.省区,m.河段,m.馆级+'馆'].join(' · ')+'<br>'+[T,...GRADES].map(g=>g+'　'+num(money(m,g),' 件（套）')).join('<br>')
          }
          return '<b>' + esc(p.data.name) + '</b> · ' + esc(p.data.level || '—') +
            '<br/><span style="color:#bdd1ed">' + esc(p.data.addr || '') + '</span><br/><span style="color:#9fc6ff">点击查看并进入详情/比较</span>';
        }
        const pv = normProvince(p.name || '');
        if(state.space==='shade'){
          const x=agg.find(a=>a.p===pv)
          return x?pv+' · 平台入选 '+x.size+' 家<br>'+ranges[state.shade]+' '+(x.lost?'资料不全，未设色':x.size?num(x.v,unit(state.shade)):'暂无数据')+'<br>有效 '+x.n+' 家 · 缺失 '+x.lost+' 家<br>'+list.filter(m=>m.省区===pv).map(m=>esc(m[N])+'　'+num(money(m),'件（套）')).join('<br>'):''
        }
        return PROVINCES.includes(pv) ? esc(pv) + ' · ' + DATA.museums.filter((m) => m['省区'] === pv && (!state.level || m['馆级'] === state.level)).length + ' 家博物馆（点击放大）' : '';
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
      riverLine('river-outline', compact ? 4 : 6, '#508ee6', 2, { opacity: .82, shadowBlur: 13, shadowColor: '#77baff' }),
      riverLine('river', compact ? 2 : 3.5, '#c9e8ff', 3),
      riverLine('river-light', compact ? .7 : 1.2, '#f7fcff', 4),
      { ...riverLine('river-flow', 0, 'transparent', 5), animation: false, zlevel: 1, effect: { show: riverFlowEnabled && !reducedMotion.matches, color: '#ffffff', symbol: 'circle', symbolSize: 7, trailLength: .28, period: 5.6, loop: true } },
      {id:'signal',type:'effectScatter',silent:true,coordinateSystem:'geo',zlevel:1,z:5,symbolSize:baseSize+3,
       data:state.space||reducedMotion.matches?[]:points.filter(pt=>state.mapSel?pt.mid===state.mapSel:!reason(data(pt.mid))),
       itemStyle:{color:'#f3b45b'},rippleEffect:{period:3.4,scale:3.4,number:2,brushType:'stroke'}},
      {
        id: 'museum-points', name: '博物馆', type: 'scatter', coordinateSystem: 'geo',
        data:state.space==='shade'?[]:state.space==='bubble'?bubbles:points.map((pt) => pt.mid === state.mapSel ? { ...pt, symbolSize: baseSize + 4, itemStyle: { color: '#fff3d6', borderColor: '#ffb84c', borderWidth: 2.4, shadowBlur: 14, shadowColor: '#ffb85c' } } : pt),
        symbolSize: baseSize, zlevel: 2, z: 6,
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
    if (state.section === 'home' && e.key === 'ArrowLeft') selectSlide(-1);
    if (state.section === 'home' && e.key === 'ArrowRight') selectSlide(1);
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
  // 封面
  const home = $('#view-home');
  $('.prev').onclick = () => selectSlide(-1);
  $('.next').onclick = () => selectSlide(1);
  let start = null;
  home.addEventListener('touchstart', (e) => { start = e.touches[0]; }, { passive: true });
  home.addEventListener('touchend', (e) => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX, dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6) selectSlide(dx > 0 ? -1 : 1);
    start = null;
  }, { passive: true });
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

let pieChart=null

const M='博物馆唯一编号',B='藏品唯一编号',N='博物馆名称',K='规范藏品名',C='类别(平台统一)',G='珍贵等级',NA='—',T='珍贵文物总数'
const DATA=DB,mapOf=(xs,k)=>{let a=new Map;for(let x of xs){if(!/^[\w-]+$/.test(x[k]||'')||a.has(x[k]))throw Error('缺少或重复编号 '+x[k]);a.set(x[k],x)}return a}
const byMid=mapOf(DB.museums,M),byCid=mapOf(DB.collections,B),pics=mapOf(DB.photos,B)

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




for(const c of [...DB.collections,...DB.counts])if(!byMid.has(c[M]))throw Error('找不到关联馆 '+c[M])
for(const id of pics.keys())if(!byCid.has(id))throw Error('找不到配图对应的藏品 '+id)
function valid(c){return GRADES.includes(c[G])&&c.是否参与分级统计==='是'}
const items=DB.collections,collsByMid=new Map(DB.museums.map(m=>[m[M],items.filter(c=>c[M]===m[M])]))
const samples=mid=>collsByMid.get(mid)||[],name=id=>byMid.get(id)?.[N]||NA
const COVERAGE={museumsTotal:byMid.size,collectionsTotal:items.length},COVER_SLIDES=DB.config.封面.map(cid=>({cid}))
const located=m=>Number.isFinite(m.经度)&&Number.isFinite(m.纬度)&&m.坐标使用!=='隔离旧点位'
function reason(x){return GRADES.every(g=>value(x,g)!==null)&&value(x,T)>0&&GRADES.reduce((n,g)=>n+value(x,g),0)===value(x,T)?'':GRADES.some(g=>value(x,g)==null)?'分级数量不完整，不计算比例。':!value(x,T)?'年报列为 0，无法计算等级占比。':'分级合计与总数不符，不计算比例。'}








const state={space:'',shade:'median',atlasMode:'',stat:'median',timeMode:'line',heatScale:'count',butter:'basic',rawTime:'',section:'home',relatedView:'',axis:'',steps:'',pin:'',era:'',deep:'',segment:'',mapZoom:'',mapCenter:'',scope:'all',sortBy:'cats',province:'',level:'',mapSel:'',mid:'',grade:'',cat:'',atlasGrade:T,second:'',pending:false,rule:''}
const initial={...state},selectors=['#museum-list','.xpRows','.xpResults','.ledger','.richrows']
history.scrollRestoration='manual'
const positions=()=>Object.fromEntries(selectors.map(q=>[q,$(q)?.scrollTop||0]))
function writeHash(){
 history.replaceState({s:{...state},pos:positions(),y:window.scrollY,depth:history.state?.depth||0},'', '#'+new URLSearchParams(Object.entries(state).filter(([k,v])=>v||k==='timeMode')))
}
function go(section,changes={},returnPiece=''){
 if(section!=='map')upperExplore?.leave()
 writeHash()
 if(returnPiece)history.replaceState({...history.state,returnPiece},'')
 history.pushState({depth:(history.state?.depth||0)+1},'')
 Object.assign(state,{section,rule:''},changes);render();window.scrollTo(0,0)
 if(state.rule)scrollToRule(state.rule)
}
function clearChoice(){Object.assign(state,{mapSel:'',mid:'',grade:'',cat:'',second:'',pending:false})}
const riverParts=['上游','中游','下游'],dims=['segment','province','level','cat','grade','era','pin'],era=c=>period(c)
const distinct=a=>Array.from(new Set(a.filter(Boolean)))
const partOf=p=>DB.museums.find(m=>m.省区===p)?.河段||''
const keys=()=>distinct(state.steps.split(',').concat(dims)).filter(k=>dims.includes(k)&&state[k])
let tree
function clean(){return Object.fromEntries(dims.map(k=>[k,'']))}
function drill(change={},to=state.section,patch={}){
 let next={...state,axis:'',...change},order=keys()
 for(let k of Object.keys(change))if(!order.includes(k))order.push(k)
 if('province'in change&&change.province){
 next.segment=partOf(change.province)
 order=order.filter(k=>k!=='segment');order.splice(order.indexOf('province'),0,'segment')
 }
 if('segment'in change&&next.province&&partOf(next.province)!==next.segment)next.province=''
 if(['segment','level','province'].some(k=>k in change)){
 next.mapZoom='';next.mapCenter=''
 for(let k of ['pin','mid','mapSel']){
 let m=byMid.get(next[k]);if(m&&(next.segment&&m.河段!==next.segment||next.province&&m.省区!==next.province||next.level&&m.馆级!==next.level))next[k]=''
 }}
 if(next.section==='map'&&('province'in change||'segment'in change)){next.mapSel='';next.mid=''};if(next.pin)next.mid=next.pin
 go(to,{...next,section:to,rule:'',steps:order.filter(k=>next[k]).join(','),...patch})
}
const axes={cat:'类别',grade:'等级',era:'年代',pin:'博物馆',segment:'河段',province:'省区',level:'馆级'}
const axisKeys=Object.keys(axes)
const labelFor=(k,v)=>k==='pin'?name(v):k==='level'?v+'馆':v
const field=(c,k)=>({cat:c[C],grade:valid(c)?c[G]:null,pin:c[M],era:era(c),segment:byMid.get(c[M])?.河段,province:byMid.get(c[M])?.省区,level:byMid.get(c[M])?.馆级复核==='已核实'?byMid.get(c[M])?.馆级:null})[k]
const matchRows=ks=>items.filter(c=>ks.every(k=>field(c,k)===state[k]))
const relatedTitles={same:'同馆藏品',age:'同代同类',type:'全流域同类'}
function pathBar(order,deep=false,extra=''){
 let parts=order.map((k,i)=>({label:labelFor(k,state[k]),n:deep?matchRows(order.slice(0,i+1)).length:null,key:k}))
 if(extra)parts.push({label:name(extra),n:null})
 const root=deep?'全部藏品':'全流域'
 const end=parts.length
 const dest=extra?'parent':Math.max(end-1,0)
 const crumb=(label,i,n,k)=>{
 let t=`${esc(label)}${n!=null?`<small>${n}</small>`:''}`
 return `<span class="stop ${i===end?'here':''}">${i===end?`<strong aria-current="step">${t}</strong>`:`<button data-up="${i}" title="回到${esc(label)}">${t}</button>`}${k&&deep?`<button data-drop="${k}" title="只移除${esc(label)}" aria-label="移除${esc(label)}">×</button>`:''}</span>`
 }
 return `<nav class="route" aria-label="浏览路径"><div class="stops">${crumb(root,0,deep?items.length:null)}${parts.map((v,i)=>crumb(v.label,i+1,v.n,v.key)).join('')}</div>
 ${end?`<button class="roll" data-up="${dest}" title="退回${end>1?esc(parts[end-2].label):root}">↰ 返回上一级</button>`:''}</nav>`
}
function trail(){
 const s=state.section,active=panel(s)
 if(s==='home'||s==='about')return
 if(s==='map'){
  const slot=$('#riverChoice')
  slot.innerHTML=['',...riverParts].map(v=>`<button class="chip ${state.segment===v?'active':''}" data-step="segment" data-v="${v}">${v||'全部'}</button>`).join('')
  upperExplore?.showEntrance()
  const mapPath=$('#mapRoute'),order=keys().filter(k=>k==='segment'||k==='province')
  mapPath.innerHTML=pathBar(order,false,state.mapSel)
  if(state.mapSel)$('#pop-body')?.insertAdjacentHTML('beforeend','<button class="link-btn" data-deep>探索本馆藏品 ↗</button>')
  return
 }
 const title=$('.heading',active)
 if(!title)return
 if(s==='timeline'){
  title.insertAdjacentHTML('afterend',`<div class="wayModes"><button ${state.deep?'data-pair':'aria-current="page"'}>两馆对照</button><button ${state.deep?'aria-current="page"':'data-deep'}>藏品下钻</button><button data-reset class="global">恢复全局</button></div>`)
  if(state.deep||state.timeMode)return
 }
 const toolbar=$('.toolbar',active)
 if(!toolbar)return
 let order=keys().filter(k=>k!=='pin')
 if(state.segment||s==='atlas')toolbar.insertAdjacentHTML('afterbegin',sel('segment','河段',riverParts,state.segment,'全部河段'))
 
 if(order.length)toolbar.insertAdjacentHTML('afterend',pathBar(order))
}
function explore(){
 const order=keys(),rows=matchRows(order),n=rows.length
 const relatedTitle=Object.hasOwn(relatedTitles,state.relatedView)?relatedTitles[state.relatedView]:''
 const visibleAxes=relatedTitle?['cat','grade']:axisKeys
 const k=visibleAxes.includes(state.axis)?state.axis:visibleAxes.find(key=>!state[key])||visibleAxes[0]
 const pool=state[k]?matchRows(order.filter(z=>z!==k)):rows
 const total=f=>distinct(rows.map(c=>field(c,f))).length
 const counts=new Map()
 for(const c of pool){
 let v=field(c,k);if(v)counts.set(v,(counts.get(v)||0)+1)
 }
 let groups=[...counts].map(([name,value])=>({name,value})).sort((a,b)=>b.value-a.value)
 const ages='石器时代 新石器时代 马家窑文化半山类型 齐家文化 夏 商 周 西周 春秋 战国 秦 秦汉 汉 西汉新莽 东汉 三国 魏晋南北朝 大夏 南北朝 北魏 北周 隋 唐 五代 宋 北宋 西夏 金 元 明 清 民国 近现代 年代不详'.split(' ')
 const seq={era:periods(),grade:GRADES,segment:riverParts,level:LEVELS,province:PROVINCES}[k]
 if(seq)groups.sort((a,b)=>(seq.indexOf(a.name)<0?100:seq.indexOf(a.name))-(seq.indexOf(b.name)<0?100:seq.indexOf(b.name)))
 if(k==='segment')groups=riverParts.map(name=>({name,value:counts.get(name)||0}))
 const max=Math.max(1,...groups.map(g=>g.value))
 const dots=groups.map(({name:v,value:q})=>{
  const selected=v===state[k]
  return `<button class="dotRow" data-step="${k}" data-v="${esc(v)}" aria-pressed="${selected}">
   <span class="dotName">${esc(labelFor(k,v))}</span>
   <span class="dotTrack"><span class="dotValue" style="--dot-position:${100*q/max}%"><i aria-hidden="true"></i>${q} 条</span></span>
  </button>`
 }).join('')
 const bars=groups.map(({name:v,value:q})=>`<button class="rangeLine ${v===state[k]?'lit':''}" data-step="${k}" data-v="${esc(v)}" ${!q?'disabled':''}><span>${esc(labelFor(k,v))}</span><i><b style="width:${q/max*100}%"></b></i><strong>${q}</strong></button>`).join('')
 const chart=!relatedTitle&&k==='cat'&&groups.length>1
 const caption={cat:'类别构成',grade:'文物等级',era:'年代分布',pin:'收藏馆',segment:'河段对照',province:'省区分布',level:'博物馆等级'}[k]
 const hint=state[k]?`已选${esc(labelFor(k,state[k]))}，点其他项可替换。`:k==='level'?'仅列馆级已核实的样本。':k==='segment'?'按收藏馆所在河段分组，点击河段筛选。':`点选${axes[k]}缩小范围，也可以先选其他条件。`
 panel('timeline').innerHTML=head('三',relatedTitle||'文化脉络',relatedTitle?'点击类别或等级，查看对应藏品。':'从任意维度开始，逐步找到感兴趣的藏品。','rich')+
 pathBar(order,true)+`<div class="explorer ${relatedTitle?'relatedExplorer':''}">
 <article class="lens">
 <div class="axisTabs">${visibleAxes.map(t=>`<button data-axis="${t}" aria-pressed="${k===t}" class="${state[t]?'used':''}">${axes[t]}</button>`).join('')}</div>
 <div class="lensTitle"><h2>${caption}</h2><small>收录藏品 · 条</small></div>
 <p>${relatedTitle&&k==='grade'?'图中显示已标明等级的藏品。':hint}</p>
 ${chart?`<div id="xptree"></div><label class="findType">按名称选择 <select data-pick="cat"><option value="">全部类别</option>${groups.map(g=>`<option value="${esc(g.name)}" ${g.name===state.cat?'selected':''}>${esc(g.name)} · ${g.value} 条</option>`).join('')}</select></label>`:groups.length?`<div class="xpRows ${relatedTitle?'dotChart':k==='pin'?'byMuseum':''}">${relatedTitle?dots:bars}</div>`:empty('这个范围暂无可选项，请返回上一级或换个维度。')}
 </article>
 <article class="matches" id="artlist"><div class="lensTitle"><h2>匹配藏品 <b id="xpnum" aria-live="polite">${n}</b></h2>${state.pin?'<button class="quiet" data-xmuseum>单馆详情 ↗</button>':`<small>${total('cat')} 类　·　${total('pin')} 家馆</small>`}</div>
 <p>点击藏品，查看故事并与文物对话。</p>
 ${n?`<div class="xpResults">${[...rows].sort((a,b)=>pics.has(b[B])-pics.has(a[B])).map(c=>`<button class="relic" data-open-piece="${c[B]}"><span class="thumb">${pics.has(c[B])?photo(c):`<em>${esc(c[C])}</em>`}</span><span><strong>${esc(c[K])}</strong><small>${esc(era(c))} · ${valid(c)?esc(c[G])+' · ':''}${esc(name(c[M]))}</small></span><i>↗</i></button>`).join('')}</div>`:empty('当前条件下暂无收录藏品，可点击上方路径返回。')}
 </article></div>`
 if(chart){
 tree=echarts.init($('#xptree'))
 tree.setOption({animationDuration:420,tooltip:{formatter:p=>esc(p.name)+' · '+p.value+' 条'},color:['#23667e','#375d94','#786044','#346e6c','#514e85','#326287','#475a78'],series:[{type:'treemap',width:'100%',height:'100%',roam:false,nodeClick:false,breadcrumb:{show:false},label:{formatter:p=>p.name+'\n'+p.value+' 条',lineHeight:21,fontSize:13,color:'#fff'},itemStyle:{gapWidth:4,borderColor:'#102344',borderRadius:6},emphasis:{itemStyle:{borderColor:'#fddc9c'}},data:groups}]})
 tree.on('click',p=>{if(counts.has(p.name))drill({cat:p.name})})
 }
}
addEventListener('resize',()=>tree?.resize())
function openRelated(c,relatedView){
 const filters=relatedView==='same'?{pin:c[M]}:relatedView==='age'?{cat:c[C],era:era(c)}:{cat:c[C]}
 $('#talk')?.close()
 go('timeline',{...initial,section:'timeline',scope:state.scope,deep:'1',relatedView,...filters,axis:relatedView==='same'?'cat':'grade',steps:Object.keys(filters).join(',')},c[B])
}

document.addEventListener('change',e=>{
 const k=e.target.dataset.pick
 if(k)drill({[k]:e.target.value})
},true)
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return
 const d=b.dataset
 if('reset'in d){e.stopImmediatePropagation();let target=state.section;go(target,{...initial,section:target,space:state.space,shade:state.shade,atlasMode:state.atlasMode,stat:state.stat,scope:state.scope});return}
 if(d.axis&&axisKeys.includes(d.axis)){state.axis=d.axis;refresh({...positions(),'.xpRows':0});return}

 if('step'in d){
  if(state[d.step]===d.v&&d.v)return
  return drill({[d.step]:d.v},state.section,state.relatedView?{axis:d.step}:{})
 }
 if('drop'in d)return drill({[d.drop]:''},state.section,{axis:d.drop})
 if('up'in d){
 if(d.up==='parent'){
 if(state.section==='map')return go('map',{mapSel:'',mid:''})
 if(history.state?.depth)return history.back()
 return go('map',{mapSel:'',mid:''})
 }
 const order=state.section==='map'?keys().filter(k=>k==='segment'||k==='province'):keys()
 const drop=order.slice(+d.up)
 return drill(Object.fromEntries(drop.map(k=>[k,''])),state.section,{axis:drop[0]||'',...(state.section==='map'?{mapSel:'',mid:''}:{})})
 }
 if('deep'in d)return drill({pin:state.section==='museum'?state.mid:state.section==='map'?state.mapSel:state.section==='atlas'?state.mid:'',grade:state.section==='atlas'&&state.atlasGrade!==T?state.atlasGrade:state.grade},'timeline',{deep:'1',relatedView:''})
 if('pair'in d)return drill({pin:'',cat:'',grade:'',era:''},'timeline',{deep:'',relatedView:'',second:state.second})
 if('xmuseum'in d)return go('museum',{mid:state.pin,pin:'',deep:'',pending:false})
 
 if(Object.hasOwn(relatedTitles,d.related)){
  const c=byCid.get($('#talk').dataset.cid)
  if(c)return openRelated(c,d.related)
 }
},true)

function openMuseum(mid,extra={}){go('museum',{mid,deep:'',era:'',pin:'',grade:'',cat:'',pending:false,...extra})}
function refresh(pos=positions()){
 render()
 for(let q of selectors)if($(q))$(q).scrollTop=pos[q]||0
 writeHash()
}
window.addEventListener('popstate',e=>{
 $$('dialog[open]').forEach(d=>d.close())
 if(!e.state?.s&&location.hash){location.reload();return}
 Object.assign(state,initial,e.state?.s||{})
 refresh(e.state?.pos||{});window.scrollTo(0,e.state?.y||0)
 if(e.state?.returnPiece)talk(e.state.returnPiece)
})
const panel=id=>$('#view-'+id),tag=(s,cl='')=>`<span class="badge ${cl}">${esc(s)}</span>`
function museumBadges(m){
 return tag(samples(m[M]).length+' 条藏品')
}
function rule(id){return `<button class="quiet" data-rule="${id}">数据来源 ↗</button>`}
function head(i,title,info,link){
 return `<div class="heading"><div><small>第 ${i} 章</small><h1>${title}</h1><p>${info}</p></div><div class="actions"><button data-back class="quiet">← 返回</button>${link?rule(link):''}</div></div>`
}
function sel(key,label,arr,val=state[key],blank=''){
 let opt=(v,n)=>`<option value="${esc(v)}" ${val===v?'selected':''}>${esc(n)}</option>`
 return `<label>${label}<select data-key="${key}">${blank?opt('',blank):''}${arr.map(a=>Array.isArray(a)?opt(...a):opt(a,a)).join('')}</select></label>`
}
function filters(more=''){
 return `<div class="toolbar">${sel('province','省区',PROVINCES,state.province,'全部省区')}${sel('level','馆级',LEVELS,state.level,'全部馆级')}${more}<button class="quiet" data-reset>清空筛选</button></div>`
}
const tabs=(key,opts,v)=>`<div class="tabs">${opts.map(([k,n])=>`<button class="${v===k?'on':''}" data-field="${key}" data-val="${esc(k)}" aria-pressed="${v===k}">${esc(n)}</button>`).join('')}</div>`
const empty=t=>`<div class="absent">${t||NA}</div>`
function source(x){return `<div class="credit">${extLink(x.来源链接,x.来源标题||x.数据来源||'原始出处')} ${x.来源编号?.length?esc(x.来源编号.join('、')):''} ${x.查阅日期?' · 查阅于 '+esc(x.查阅日期):''}</div>`}
function flag(x,g){
 let t=record(x,g)[g===T?'总数状态':g+'数量状态']
 if(t==='待核实')return '<small class="minor">待核实</small>';return value(x,g)===null&&t?'<small class="minor">'+esc(t==='已核实'?'依据不全':t)+'</small>':''
}
function gradeButtons(x,active){
 return `<div class="gradegrid">${GRADES.filter(g=>value(x,g)!==null).map(g=>`<button class="${active===g?'on':''}" data-slice="${g}" style="--accent:${GRADE_COLORS[g]}"><span>${g}</span><strong>${part(x,g)}</strong>${reason(x)?'':pct(value(x,g),value(x,T))}</button>`).join('')}</div>`
}
function photo(c){
 let p=pics.get(c[B])
 return p&&/^photos\/[\w\u4e00-\u9fff.-]+$/.test(p.路径)?`<img loading="lazy" src="${esc(p.路径)}" alt="${esc(c[K])}">`:`<div class="noimg"><b>${esc(c[C]||'馆藏')}</b></div>`
}
document.addEventListener('error',e=>{if(e.target.matches?.('.art img,.portrait img'))e.target.outerHTML='<div class="noimg"></div>'},true)
function cards(arr){
 if(!arr.length)return empty('—。该条件下尚未收录对应的藏品明细。')
 return `<div class="cards">${[...arr].sort((a,b)=>pics.has(b[B])-pics.has(a[B])).map(c=>`<button class="art" data-open-piece="${c[B]}"><div class="pic">${photo(c)}${valid(c)?tag(c[G]):''}</div><div class="caption"><strong>${esc(c[K])}</strong><p>${esc(era(c)||NA)} · ${esc(c[C]||NA)}</p><span>与文物对话 ↗</span></div></button>`).join('')}</div>`
}
const choose=(a,mid)=>a.find(m=>m[M]===mid)||a[0],options=a=>a.map(m=>[m[M],m[N]])
function listHeader(n,sub,actions=''){return `<div class="split"><div><h2>${esc(n)}</h2><p>${sub}</p></div>${actions}</div>`}
function focusList(){$('#artlist')?.scrollIntoView({block:'start',behavior:reducedMotion.matches?'instant':'smooth'})}
function slice(g){
 if(state.section==='museum'){state.atlasGrade=g;state.grade=g;state.pending=false;state.cat='';state.era=''}
 else {state.atlasGrade=g;state.era='';state.cat=''}
 refresh();focusList()
}

let tour=0
function pauseTour(){
 clearInterval(tour);tour=0
 let b=$('[data-tour]')
 if(b){b.textContent='▷ 排名轮播';b.setAttribute('aria-pressed','false')}
}
function playTour(){
 if(tour){pauseTour();return}
 if(reducedMotion.matches)return
 const tick=()=>{
  if(document.hidden||state.section!=='atlas'||$('dialog[open]'))return pauseTour()
  const k=measures[(measures.indexOf(state.atlasGrade)+1)%measures.length]
  const first=filteredMuseums().filter(m=>value(data(m[M]),k)!==null).sort((a,b)=>value(data(b[M]),k)-value(data(a[M]),k))[0]
  state.mid=first?.[M]||state.mid;state.atlasGrade=k;state.grade='';state.cat=''
  refresh({})
 }
 tour=setInterval(tick,4600)
 tick()
}
document.addEventListener('click',e=>{if(tour&&!e.target.closest('[data-tour]'))pauseTour()},true)
document.addEventListener('change',pauseTour,true)
window.addEventListener('popstate',pauseTour)
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&tour)pauseTour()})
function library(mid,grade){
 const list=DB.register[mid]||[],selected=GRADES.includes(grade)
 const available=GRADES.filter(g=>list.some(t=>t[8]===g))
 const active=selected?grade:available[0]
 const main=list.filter(t=>!t[9]).length
 if(!list.length)return selected?'<p>本馆暂没有可查阅的分级名录。</p>':''
 return `<details class="catalog" ${selected?'open':''} data-book="${mid}"><summary>分级文物名录　${fmt(main)} 条${list.length>main?' · 另附补充线索':''}</summary><p>名录按公开资料逐条收录，年份与年报可能不同。精选藏品可与名录重合，数量不相加。</p>
 <div class="uChoices bookTabs">${GRADES.filter(g=>available.includes(g)||g===active).map(g=>`<button data-bookgrade="${g}" aria-pressed="${active===g}">${g} · ${list.some(t=>t[8]===g&&!t[9])?fmt(list.filter(t=>t[8]===g&&!t[9]).length)+' 条':available.includes(g)?'仅有线索':'暂无名录'}</button>`).join('')}</div>
 <div class="toolbar"><input type="search" aria-label="查找名录" placeholder="输入文物名、年代或编号"><span aria-live="polite"></span></div>
 <label class="clues" hidden><input type="checkbox"> 查看补充线索 <small></small></label>
 <div class="bookRows"></div><div class="actions"><button class="quiet" data-turn="-1">上一页</button><button class="quiet" data-turn="1">下一页</button></div></details>`
}
function bindBook(){
 const box=$('.desk.active [data-book]');if(!box)return
 const field=$('input[type=search]',box),all=DB.register[box.dataset.book],extra=$('.clues',box),toggle=$('input',extra)
 let grade=$('[data-bookgrade][aria-pressed=true]',box).dataset.bookgrade
 toggle.onchange=()=>{page=0;show()}
 $$('[data-bookgrade]',box).forEach(b=>b.onclick=()=>{grade=b.dataset.bookgrade;toggle.checked=false;field.value='';page=0;show()})
 let page=0
 function show(){
 $$('[data-bookgrade]',box).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.bookgrade===grade)))
 const list=all.filter(t=>t[8]===grade),supp=list.filter(t=>t[9]).length
 extra.hidden=!supp||supp===list.length;toggle.disabled=!!supp&&supp===list.length;if(toggle.disabled)toggle.checked=true
 $('small',extra).textContent='（'+supp+' 条，类别或跨表重复待确认，不计入名录条数）'
 const q=field.value.trim(),matches=list.filter(t=>!!t[9]===toggle.checked&&(!q||t.slice(0,4).join(' ').includes(q)))
 const pages=Math.max(1,Math.ceil(matches.length/12))
 page=Math.max(0,Math.min(page,pages-1))
 $('.toolbar span',box).textContent=(toggle.checked?'补充线索 · 不计入统计　':'')+matches.length+' 条 · '+(page+1)+' / '+pages+' 页'
 $('.bookRows',box).innerHTML=matches.slice(page*12,page*12+12).map(([title,cat,time,loc,org,url,old,kind])=>`<div><strong>${toggle.checked?"[线索] ":""}${esc(title)}</strong><small>${esc([time,cat,loc,old?'原登记单位 '+old:''].filter(Boolean).join(' · '))}</small>${extLink(url,(org||kind)+' ↗')}</div>`).join('')||(q?'<p>没有匹配的名称或编号，请换个关键词。</p>':'<p>本馆暂未收录该级别的逐件名录，可切换等级查看。</p>')
 $$('[data-turn]',box).forEach((b,i)=>b.disabled=i?page===pages-1:!page)
 }
 field.oninput=()=>{page=0;show()}
 $$('[data-turn]',box).forEach(b=>b.onclick=()=>{page+=Number(b.dataset.turn);show();box.scrollIntoView({block:'start'})})
 show()
}
function highlights(mid,g){
 const arr=samples(mid),specific=g&&g!==T
 const match=specific?arr.filter(c=>valid(c)&&c[G]===g):arr
 const fallback=specific&&!match.length
 const pool=fallback?arr:match
 const shown=pool.filter(c=>(!state.cat||state.cat===c[C])&&(!state.era||state.era===era(c)))
 return library(mid,g)+`<h3>${specific&&!fallback?esc(g)+' · ':''}本馆精选</h3>${fallback?'<p>精选藏品中暂无明确标为'+esc(g)+'的记录。以下展示本馆其他精选，不限等级。</p>':''}<div class="toolbar">${sel('cat','类别',distinct(pool.map(c=>c[C])),state.cat,'全部类别')}${sel('era','年代',distinct(pool.map(era)),state.era,'全部年代')}<span>${shown.length} 条</span><button class="quiet" data-allpieces>清除条件</button><button class="quiet" data-follow="${mid}">按年代看本馆 →</button></div>${shown.length?cards(shown):empty('当前条件下没有精选藏品，请清除条件或查看名录。')}`
}

function renderAtlas(){

 const list=filteredMuseums(),grade=state.atlasGrade
 const score=z=>value(data(z[M]),grade)
 const covered=list.filter(z=>score(z)!==null).sort((a,b)=>score(b)-score(a))
 const rank=z=>1+covered.findIndex(t=>score(t)===score(z))
 const m=list.find(z=>z[M]===state.mid)||covered[0]||list[0],mid=state.mid=m?.[M]||'',x=data(mid),why=reason(x)
 const max=Math.max(...covered.map(z=>value(data(z[M]),grade)),1)
 const renderRow=z=>{
  const id=z[M],y=data(id),v=value(y,grade)
  const muted=state.level&&z.馆级复核!=='已核实'?tag('馆级待核','warm'):''
  const label=`<span>${esc(z[N])}${muted}</span>`
  if(v===null)return ''
  return `<button data-select="${id}" class="barrow ${mid===id?'on':''}" aria-pressed="${mid===id}">${rankBadge(rank(z))}${label}<i><b style="width:${v/max*100}%"></b></i><strong>${part(y,grade)}${flag(y,grade)}</strong></button>`
 }
 const rows=covered.map(renderRow).join('')
 const rest=list.filter(z=>!covered.includes(z)).map(renderRow).join('')
 const selected=samples(mid)
 panel('atlas').innerHTML=head('二','文化版图','2024 年报 · 点击馆名看等级构成，点击等级查文物名录。','quantity')+
 filters(tabs('atlasGrade',measures.map(g=>[g,g]),grade))+
 (!m?empty('—，请调整省区或馆级。'):`<div class="twos"><article>
 ${listHeader(grade+' · 数量排名',`已选 ${list.length} 家 · ${covered.length} 家有数值 · ${list.length-covered.length} 家暂缺`,`<button data-tour class="quiet" aria-pressed="${!!tour}">${tour?'Ⅱ 暂停轮播':'▷ 排名轮播'}</button>`)}
 <div class="hints">点击馆名，查看这家馆的等级分布和藏品。</div>
 <div class="ledger" style="--metric:${GRADE_COLORS[grade]||'#eebc75'}">
 ${rows||empty('可切换其他等级查看。')}

 </div></article>
 <article>${listHeader('各等级占多少',rank(m)?'当前范围 · '+grade+'第 '+rank(m)+' 名':'本馆不在当前排名中',rule('pie-rule'))}
 ${sel('mid','博物馆',options(list),mid)}
 <div class="ringwrap">${why?`<div class="notice">${why}<br>珍贵文物总数　${part(x,T)}${flag(x,T)}</div>`:`<div id="pie" aria-label="等级占比饼图"></div>`}</div>
 ${gradeButtons(x,grade)}${shortcuts(mid,selected)}
 ${provenance(x)}
 </article></div><article id="artlist">${listHeader(name(mid),'馆藏选读',`<div class="actions"><button class="quiet" data-chart>↑ 返回图表</button><button class="primary" data-detail="grade">查看单馆详情 →</button></div>`)}${highlights(mid,grade)}</article>`)

 if($('#pie')){
  pieChart=echarts.init($('#pie'))
  pieChart.setOption({animation:!reducedMotion.matches,animationDuration:350,color:GRADES.map(g=>GRADE_COLORS[g]),title:{text:fmt(value(x,T)),subtext:'珍贵文物 / '+record(x,T).统计单位,top:'35%',left:'center',textStyle:{color:'#f5f8ff',fontSize:24},subtextStyle:{color:'#bad2eb'}},tooltip:{trigger:'item',renderMode:'richText',formatter:'{b}  {c}  ({d}%)'},series:[{type:'pie',radius:['60%','85%'],label:{show:false},itemStyle:{borderColor:'#0d1e3e',borderWidth:3,borderRadius:4},data:GRADES.map(g=>({name:g,value:value(x,g),itemStyle:{opacity:g===grade?1:.73}}))}]})
  pieChart.on('click',p=>slice(p.name))
 }
}
function cats(mid){
 let f=new Map
 for(let c of samples(mid))f.set(c[C],1+(f.get(c[C])||0))
 return [...f].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'zh'))
}
function renderTimeline(){
 const directory=filteredMuseums(),list=directory.filter(m=>!state.level||m.馆级复核==='已核实'),validList=list.filter(m=>samples(m[M]).length),m=choose(list,state.mid),mid=state.mid=m?.[M]||''
 const active=cats(mid),all=samples(mid),cmp=validList.filter(x=>x!==m)




 if(!cmp.some(x=>x[M]===state.second))state.second=''
 if(!active.some(a=>a[0]===state.cat))state.cat=''
 const left=active.map(x=>x[0]),right=cats(state.second).map(x=>x[0])
 const dif=(n,l)=>`<h3>${esc(n)}</h3>${l.length?l.map(v=>`<button class="badge" data-compare="${esc(v)}" data-owner="${left.includes(v)?mid:state.second}">${esc(v)} ↘</button>`).join(''):'<p>无对应类别</p>'}`
 const cardsHere=all.filter(x=>!state.cat||x[C]===state.cat)
 panel('timeline').innerHTML=head('三','文化脉络','选两家馆，先看收藏规模，再从共同类别中挑一件文物了解。','rich')+filters()+(directory.length>list.length?'<div class="notice">当前筛选中有 '+(directory.length-list.length)+' 家馆的馆级待核实，暂不纳入馆级对照。切换全部馆级可查看这些馆的收录藏品。</div>':'')+
 (!m?empty('—，请调整筛选。'):`<div class="twos"><article>
 <h2>从哪里开始？</h2><p>选择本馆与对照馆，点击共同类别，查看可以对读的文物。精选记录只用于查找文物。</p><div class="actions">${[mid,state.second].filter(Boolean).map(id=>`<button class="quiet" data-follow="${id}">${esc(name(id))} · 时间轴 →</button>`).join('')}</div></article>


 <article>${listHeader('两馆对照','选定两家博物馆，查看共同类别和各自收录的类别。')}
 ${sel('mid','本馆',options(list),mid)}${shortcuts(mid,cardsHere)}
 ${all.length?`<h3>代表类别</h3><div>${active.filter((x,i)=>i<3||x[1]===active[2][1]).map(([c,n])=>`<button class="badge" data-field="cat" data-val="${esc(c)}">${esc(c)}　${n} 条</button>`).join('')}</div>
 ${sel('second','对照馆',options(cmp),state.second,'请选择另一家有样本的馆')}
 ${state.second?dif('共同类别',left.filter(c=>right.includes(c)))+dif('仅'+name(mid),left.filter(c=>!right.includes(c)))+dif('仅'+name(state.second),right.filter(c=>!left.includes(c)))+`<button class="quiet" data-swap>交换两馆</button>`:empty(cmp.length?'选定对照馆后，这里会列出两馆的共同类别和差异。':'请放宽筛选范围，当前只有一家馆有藏品记录。')}`:empty('—。该馆尚无合格样本。')}</article></div>
 <article id="artlist">${listHeader(name(mid),all.length?`${all.length} 条收录藏品 · ${active.length} 类`:NA,`<button class="primary" data-detail="cat">查看单馆详情 →</button>`)}
 ${tabs('cat',[['','全部类别'],...active.map(([k,n])=>[k,k+' '+n])],state.cat)}${cards(cardsHere)}</article>`)
}
function renderMuseum(){
 const list=filteredMuseums(),m=choose(list,state.mid),id=state.mid=m?.[M]||'',x=data(id),arr=samples(id),cat=cats(id);state.pending=false
 const pending=DB.collections.filter(z=>z[M]===id&&!valid(z))
 let rows=state.pending?pending:arr.filter(c=>!state.grade||valid(c)&&state.grade===c[G]);if(state.era)rows=rows.filter(c=>era(c)===state.era)
 let choices=[...new Set(rows.map(c=>c[C]).filter(Boolean))]
  if(!arr.some(c=>c[C]===state.cat)&&!state.era)state.cat=''
 if(state.cat)rows=rows.filter(z=>z[C]===state.cat)
 const note=()=>''
 panel('museum').innerHTML=head('四','单馆详情','通过档案认识博物馆，点击藏品开始对话。','sample')+filters(sel('mid','博物馆',options(list),id))+
 (!m?empty('—，请调整筛选。'):`<div class="twos"><article class="profile">${tag(m.省区+' · '+(m.城市||NA))} ${tag(m.馆级?m.馆级+'博物馆':NA)} ${note('馆级')}
 <h2>${esc(m[N])} ${note('馆名')}</h2>
 <p>${esc(m.简介||(arr.length?'本馆已收录的珍贵文物样本有'+arr.slice(0,3).map(c=>c[K]).join('、')+'。':'馆藏简介—。'))}</p>
 <p>馆址　${esc(m.馆址)}</p>${m.官网?'<p>'+extLink(m.官网,'博物馆官网 ↗')+'</p>':''}
 <p>${m.全馆藏品总量?'2024 年全馆藏品 '+fmt(+m.全馆藏品总量)+' 件（套）　':''}平台精选 ${arr.length} 条</p>
 <div class="actions"><button class="primary" data-goto="atlas">比较珍贵文物 →</button><button class="quiet" data-goto="timeline">类别对照 →</button></div></article>
 <article>${listHeader('珍贵文物总数','2024 年报 · 各等级数量与比例',rule('sample'))}<div class="total">${part(x,T)}</div>${gradeButtons(x,state.grade)}
 ${provenance(x)}
 <p>${reason(x)?(value(x,T)===0?'总数为 0，不计算占比。':''):'一级文物占 '+pct(value(x,GRADES[0]),value(x,T))}</p>
</article></div>
 <article id="artlist">${listHeader('馆藏选读','点击精选藏品，查看年代和故事。',rule('sample'))}${highlights(id,state.grade)}</article>`)


}


function renderAbout(){
 const block=(id,t,body)=>`<article class="rule-block" id="${id}"><h2>${esc(t)}</h2>${body}</article>`
 const source=(url,t)=>hostOf(url)?extLink(url,t)+(DB.config.链接提示[url]?' · '+esc(DB.config.链接提示[url]):''):'—'
 const selected=DB.museums.find(z=>z[M]===state.mid)||DB.museums[0]
 const missing=m=>{
 let r=data(m[M]),a=samples(m[M])
 return [...GRADES.filter(g=>value(r,g)===null).map(g=>g+'数量'),...['官网','馆址来源','全馆藏品总量','2023年参观人次','2024年参观人次','2025年参观人次'].filter(k=>!m[k]),...[[G,'等级'],['故事','故事'],['来源链接','介绍链接']].map(([k,t])=>{let n=a.filter(c=>!c[k]).length;return n?n+' 条缺'+t:''}).filter(Boolean)].join('、')||'—'
 }
 const linkrow=c=>`<tr id="ref-${c[B]}" class="rule-block"><td>${esc(c[K])}</td><td>${esc(c[G]||'—')}${c.等级链接?'<br>'+extLink(c.等级链接,'定级依据 ↗')+' · '+esc(c.等级依据):''}</td><td>${source(c.来源链接,c.来源类型||'原文')}</td><td>${esc(c.访问日期)}</td><td>${source(pics.get(c[B])?.来源,'图片出处')}</td></tr>`
 panel('about').innerHTML=head('五','数据来源','馆藏数字取自分级表，藏品故事取自精选明细，一级名录另列出处。')+
 block('quantity','图上的数字怎么算',`<p>馆藏数量来自全国博物馆年度报告信息系统 2024 年报，单位为件（套）。总数取年报的珍贵文物数，三级合计只用于校验。单馆统计范围有变化或缺少独立年报时，不计入比较。年报明确填零的馆保留零值。</p><p id="pie-rule">各等级数量除以珍贵文物总数得到占比。三级数量齐全、合计相符且总数大于零才计算比例。</p><p id="rich">每个藏品编号计一条，类别按平台统一名称去重。${items.length} 条收录记录中，${items.filter(valid).length} 条有明确等级。只在按等级筛选时排除没有等级的记录。若该等级没有精选记录，另列本馆不限等级的精选供浏览。样本不代表全馆数量。</p><p id="geo">河段仅比较有对应数据的馆。省区排名和设色要求该项在筛选范围内齐全。中位数取排序中间值，偶数取中间两项均值。地图按档案中的坐标、河段和省区定位。档案表没有单独的查询日期。底图来自 DataV，黄河线来自 ${source(DB.river.url,DB.river.source)}。</p>`)+
 block('sample','查看各馆出处',`${sel('mid','博物馆',options(DB.museums),selected[M])}
 <p>${esc(selected[N])}　${source(selected.官网,'官网')}　馆址来源　${esc(selected.馆址来源||'—')}</p>
 <p>2024 年分级数量　${source(data(selected[M]).来源链接,'查看出处')}　${data(selected[M]).来源链接?'查询日期　'+esc(data(selected[M]).访问日期):esc(data(selected[M]).备注)}</p><p>缺项　${esc(missing(selected))}</p>
 <div class="tablebox"><table><thead><tr><th>藏品</th><th>等级</th><th>介绍出处</th><th>查询日期</th><th>图片</th></tr></thead><tbody>${samples(selected[M]).map(linkrow).join('')}</tbody></table></div>`)+
 block('coverage','各馆缺项与分级来源',`<p>点馆名查看藏品出处。“—”表示此项没有记录。官网栏也包含没有独立官网的馆。</p><div class="tablebox"><table><thead><tr><th>博物馆</th><th>缺少的内容</th><th>分级出处</th><th>查询日期</th></tr></thead><tbody>${DB.museums.map(m=>`<tr><td><button class="quiet" data-refmid="${m[M]}">${esc(m[N])}</button></td><td>${esc(missing(m))}</td><td>${source(data(m[M]).来源链接,'查看原文')}</td><td>${data(m[M]).来源链接?esc(data(m[M]).访问日期):esc(data(m[M]).备注)}</td></tr>`).join('')}</tbody></table></div>`)
}


















const dialogues=new Map()
function talk(cid){
 const c=byCid.get(cid)
 if(!c)return
 const d=$('#talk'),p=pics.get(cid),m=byMid.get(c[M]),verified=valid(c),title=c[K]||NA,story=c.故事||''
 let chat=dialogues.get(cid)
 if(!chat){
  chat={messages:[],seen:new Set(),last:'',index:0};dialogues.set(cid,chat)
 }
 const lines=story.match(/[^。！？\n]+[。！？]?/g)||[]
 const ref=hostOf(c.故事来源),pieceLink=c.来源链接
 const voices=ref?(c.对话摘编||[]):[]
 const topics=[
 ['你在哪里出土的？',/出土|发现|挖到|出自|发掘|来自哪|哪儿找到|来历|流传|出身/,/出土|发掘|发现|征集|捐赠|采集|出自|购藏|传世/],
 ['你是做什么用的？',/用途|干嘛|何用|做什么|干什么|做啥|用来|用处|功能|怎么用|作用|象征|寓意/,/用作|用于|用途|盛酒|祭祀|礼器|酒器|兵器|象征|寓意|用具|使用|佩戴|盛放|供奉/],
 ['你有多大？',/尺寸|多大|多高|重量|多重|多长|多宽|直径|身高|多少斤/,/厘米|毫米|公分|千克|公斤|米高|通高|口径|重\d/],
 ['你是怎么做成的？',/工艺|制成|材料|制作|怎么做|材质|铸造|什么做的|怎么造|金属|质地/,/铸|烧制|釉|镶|嵌|工艺|雕|刻|塑|质地|制成|锤|鎏|绘制|材质/],
 ['身上的纹饰有什么特点？',/图案|样子|纹饰|形状|造型|长相|长什么|特点|外观|颜色|长得/,/纹|形|造型|姿|色|绘|装饰|图案|状|外观/],
 ['上面有铭文吗？',/铭文|刻.*字|文字|写.*什么|题字/,/铭文|题字|刻有|铸有|题记|款识|落款/]
 ]
 const place=()=>name(c[M])+' · '+m.馆址
 const era=()=>c.馆方标注的年代||c.统一年代分组
 const known=()=>verified?`我的档案等级为${c[G]}。`:'可以问问我的年代和收藏地。'
 const archive=()=>`我是${title}。${era()}${c[C]?'在这套资料里，我属于'+c[C]+'类。':''}`
 const readLine=()=>{
  let n=lines.findIndex((x,i)=>i>=chat.index&&!chat.seen.has(x))
  if(n===-1)n=lines.findIndex(x=>!chat.seen.has(x))
  if(n<0)return [story?'这份故事已经讲完了。你还可以问我所在的博物馆，或看看同馆其他藏品。':'档案里没有可追溯的故事。'+known()+'你可以点开资料原页继续查证。',story?c.故事来源:pieceLink]
  chat.seen.add(lines[n]);chat.index=n+1;return [lines[n],c.故事来源]
 }
 const reply=q=>{
  const find=regex=>lines.filter(s=>regex.test(s))
  if(/价格|市值|值多少|卖多少|市价|门票|几点|开放时间|预约|值钱|价值多少/.test(q))return ['我的藏品档案里没有这项资料，暂时无法回答。',pieceLink]
  let voice=voices.find(([key,words])=>key===q||words.split('|').some(word=>q.includes(word)))
  if(voice){chat.nextVoice=(voices.indexOf(voice)+1)%voices.length;return [voice[2],c.故事来源]}
  if(voices.length&&/^(接着|继续|再讲|还有呢|然后呢|后来呢|讲讲你的故事)/.test(q)){
    let idx=chat.nextVoice||0;chat.nextVoice=(idx+1)%voices.length
    return [voices[idx][2],c.故事来源]
  }
  if(/^(你好|嗨|您好|哈喽|hi|hello|在吗)[啊呀吗！!？?。.～~ ]*$/i.test(q))return ['你好！'+archive()+'想从哪里开始聊？',pieceLink]
  if(/^(谢谢|再见|拜拜|感谢)/.test(q))return ['谢谢你来看我。下次还可以聊聊同馆的其他文物。']
  if(/^(再说|继续|还有呢|然后呢|再讲|下一|后来呢|接着|那之后|还有什么|多说)/.test(q)&&q.length<12)return readLine()
  if(/等级|几级|定级|珍贵吗|什么级|一级|二级|三级|荣誉|镇馆|国宝/.test(q))return [known()+(c.荣誉称号?'资料还提到「'+c.荣誉称号+'」，称号与文物等级分别记录。':''),c.等级链接||pieceLink]
  if(/同馆|朋友|伙伴|其他文物|别的文物|同伴/.test(q)){
   let a=samples(c[M]).filter(y=>y[B]!==cid).sort((a,b)=>pics.has(b[B])-pics.has(a[B])).slice(0,3)
   return [a.length?'同馆还有这几件，点名字就可以和它们聊聊。':'目前没有收录更多同馆藏品。','',a.map(y=>y[B])]
  }
  if(/来源|资料|依据|出处|原文|证据|参考|怎么知道/.test(q))return [`我的档案编号是 ${cid}。${c.来源标题?'记录来自《'+c.来源标题+'》。':''}${c.查阅日期?'查阅日期为 '+c.查阅日期+'。':''}`,pieceLink||c.故事来源]
  if(/图片|照片|图源|拍摄/.test(q))return [p?`这张照片的署名是${p.署名||NA}。`:'我的实物照片—。',p?.来源]
  if(/馆藏|哪个馆|收藏|博物馆|在哪[里儿]?[？?。呀呢吗]*$|现藏|参观|地址|去看你|怎么去|哪里看|在哪里保|在哪里展|哪里展出/.test(q)&&!/出土|发掘|发现/.test(q))return [place()+'档案归属不代表正在展出。',m.档案来源链接||m.官网||pieceLink]
  if(/年代|朝代|时期|哪年|何时|时代|哪朝|多老|几岁|多少年|哪个朝|什么时候|多大年纪|年龄|诞生/.test(q)&&!/发掘|发现|出土/.test(q))return [era()+(lines[0]&&/西周|东周|西汉|东汉|新石器|春秋|北宋/.test(lines[0])?lines[0]:''),ref?c.故事来源:pieceLink]
  if(/类别|类型|哪一类|哪类|什么类/.test(q))return [c[C]?`我被归入${c[C]}类。`:'类别—。',pieceLink]
  if(/故事|经历|讲讲你|自我介绍|介绍一下你/.test(q))return readLine()
  if(/是谁|叫什么|你是什[么麽]$|名字|你是啥/.test(q)&&!/为什么|由来/.test(q))return [archive(),pieceLink]
  let result=[]
  for(const [,match,extract]of topics)if(match.test(q)){result=find(extract);break}
  if(!result.length){
   const clean=q.replace(/请问|一下|什么|为什么|怎么|可以|知道|介绍|告诉我|你们|这个|多少|哪里|哪个|关于|时候|[你我的是有个啊吗呢呀？！。，\\s?]/g,' ')
   const terms=clean.match(/[\u3400-\u9fff0-9]{2,}/g)||[]
   const keys=terms.flatMap(w=>[w,...Array.from(w.slice(1),(_,i)=>w.slice(i,i+2))])
   result=lines.filter(s=>keys.some(k=>s.includes(k)))
  }
  if(result.length){
   let line=result.find(s=>!chat.seen.has(s))||result[0]
   chat.seen.add(line)
   return [line,c.故事来源]
  }
  return ['这个问题在我的现有资料里没有明确答案。可以换个问法，或问问我的年代、等级和收藏地。',pieceLink]
 }
 d.dataset.cid=cid
 d.innerHTML=`<header><h2>与文物对话</h2><div class="chat-tools"><button type="button" class="erase">清空对话</button><button class="end" aria-label="关闭对话">×</button></div></header>
 <div class="conversation">
 <aside class="portrait">${p?`<button class="enlarge" aria-label="放大实物图">${photo(c)}<span>⤢</span></button>`:photo(c)}
 <div class="caption-info">${verified?tag(c[G]):''} ${tag(c[C]||NA)}<h2 id="talk-title">${esc(title)}</h2><p>${esc(c.馆方标注的年代||c.统一年代分组)}</p><button class="quiet" data-refmid="${c[M]}" data-cid="${cid}">数据来源 ↗</button>
 <button class="quiet" data-museum="${c[M]}">${esc(name(c[M]))} ↗</button>
 ${p?`<small>图源　${extLink(p.来源,p.署名||'原页')}</small>`:''}</div></aside>
 <div class="answers"><div class="chatmode"><i></i>馆藏档案问答 <small>离线 · 依据现有资料</small></div>

 <div class="log" aria-label="对话记录" role="log" aria-live="polite"></div>
 <div class="prompts"></div>
 <form class="composer"><input maxlength="200" autocomplete="off" placeholder="问问我，想了解什么？" aria-label="输入问题"><button type="submit">发送 ↑</button></form></div></div>`
 $('.prompts',d).insertAdjacentHTML('beforebegin', `<div class="xpLinks" title="仅保留所选条件，解除其余筛选"><button data-related="same">同馆藏品</button><button data-related="age" ${!c[C]||era(c)==='年代不详'?'disabled':''}>同代同类</button><button data-related="type" ${!c[C]?'disabled':''}>全流域同类</button></div>`)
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
  const more=lines.some(x=>!chat.seen.has(x))
  const a=[...new Set([...voices.map(x=>x[0]),...(more?[chat.seen.size?'接着讲讲':'讲讲你的故事']:[]),...topics.filter(([q,_,r])=>lines.some(l=>r.test(l))).map(x=>x[0]),'你来自哪个年代？',...(verified?['你是几级文物？']:[]),'你收藏在哪里？','同馆还有谁？','资料来源是什么？'])].filter(q=>q!==chat.last)
  const start=chat.batch||0
  suggest.innerHTML=a.concat(a).slice(start,start+Math.min(3,a.length)).map(q=>`<button>${esc(q)}</button>`).join('')+(a.length>3?`<button class="reroll" data-next="${(start+3)%a.length}">换一组 ↻</button>`:'')
  suggest.scrollLeft=0
 }
 function start(){
  log.replaceChildren()
  if(!chat.messages.length)add('你好，我是'+title+'。'+story,false,pieceLink)
  else chat.messages.forEach(bubble)
  prompts();log.scrollTop=0
 }
 let timer
 function ask(q){
  q=q.trim();if(!q||timer)return
  input.value='';chat.last=q;chat.batch=0;add(q,true)
  const wait=document.createElement('div');wait.className='typing';wait.innerHTML='<i></i><i></i><i></i>';log.append(wait);log.scrollTop=log.scrollHeight
  $('.composer button',d).disabled=true
  timer=setTimeout(()=>{
   timer=null;wait.remove()
   const [answer,url,more]=reply(q)
   add(answer,false,url,more);prompts();$('.composer button',d).disabled=false
  },reducedMotion.matches?5:420)
 }
 $('.composer',d).onsubmit=e=>{e.preventDefault();ask(input.value);input.focus()}
 suggest.onclick=e=>{if(e.target.dataset.next){chat.batch=Number(e.target.dataset.next);prompts()}else if(e.target.matches('button'))ask(e.target.textContent)}
 log.onclick=e=>{let id=e.target.dataset.peer;if(id&&!timer)talk(id)}
 $('.end',d).onclick=()=>d.close()
 $('.erase',d).onclick=()=>{if(!timer){chat.messages=[];chat.batch=0;chat.nextVoice=0;chat.index=0;chat.last='';chat.seen.clear();input.value='';start()}}
 d.onclose=()=>{clearTimeout(timer);if(timer&&chat.messages.at(-1)?.user)chat.messages.pop();timer=null}
 if(p)$('.enlarge',d).onclick=()=>{let canvas=$('#full-photo');canvas.innerHTML=photo(c)+'<button aria-label="收起图片">×</button>';canvas.onclick=()=>canvas.close();canvas.showModal()}
 d.dataset.pending=verified?'no':'yes';if(!d.open)d.showModal()
 start();d.scrollTop=0
 if(innerWidth>700)input.focus({preventScroll:true})
}

const rankBadge=n=>`<em class="place p${n}" aria-label="第${n}名">${String(n).padStart(2,'0')}</em>`
function shortcuts(mid,arr){
 const fave=arr.find(c=>pics.has(c[B]))||arr[0]
 return `<div class="cross">${fave?`<button class="featured" data-open-piece="${fave[B]}">${pics.has(fave[B])?photo(fave):'<span>✧</span>'}<span>${esc(fave[K])}<small>与文物对话 ↗</small></span></button>`:'<small>查看本馆资料</small>'}<button class="quiet" data-goto="map">地图定位</button><button class="quiet" data-goto="${state.section==='atlas'?'timeline':'atlas'}">${state.section==='atlas'?'类别对照':'等级排名'} →</button><button class="quiet" data-jump>馆藏选读 ↓</button></div>`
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
 function draw(ts){
  if(document.hidden)return
  if(!reducedMotion.matches)raf=requestAnimationFrame(draw)
  if(ts-prev<28&&ts>0)return
  prev=ts
  const t=ts*.001,cover=state.section==='home',mobile=W<740
  px+=(u-px)*.05;py+=(v-py)*.05
  ctx.clearRect(0,0,W,H)
  ctx.globalCompositeOperation='lighter'
  for(const [x,y,k,p]of stars){
   let sx=x*W+(px-.5)*k*24,sy=((y-t*.004*k+10000)%1)*H
   let a=(.46+.32*Math.cos(t*1.9+p))*k
   ctx.fillStyle=`rgba(161,207,255,${a})`
   ctx.beginPath();ctx.arc(sx,sy,.35+k*.8,0,Math.PI*2);ctx.fill()
   if(k>.95){ctx.fillRect(sx-3,sy-.4,6,.8);ctx.fillRect(sx-.4,sy-3,.8,6)}
  }
  const offset=cover?0:Math.min(270,scrollY)
  const base=cover?H*.82:(mobile?113:140)-offset
  const center=cover?.69:.63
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
   for(let j=0;j<strands;j++){
    ctx.beginPath()
    for(let i=0;i<=110;i++)ctx.lineTo(W*i/110,point(i/110,j/strands*2-1))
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
 btn.onclick=()=>{reducedMotion.override=!reducedMotion.matches;reset();reducedMotion.dispatchEvent(new Event('change'));syncRiverFlow();if(state.section==='map')updateMapOption(filteredMuseums());if(pieChart)pieChart.setOption({animation:!reducedMotion.matches})}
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
 resize();reset()
}
function captureRanks(){
 return new Map($$('.desk.active .barrow').map(el=>[el.dataset.select,[el.offsetTop,el.querySelector('b')?.style.width]]))
}
function reveal(oldView,previous){
 const root=$('.view.active')
 if(!root)return
 if(reducedMotion.matches)return
 const animate=(el,frames,duration=460,delay=0)=>el?.animate(frames,{duration,delay,easing:'cubic-bezier(.18,.75,.2,1)',fill:'backwards'})
 if(oldView!==state.section){
  animate(root,[{opacity:.32,transform:'translateY(14px)'},{opacity:1,transform:'translateY(0)'}])
 }
 $$('.barrow',root).forEach((row,i)=>{
  const old=previous.get(row.dataset.select)
  const delta=old?old[0]-row.offsetTop:0
  if(!old||Math.abs(delta)>1)animate(row,[{opacity:old?.72:0,transform:`translateY(${Math.min(230,Math.max(-230,delta||14))}px)`},{opacity:1,transform:'none'}],540,Math.min(i,10)*20)
  $$('i b',row).forEach((bar,j)=>{
   const last=bar.style.width
   if(!old||old[1]!==last||delta)animate(bar,[{width:!j&&old?.[1]||'0%'},{width:last}],680,Math.min(i,10)*23)
  })
 })
 $$('.art',root).slice(0,14).forEach((el,i)=>animate(el,[{opacity:0,transform:'translateY(22px) scale(.96)'},{opacity:1,transform:'none'}],470,i*42))
 animate($('.twos article:nth-child(2)',root),[{opacity:.45,transform:'translateX(12px)'},{opacity:1,transform:'none'}],400)
 $$('.metrics strong',root).forEach(e=>{
   const end=Number(e.textContent),start=performance.now()
   if(!Number.isFinite(end))return
   const count=t=>{let f=Math.min(1,Math.max(0,(t-start)/760));e.textContent=Math.round(end*(1-(1-f)**3));if(f<1&&e.isConnected)requestAnimationFrame(count)}
   requestAnimationFrame(count)
 })
}

function bindSearch(){
 let d=$('#finder'),q=$('#keywords')
 function find(){
  let t=q.value.trim().toLowerCase()
  const match=(...s)=>s.join(' ').toLowerCase().includes(t)
  let a=DB.museums.filter(m=>match(m[N],m.省区,m.城市,m[M]))
  let b=DB.collections.filter(c=>match(c[K],c[C],c[B],name(c[M]),c.统一年代分组,c[G]))
  $('.find-status').textContent=`全站 · ${a.length} 家馆，${b.length} 条藏品记录`
  $('.results').innerHTML=a.map(m=>`<button class="disclose" data-museum="${m[M]}">${esc(m[N])}<small>${esc(m.省区)} ↗</small></button>`).join('')+b.map(c=>`<button class="disclose" data-open-piece="${c[B]}"><span>${esc(c[K])}<small>${esc(name(c[M]))}</small></span>${valid(c)?tag(c[G]):''}</button>`).join('')||empty()
  $('.results').scrollTop=0
 }
 $('#find').onclick=()=>{q.value='';find();d.showModal();q.focus()}
 $('#close-find').onclick=()=>d.close()
 q.oninput=find
}
function chooseField(k,v){
 if(k==='pin'||(k==='cat'&&state.section==='timeline'&&state.timeMode&&!state.deep))return drill({[k]:v})
 if(k==='segment'||k==='level'||k==='province')return drill({[k]:v},state.section,{mid:'',pending:false,mapSel:''})
 if(k==='mid')Object.assign(state,{era:'',cat:'',grade:'',pending:false,mapSel:v})
 if(k==='atlasGrade'||k==='scope'){state.era='';state.grade='';state.cat=''}
 if(k==='pending'){v=v==='yes';state.era='';state.grade='';state.cat=''}
 if(k==='grade'){state.cat='';if(v)state.atlasGrade=v}
 state[k]=v;refresh()
 if(k==='mid'||k==='province'||k==='level'){
  const row=$('.desk.active .barrow.on,.desk.active .disclose.on')
  if(row&&row.parentElement.scrollHeight>row.parentElement.clientHeight)row.parentElement.scrollTop=row.offsetTop-row.parentElement.clientHeight/2
  writeHash()
 }
}
document.addEventListener('change',e=>{if(e.target.dataset.key)chooseField(e.target.dataset.key,e.target.value)})
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return
 const d=b.dataset,s=d.section||d.goto
 if(d.follow)return drill({pin:d.follow,grade:''},'timeline',{timeMode:'line',deep:'',relatedView:''})

 if('allpieces'in d){if(state.section==='atlas')state.atlasGrade=T;Object.assign(state,{grade:'',cat:'',era:''});refresh();focusList();return}
 if(d.refmid){$('#talk')?.close();go('about',{mid:d.refmid,rule:d.cid?'ref-'+d.cid:'sample'});return}

 if(s){
  if(s===state.section&&!(s==='timeline'&&state.deep)){window.scrollTo(0,0);return}
   return go(s,{atlasMode:'',timeMode:s==='timeline'&&d.goto?'':'line',deep:'',relatedView:'',axis:'',steps:'',pin:'',era:'',cat:'',grade:'',pending:false,mapSel:s==='map'&&state.section==='museum'?state.mid:''})
 }
 if('back'in d)return history.state?.depth?history.back():go('map')
 if(d.rule)return go('about',{rule:d.rule,deep:'',pin:''})
 
 if('tour'in d){playTour();return}
 if(d.select){
  const frozen=positions()
  const again=state.mid===d.select
  chooseField('mid',d.select);for(let q of ['.ledger','.richrows'])if($(q))$(q).scrollTop=frozen[q];writeHash()
  if(again)focusList()
  else if(innerWidth<951) $('.view.active .twos article:nth-child(2)').scrollIntoView({block:'start',behavior:reducedMotion.matches?'instant':'smooth'})
  return
 }
 if(d.compare){if(state.mid!==d.owner){state.second=state.mid;state.mid=d.owner};chooseField('cat',d.compare);focusList();return}
 if('jump'in d){focusList();return}
 if(d.field){chooseField(d.field,d.val);if(d.field==='sortBy'&&$('.richrows')){$('.richrows').scrollTop=0;writeHash()}if(d.field==='atlasGrade'&&$('.ledger')){$('.ledger').scrollTop=0;writeHash()}if(d.field==='cat')focusList();return}
 if('chart'in d){$('.desk.active .twos').scrollIntoView({block:'start'});return}
 if(d.slice)return slice(d.slice)
 if(d.detail){openMuseum(state.mid,d.detail==='grade'?{cat:state.cat,era:state.era,pending:state.scope==='all'&&!samples(state.mid).some(c=>state.atlasGrade===T||c[G]===state.atlasGrade),grade:state.atlasGrade===T?'':state.atlasGrade}:{cat:state.cat});focusList();return}
 if('swap'in d){let other=state.second;state.second=state.mid;chooseField('mid',other);return}
 if(d.pie||d.museum){
  let id=d.pie||d.museum
  let extra=filteredMuseums().some(m=>m[M]===id)?{}:{segment:'',level:'',province:''}
  let pending=$('#talk[open]')?.dataset.pending==='yes'
  $$('dialog[open]').forEach(o=>o.close())
  if(d.pie)go('atlas',{atlasMode:'',...extra,mid:id,deep:'',pin:'',cat:'',era:'',grade:''})
  else openMuseum(id,{...extra,pending})
  return
 }
 if(d.openPiece)talk(d.openPiece)
})
$('#reset-filter').dataset.reset=''
$('#pop-close').onclick=()=>selectMapMuseum(state.mapSel)
$('#pop-detail').onclick=()=>openMuseum(state.mapSel)
$('#to-atlas').onclick=$('#pop-atlas').onclick=()=>go('atlas',{atlasMode:'',mid:state.mapSel||state.mid})
addEventListener('resize',()=>pieChart?.resize())
const upperPiece=byCid.get('B0047')
const upperPhoto=pics.get('B0047')
const upperExplore=window.UpperExplore?.attach({
 piece:upperPiece&&{name:upperPiece[K],museum:name(upperPiece[M]),era:era(upperPiece)},
 photograph:upperPhoto&&{path:upperPhoto.路径,url:upperPhoto.来源},
 // These two local photos currently contain the same unavailable-image notice.
 finds:items.filter(c=>pics.has(c[B])&&c.故事&&!['B0065','B0066'].includes(c[B]))
  .map(c=>({id:c[B],name:c[K],photo:pics.get(c[B]).路径,segment:byMid.get(c[M])?.河段})),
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
// Analysis views: one lifecycle, shared museum and collection indexes.
const labCharts=new Map(), inkBlue='#83baff', amber='#ffd08a', mint='#68d5c8', pale='#c4d9f7'
let csvView=[],oldLegend='',compareCSV=[]
const eraOrder='史前 新石器时代 夏 商 周 秦 汉 三国 晋 南北朝 隋 唐 五代 辽 宋 西夏 金 元 明 清 近现代'.split(' ')
function period(c){
 let g=c.统一年代分组
 if(state.rawTime!=='yes'){
 if(g==='夏'&&/西夏/.test([c[K],c[N],c.故事,c.背后的故事].join('')))return '西夏'
 if(g==='周'&&/北周|周天和/.test(c.馆方标注的年代))return '南北朝'
 }
 return g||'年代不详'
}
const periods=()=>distinct(items.map(era)).sort((a,b)=>(eraOrder.indexOf(a)<0?99:eraOrder.indexOf(a))-(eraOrder.indexOf(b)<0?99:eraOrder.indexOf(b)))
const categories=distinct(items.map(x=>x[C])).sort((a,b)=>items.filter(x=>x[C]===b).length-items.filter(x=>x[C]===a).length)
const countBy=(a,f)=>{const o=new Map;for(let x of a){let v=f(x);if(v)o.set(v,(o.get(v)||0)+1)}return [...o].sort((a,b)=>b[1]-a[1])}
const money=(m,g=T)=>value(data(m[M]),g)
const belongs=(ms)=>ms.flatMap(m=>samples(m[M]))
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
 if(k==='muse'||k==='sample'){n=ms.length;v=k==='muse'?n:belongs(ms).length}
 if(splitMetric(k)){n=ok.length;v=n?(k==='ratio'?100*grades[0]/totals:totals):null}
 return {v,n,lost:ms.length-n,grades,totals,size:ms.length}
}
function choices(k,opts,cur=state[k]){
 return '<div class="uChoices">'+opts.map(([v,t])=>`<button data-u="${k}" data-v="${esc(v)}" aria-pressed="${v===cur}">${esc(t)}</button>`).join('')+'</div>'
}
const btn=(k,t,v='')=>`<button class="uBtn" data-u="${k}" data-v="${esc(v)}">${esc(t)}</button>`
const plot=(id,h=355,min=0)=>`<div class="uOverflow"><div id="${id}" class="uChart" style="height:${h}px;min-width:${min}px"></div></div>`
const exportBar=(id='',csv=true)=>`<div class="uActions">${id?btn('png','图表 PNG',id):''}${csv?btn('csv','导出 CSV'):''}${btn('link','复制分析链接')}</div>`
const block=(title,body,sub='')=>`<article class="uBlock"><h2>${title}</h2><p>${sub}</p>${body}</article>`
function chart(id,option,click){
 const el=$('#'+id);if(!el)return
 let instance=echarts.init(el)
 labCharts.set(id,instance)
 instance.setOption({color:[inkBlue,mint,amber],...chartMotion(),textStyle:{color:pale},aria:{enabled:true},
 tooltip:{confine:true,backgroundColor:'#091e3b',borderColor:'#396493',textStyle:{color:'#f0f6ff'}},...option})
 if(click)instance.on('click',click)
 const ro=new ResizeObserver(()=>{if(!instance.isDisposed()&&el.clientWidth)instance.resize()})
 ro.observe(el);instance.ro=ro
}
function disposeLabs(){for(const x of labCharts.values()){x.ro.disconnect();x.dispose()}labCharts.clear();csvView=[];compareCSV=[]}
const ax={axisLine:{lineStyle:{color:'#42638d'}},axisLabel:{color:pale,interval:0},axisTick:{show:false},splitLine:{show:false}}
const scaleAxis={...ax,type:'value',splitLine:{lineStyle:{color:'#8bbaff21',type:'dashed'}}}
function tip(formatter,trigger='item'){return {formatter,trigger,confine:true,backgroundColor:'#091e3b',borderColor:'#486d9a',textStyle:{color:'#edf6ff'}}}
function scopeTools(){
 return `<div class="toolbar uFilters">${sel('segment','河段',riverParts,state.segment,'全部河段')}${sel('province','省区',PROVINCES.filter(p=>!state.segment||partOf(p)===state.segment),state.province,'全部省区')}${sel('level','馆级',LEVELS,state.level,'全部馆级')}${sel('pin','博物馆',options(filteredMuseums()),state.pin,'全部馆') }${btn('resetScope','清空筛选')}</div>`
}
const grab=ks=>matchRows(keys().filter(k=>ks.includes(k)))
const breakdown=(label,rows,k)=>`<section class="uList"><h3>${label} · 条</h3>${countBy(rows,x=>field(x,k)).map(([v,n])=>`<button data-u="${k}" data-v="${esc(v)}" style="--pct:${n/rows.length*100}%" title="${esc(labelFor(k,v))} · ${n} 条，${pct(n,rows.length)}"><span>${esc(labelFor(k,v))}</span><b>${n}</b></button>`).join('')||'暂无数据'}</section>`
function metrics(rows,parent){
 return `<div class="uMetrics">${[['筛选结果',rows.length+' 条'],['占上一级',parent==null?'—':pct(rows.length,parent)],['占全部样本',pct(rows.length,items.length)],['博物馆',distinct(rows.map(c=>c[M])).length+' 家'],['省区',distinct(rows.map(c=>c.省区)).length+' 个'],['类别',distinct(rows.map(c=>c[C])).length+' 类']].map(([l,v])=>`<div>${l}<strong>${v}</strong></div>`).join('')}</div>`
}
function mapScale(list,regions,points){
 let mode=state.space,k=state.shade
 const agg=PROVINCES.map(p=>({p,...aggregate(list.filter(x=>x.省区===p),k)}))
 const values=agg.filter(x=>x.size&&x.n===x.size).map(x=>x.v),hi=Math.max(0,...values),lo=values.length?Math.min(...values):0
 if(mode==='shade')regions.forEach((r,i)=>{
 const x=agg[i],t=hi===lo?1:(x.v-lo)/(hi-lo)
 r.itemStyle.areaColor=!x.n||x.lost?'#485669':echarts.color.lerp(t,['#244575','#407bb0','#58bab8','#ffd591'])
 })
 const top=Math.max(1,...list.map(m=>money(m)??0))
 const bubbles=points.map(pt=>{
 let v=money(byMid.get(pt.mid))
 return {...pt,v,symbol:v==null?'diamond':v===0?'emptyCircle':'circle',symbolSize:v>0?54*Math.sqrt(v/top):9,itemStyle:{color:v==null?'#b8c7de':pt.mid===state.mapSel?'#fff4d9':'#ffc673',opacity:.74,borderWidth:1,borderColor:'#ffe8b6'}}
 }).sort((a,b)=>b.symbolSize-a.symbolSize)
 const key=$('.map-key');oldLegend ||= key.innerHTML
 key.innerHTML=mode==='shade'?`${num(lo)} <i class="uRamp"></i> ${num(hi,unit(k))} · 灰色为资料不全或未选入`:mode==='bubble'?`● 面积 ∝ 珍贵文物数　○ 0　◆ 暂无数据`:oldLegend
 $('.map-note').textContent=mode==='bubble'?'相邻气泡错位避让，细线指向馆址。点击查看馆档。':mode==='shade'?'仅统计平台入选馆 · 悬停看有效馆数，点省区筛选':'点选标记查看博物馆。'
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
function atlasGroups(){
 const river=state.atlasMode==='river',k=state.stat,ms=filteredMuseums()
 const keys=river?['median','avg','ratio']:['sum','one','two','three','median']
 const groups=(river?riverParts:PROVINCES).map(p=>{
 const list=ms.filter(m=>(river?m.河段:m.省区)===p)
 return {p,list,...aggregate(list,k)}
 }).filter(x=>x.size)
 const ok=groups.filter(x=>x.n&&(river||!x.lost)),rest=groups.filter(x=>!ok.includes(x))
 if(!river)ok.sort((a,b)=>b.v-a.v)
 const ratio=k==='ratio',label=ratio?'等级构成':ranges[k],mark=k==='avg'?'平均值':'中位数'
 const note=river?(ratio?'仅汇总三个等级齐全、合计等于正数总量的馆。各等级件数之和除以这些馆的珍贵文物总数。':'每个蓝点代表一家馆，点击可看馆藏。金色菱形标出'+mark+'。'+(k==='avg'?'用有效总数之和除以有效馆数。':'按数量排序取中间位置，偶数取中间两项平均。')):'仅比较当前筛选中该项数据齐全的省区。缺项的省区可单独查看，不纳入排序。'
 const chip=x=>btn('region',x.p+' · '+x.n+' / '+x.size+' 家'+(x.lost?'（缺 '+x.lost+' 家）':''),x.p)
 const active=ok.reduce((n,x)=>n+x.n,0)
 const summary=!river&&ok.length?"按所选指标从高到低排列，点击条形查看各馆。":ok.length?ok.map(x=>x.p+' '+(ratio?'一级占 '+num(x.v,'%'):num(x.v,' 件（套）'))).join('　·　'):'当前范围没有可比较的馆，请放宽筛选。'
 panel('atlas').innerHTML=head('二','文化版图','2024 年报 · 仅统计入选馆。点击地区查看馆名和数量。','quantity')+filters(sel('stat','比较方式',keys.map(v=>[v,ranges[v]]),k))+
 block((river?'沿河三段':'沿黄省区')+' · '+label+(ratio?'（%）':'（件套）'),`<div class="uBrief">${summary}</div><p>入选 ${ms.length} 家 · 参与比较 ${active} 家 · 缺项或不适用 ${groups.reduce((s,x)=>s+x.lost,0)} 家${rest.some(x=>x.n)?" · 同省资料不齐另列 "+rest.reduce((s,x)=>s+x.n,0)+" 家":""}</p>`+(ok.length?plot('aggPlot',river?365:Math.max(245,ok.length*50+94),river?560:415):'')+'<div class="uActions">'+ok.map(chip).join('')+'</div>'+(rest.length?'<p>资料不足，单独查看</p><div class="uActions">'+rest.map(chip).join('')+'</div>':''),note)
 csvView=groups.map(x=>({年度:2024,范围:x.p,指标:ratio?'一级占比':label,数值:ok.includes(x)?x.v:null,单位:ratio?'%':'件（套）',有效馆:x.n,缺失或不适用:x.lost,参与比较:ok.includes(x)?'是':'否',...(ratio?Object.fromEntries(GRADES.map((g,i)=>[g,x.grades[i]])):{} )}))
 if(!ok.length)return
 const category={...ax,type:'category',data:ok.map(x=>x.p),inverse:true}
 const option={grid:{left:76,right:88,top:50,bottom:42},legend:{textStyle:{color:pale},selectedMode:false},xAxis:{...scaleAxis,min:0,max:ratio?100:undefined,axisLabel:{color:pale,hideOverlap:true}},yAxis:category}
 if(river&&!ratio){
 const dots=ok.flatMap((x,i)=>x.list.filter(m=>money(m)!=null).sort((a,b)=>money(a)-money(b)).map((m,j)=>({value:[money(m),i],mid:m[M],symbolOffset:[0,((j%5)-2)*9]})))
 chart('aggPlot',{...option,tooltip:tip(p=>esc(p.data.mid?name(p.data.mid):ok[p.value[1]].p+' '+mark)+'<br>'+num(p.value[0],' 件（套）')),series:[{type:'scatter',name:'入选馆',symbolSize:11,data:dots,itemStyle:{color:inkBlue,opacity:.87}},{type:'scatter',name:mark,symbol:'diamond',symbolSize:19,data:ok.map((x,i)=>[x.v,i]),itemStyle:{color:amber,opacity:1},label:{show:true,position:'top',distance:17,color:amber,formatter:p=>num(p.value[0])}}]},p=>p.data.mid?openMuseum(p.data.mid):act('region',ok[p.value[1]].p))
 }else{
 chart('aggPlot',{...option,tooltip:tip(p=>ok[p.dataIndex].p+' · '+ok[p.dataIndex].n+' 家<br>'+p.seriesName+' '+num(p.value,ratio?'%':' 件（套）')+(ratio?' · '+num(ok[p.dataIndex].grades[p.seriesIndex],' 件（套）'):'')),series:(ratio?GRADES:[label]).map((g,i)=>({name:g,type:'bar',stack:'total',barMaxWidth:ratio?36:18,data:ok.map(x=>ratio?100*x.grades[i]/x.totals:x.v),itemStyle:{borderRadius:ratio?0:8},label:{show:true,color:ratio?'#09203d':pale,position:ratio?'inside':'right',formatter:p=>ratio&&p.value<8?'':num(p.value,ratio?'%':'')}}))},p=>act('region',ok[p.dataIndex].p))
 }
}

















function chronology(){
 const heat=state.timeMode==='heat',es=periods(),cs=categories
 const pool=grab(['segment','province','level','pin',...(heat?[]:['cat'])])
 const rows=pool.filter(c=>(!state.era||era(c)===state.era)&&(!state.cat||c[C]===state.cat))
 csvView=rows
 const nodes=es.map(e=>{const a=pool.filter(c=>era(c)===e);return {e,n:a.length,ms:distinct(a.map(c=>c[M])).length,primary:countBy(a,c=>c[C])[0]?.[0],rep:(a.find(c=>pics.has(c[B]))||a[0])?.[K]}})
 const peak=Math.max(...nodes.map(x=>x.n),1)
 const stepper=btn('prev','← 上一时期')+btn('era','全部年代')+btn('next','下一时期 →')
 const path=keys().length?pathBar(keys(),true):''
 const time=`<div class="uLine">${nodes.map(x=>`<button data-u="era" data-v="${esc(x.e)}" aria-pressed="${state.era===x.e}" title="${esc([x.e,x.n+' 条',x.ms+' 家馆',x.primary,x.rep].filter(Boolean).join(' · '))}"><small>${x.n} 条</small><i style="height:12px"></i><b>${esc(x.e)}</b><small>${x.ms} 家馆</small><span>${esc(x.primary||'—')}</span><span>${esc(x.rep||'—')}</span></button>`).join('')}</div>`
 const filtersTime=`<div class="uActions">${heat?choices('heatScale',[['count','样本数量'],['share','行内占比']]):stepper+sel('cat','类别',cs,state.cat,'全部类别')}</div>`
 let reps=rows.filter(c=>pics.has(c[B])).slice(0,3)
 if(!reps.length)reps=rows.slice(0,3)
 panel('timeline').innerHTML=head('三','文化脉络','选一个年代和类别，看看不同博物馆收藏的器物在造型、纹饰与用途上有何不同。','rich')+scopeTools()+path+
 block(heat?'年代与类别 · '+(state.heatScale==='share'?'行内占比':'收录条数'):'沿河拾光 · '+esc(state.era||'全部年代'),filtersTime+(heat?plot('gridTime',Math.max(525,cs.length*30+126),Math.max(es.length*44+155,820)):time)+
 `<p>${heat?'点击交叉格查找藏品。深蓝为当前收录 0 条，灰色表示整类无记录。占比按该行已收录总数计算。':'左右滑动选择年代。并存时期按起始时间排列，间距不表示时长。条数仅说明可浏览的藏品数量。'}</p><div class="uActions">${btn('matrix',heat?'收起，返回时间轴':'按年代和类别找文物 ＋')}</div>`,'仅展示平台精选 · '+pool.length+' 条')+
''+
 (rows.length?`<div class="uReps"><h2>代表藏品</h2>${cards(reps)}</div><details class="catalog"><summary>按类别或收藏馆继续筛选</summary><div class="uGrid">${breakdown('类别',rows,'cat')}${breakdown('收藏馆',rows,'pin')}</div></details>`:empty('没有匹配记录，试试清除类别或放宽地区。')+btn('resetScope','查看全部'))+
 block('藏品明细 · '+rows.length+' 条',`<div class="uTable">${rows.map(c=>`<button data-open-piece="${c[B]}"><b>${esc(c[K])}</b><span>${esc(era(c))}</span><span>${esc(c[C])}</span><span>${esc(c[N])} ↗</span></button>`).join('')}</div>`,esc([state.era,state.cat].filter(Boolean).join(' · ')))
 if(!heat){
 let a=$('.uLine [aria-pressed=true]');if(a)a.parentElement.scrollLeft=a.offsetLeft-a.parentElement.clientWidth/2+65
 return
 }
 let share=state.heatScale==='share',cells=[],max=0
 cs.forEach((c,y)=>{
 let bag=pool.filter(x=>x[C]===c),freq=new Map(countBy(bag,era))
 es.forEach((e,x)=>{
 let n=freq.get(e)||0,ratio=bag.length?n*100/bag.length:null,v=share?ratio:n
 max=Math.max(max,v||0)
 cells.push({value:[x,y,v??0,n,bag.length],itemStyle:{borderColor:e===state.era&&c===state.cat?amber:'#0d213f',borderWidth:e===state.era&&c===state.cat?3:1}})
 })})
 for(let t of cells){const v=t.value[2];t.itemStyle.color=!t.value[4]?'#394457':!v?'#122e50':echarts.color.lerp(Math.log1p(v)/Math.log1p(max),['#245791','#4994c8','#65cec3','#ffdb91']);t.label={color:v>max*.32?'#071b39':'#e5f5ff'}}
 chart('gridTime',{grid:{top:55,left:124,right:18,bottom:100},graphic:[{type:'text',left:124,top:12,style:{text:'少    ░  ▒  ▓    多     ·     最大 '+num(max,share?'%':' 条')+'     |     灰色为无样本',fill:pale,font:'13px sans-serif'}}],
 xAxis:{...ax,type:'category',data:es,axisLabel:{...ax.axisLabel,rotate:36}},yAxis:{...ax,type:'category',data:cs,inverse:true},
 dataZoom:[{type:'slider',xAxisIndex:0,height:18,bottom:12,showDataShadow:false,textStyle:{color:pale},filterMode:'none'}],
 tooltip:tip(p=>{let [x,y,v,n,t]=p.value;return es[x]+' · '+esc(cs[y])+'<br>'+(!t?'暂无数据':n+' / '+t+' 条　'+pct(n,t))}),
 series:[{name:'样本交叉分布',type:'heatmap',data:cells,emphasis:{itemStyle:{borderColor:amber,borderWidth:2}},label:{show:true,fontSize:11,formatter:p=>!p.value[4]?'–':p.value[3]?(share?Math.round(p.value[2])+'%':p.value[3]):''}}],visualMap:{show:false,dimension:2,min:0,max:max||1,inRange:{color:['#173453','#ffd78d']},seriesIndex:0}},p=>{
 const [x,y]=p.value
 drill({era:es[x],cat:cs[y]},'timeline',{axis:'pin'})
 $('.uMetrics')?.scrollIntoView({block:'center',behavior:reducedMotion.matches?'instant':'smooth'})
 })
}
function pairs(){
 const A=state.mid,D=state.second
 if(!D||!byMid.has(A)||A===D)return
 const ids=[A,D],sets=ids.map(id=>cats(id).map(t=>t[0])),union=distinct(sets.flat()),both=sets[0].filter(v=>sets[1].includes(v)),similar=union.length?100*both.length/union.length:null
 const labels=ids.map(name),colors=[inkBlue,amber]
 const nums=ids.map(id=>{let x=data(id);return [value(x,T),...GRADES.map(g=>value(x,g)),reason(x)?null:100*value(x,GRADES[0])/value(x,T),samples(id).length,cats(id).length]})
 const names=[T,...GRADES,'一级文物占比','收录藏品','收录类别']
 const units=['件（套）','件（套）','件（套）','件（套）','%','条','类']
 const metricRows=names.map((l,i)=>[l,nums[0][i],nums[1][i],units[i]])
 const partition=(vs,fn)=>vs.map(v=>[v,...ids.map(id=>samples(id).filter(c=>fn(c)===v).length),'条']).filter(r=>r[1]+r[2])
 const catRows=partition(union,c=>c[C]),eraRows=partition(periods(),era)
 compareCSV=[...metricRows,...catRows,...eraRows,['类别相似度',similar,similar,'%'],['共同类别',both.length,both.length,'类'],['独有类别',sets[0].length-both.length,sets[1].length-both.length,'类']].map(([l,a,b,u])=>({指标:l,[labels[0]]:a,[labels[1]]:b,单位:u}))
 let tab=state.butter,rows=tab==='cats'?catRows:tab==='eras'?eraRows:metricRows.slice(0,5)
 const tracks=rows.map(([l,a,b,u],i)=>{
 let max=tab==='basic'?(u==='%'?100:Math.max(1,...rows.filter(x=>x[3]===u).flatMap(x=>x.slice(1,3)))):Math.max(1,...rows.flatMap(x=>x.slice(1,3)))
 const side=(v,j)=>`<button data-u="wing" data-v="${i},${j}" ${v==null?'disabled':''} title="${esc(labels[j]+' · '+l+' '+num(v,u))}" style="--bar:${100*v/max}%;--col:${colors[j]}">${num(v,u)}</button>`
 return `<div class="uWing">${side(a,0)}<span>${esc(l)}</span>${side(b,1)}</div>`
 }).join('')
 $('#artlist').insertAdjacentHTML('beforebegin',block('两馆对照',`<div class="uBrief">共同 ${both.length} 类 ／ 并集 ${union.length} 类　·　左侧独有 ${sets[0].length-both.length} 类　·　右侧独有 ${sets[1].length-both.length} 类</div>
 <div class="uActions">${choices('butter',[['basic','指标对照'],['cats','类别构成'],['eras','年代分布']])}${btn('pairExport','导出两馆对照')}</div>
 <div class="uNames"><span>${esc(labels[0])}</span><span>${esc(labels[1])}</span></div>
 ${tracks}<p>同单位共用刻度，百分比满幅为 100%。精选类别重合度 ${num(similar,'%')}，以共同类别数除以并集类别数。点击两侧数值查看对应范围。${Math.min(...nums.map(a=>a[5]))<20?'至少一馆收录不足 20 条，少量样本容易影响相似度。':''}</p>`,'两侧依次为 '+ids.map(id=>samples(id).length+' 条样本 · '+cats(id).slice(0,2).map(t=>t[0]).join('、')).join('　/　')))
 $$('.uWing button').forEach(b=>b.onclick=()=>{
 let [i,j]=b.dataset.v.split(',').map(Number),l=rows[i][0]
 if(tab==='basic'&&i<5)return go('atlas',{atlasMode:'',mid:ids[j],atlasGrade:i===0?T:i===4?GRADES[0]:GRADES[i-1],grade:'',cat:'',era:''})
 drill({...clean(),pin:ids[j],...(tab==='cats'?{cat:l}:tab==='eras'?{era:l}:{})},'timeline',{deep:'1',relatedView:'',steps:tab==='cats'?'pin,cat':tab==='eras'?'pin,era':'pin'})
 })
}

function quality(){
 const ms=DB.museums,n=ms.length,archive=m=>[m[N],m.省区,m.河段,m.馆级,m.馆址,m.官网,m.简介].every(Boolean)&&located(m)&&m.馆级复核==='已核实'
 const entries=Object.values(DB.register).flat(),formal=entries.filter(t=>!t[9])
 panel('about').insertAdjacentHTML('beforeend',block('分级名录与精选藏品','<p>'+GRADES.map(g=>g+' '+fmt(formal.filter(t=>t[8]===g).length)+' 条').join('　·　')+'</p><p>名录以馆号和原始编号或页行定位。另列 '+(entries.length-formal.length)+' 条补充线索，未计入正式名录。名录和精选可能重叠，都不能代替年报总数。时间轴只展示精选藏品，按所属年代排列，西夏单列，北周归南北朝。</p>',fmt(formal.length)+' 条名录记录'))

 let rows=[['档案完整',ms.filter(archive).length,n],['年报可比较',ms.filter(m=>money(m)!=null).length,n],['可计算等级占比',ms.filter(m=>!reason(data(m[M]))).length,n],['有效等级标注',items.filter(valid).length,items.length],['配有图片',items.filter(c=>pics.has(c[B])).length,items.length],['收录故事',items.filter(c=>c.故事?.trim()).length,items.length]]
 const excluded=ms.filter(m=>money(m)==null)
 const desc=ms.map(m=>({博物馆:m[N],档案完整:archive(m)?'是':'否',分级可计算:reason(data(m[M]))?'否':'是',样本:samples(m[M]).length,标注等级:samples(m[M]).filter(valid).length,有图:samples(m[M]).filter(c=>pics.has(c[B])).length,故事:samples(m[M]).filter(c=>c.故事?.trim()).length}))
 csvView=desc
 $('.heading',panel('about')).insertAdjacentHTML('afterend',block('资料完整度',`<div class="uGrid"><div>${rows.map(([l,v,t])=>`<div class="uProgress" title="${l} · ${v} / ${t}">${l}<b>${v} / ${t}　${pct(v,t)}</b><i style="--pct:${v/t*100}%"></i></div>`).join('')}</div>
 <div class="uNotes">馆藏数量与占比均以 2024 年报为准。以下馆保留档案和精选，不参加同期比较。<br>${excluded.map(m=>esc(m[N])+' · '+esc(data(m[M]).备注)).join('<br>')}<br>档案检查馆名、省区、馆级、河段、地址、坐标、官网和简介。图片按藏品编号匹配，故事按非空正文统计。</div></div>
 <div class="uGrid">${breakdown('省区样本',items,'province')}${breakdown('河段样本',items,'segment')}</div><p>分析年代结合名称、故事及原年代，把本批西夏记录从“夏”移至宋金之间，北周天和年间并入南北朝。可切回原表分组。旧字段与原表保持一致。</p>`,'全站数据 · 点击省区或河段查看对应样本'))
}
function mountLab(){
 const s=state.section,p=panel(s)
 if(s==='home')return
 let anchor=$('.heading',p),id=''
 if(s==='map'){
 const r=$('#mapRoute')
 r.insertAdjacentHTML('beforeend',`<div class="uMap">${choices('space',[['','博物馆分布'],['bubble','馆藏规模'],['shade','省区对比']])}${state.space==='shade'?'入选馆珍贵文物中位数':''}${rule('quantity')}${exportBar('map')}</div><p class="uScope" id="uScope"></p>`)
 mapInfo()
 return
 }
 if(s==='atlas'){
 anchor.insertAdjacentHTML('afterend',choices('atlasMode',[['','博物馆排名'],['river','上中下游对比'],['province','九省区对比']]))
 id=state.atlasMode?($('#aggPlot')?'aggPlot':''):$('#pie')?'pie':''
 if(!state.atlasMode){
 csvView=filteredMuseums().map(m=>({年度:2024,单位:"件（套）",馆名:m[N],指标:state.atlasGrade,件数:money(m,state.atlasGrade)})).sort((a,b)=>(b.件数??-1)-(a.件数??-1))
 const a=csvView.filter(r=>r.件数!=null)
 if(a.length)$('.hints',p)?.insertAdjacentHTML('beforeend',`<div class="uScope">最高 ${esc(a[0].馆名)} ${fmt(a[0].件数)} · 最低 ${esc(a.at(-1).馆名)} ${fmt(a.at(-1).件数)} · 相差 ${fmt(a[0].件数-a.at(-1).件数)} 件（套）</div>`)
 }
 }
 if(s==='timeline'){
 const mode=state.deep?'deep':state.timeMode
 $('.wayModes',p).innerHTML=choices('timeMode',[['line','文明时间轴'],['','两馆对照']],mode)+btn('resetScope','恢复全部')
 if(state.deep){
 let order=keys(),a=matchRows(order);csvView=a
 $('.explorer',p).insertAdjacentHTML('beforebegin',metrics(a,order.length?matchRows(order.slice(0,-1)).length:null)+(!a.length?`<div class="uBrief">建议放宽条件　${order.filter(k=>matchRows(order.filter(x=>x!==k)).length).map(k=>`<button class="uBtn" data-drop="${k}">移除${axes[k]}</button>`).join('')}${btn('resetScope','清除全部')}</div>`:''))
 if(tree)id='xptree'
 }else if(!mode){pairs();csvView=samples(state.mid).filter(c=>!state.cat||state.cat===c[C])}
 else if(mode==='heat')id='gridTime'
 }
 if(s==='about'){quality();const dest=$('#sample',p);if(dest)dest.insertAdjacentHTML('beforeend',library(byMid.has(state.mid)?state.mid:DB.museums[0][M],''))}
 if(s==='museum')csvView=samples(state.mid).filter(c=>(!state.grade||!samples(state.mid).some(z=>valid(z)&&z[G]===state.grade)||valid(c)&&c[G]===state.grade)&&(!state.era||era(c)===state.era)&&(!state.cat||c[C]===state.cat))
 $('.actions',anchor)?.insertAdjacentHTML('beforeend',exportBar(id))
}
function mapInfo(){
 let ms=filteredMuseums(),k=state.space==='shade'?state.shade:'sum',x=aggregate(ms,k)
 let el=$('#uScope')
 if(el)el.textContent=`2024 年报 · 入选馆  ${ms.length} 家　${ranges[k]} ${num(x.v,unit(k))}　有效 ${x.n} 家 · 缺失或不适用 ${x.lost} 家。仅代表选中馆。`
 if(el&&state.space==='shade')el.textContent='2024 年报 · 按省区比较当前入选馆。将各馆数量从小到大排列，取中间值。仅为资料齐全的省区上色，颜色由蓝到金表示由少到多。'

 csvView=state.space==='shade'?PROVINCES.map(p=>{let a=aggregate(ms.filter(m=>m.省区===p),k);return {省区:p,指标:ranges[k],结果:a.lost?null:a.v,有效:a.n,缺失:a.lost}}).filter(r=>r.有效+r.缺失):ms.map(m=>({馆名:m[N],省区:m.省区,河段:m.河段,馆级:m.馆级,...Object.fromEntries(measures.map(g=>[g,money(m,g)]))}))
}
function saveCsv(rows){
 if(!rows.length)return message('当前没有可导出的数据')
 const keys=distinct(rows.flatMap(x=>Object.keys(x))),quote=v=>'"'+String(v??'').replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"'
 let url=URL.createObjectURL(new Blob(['\ufeff',[keys,...rows.map(x=>keys.map(k=>x[k]))].map(r=>r.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 download(url,'csv');setTimeout(()=>URL.revokeObjectURL(url),5000)
}
function download(url,ext){let a=document.createElement('a');a.download='河出图-'+SECTION_NAMES[state.section]+'.'+ext;a.href=url;a.click()}
function message(t){let el=document.createElement('span');el.className='uMsg';el.innerText=t;el.role='status';document.body.append(el);setTimeout(()=>el.remove(),2900)}
async function act(k,v){
 if(k==='wing')return
 if(k==='matrix'){const y=scrollY;go('timeline',{timeMode:state.timeMode==='heat'?'line':'heat'});scrollTo(0,y);return}

 if(k==='csv'||k==='pairExport')return saveCsv(k==='csv'?csvView:compareCSV)
 if(k==='png'){
 const c=echarts.getInstanceByDom($('#'+v));if(!c)return
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 const image=c.renderToCanvas({pixelRatio:2,backgroundColor:'#0c203e'})
 const title=(['map','pie','aggPlot'].includes(v)?'2024 年报 · ':'')+({map:({shade:'省区设色 · '+ranges[state.shade],bubble:'馆藏规模 · 珍贵文物数（件套）'})[state.space]||'博物馆分布',pie:name(state.mid)+' · 珍贵文物等级构成',aggPlot:(state.atlasMode==='province'?'省区':'河段')+' · '+ranges[state.stat]+'（'+unit(state.stat)+'）',gridTime:'年代 × 类别 · '+(state.heatScale==='share'?'行内占比':'样本条数'),xptree:'收录样本 · 类别构成'})[v]
 canvas.width=Math.max(image.width,1100);canvas.height=image.height+172
 ctx.fillStyle='#0c203e';ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.fillStyle='#ffdaa1';ctx.font='bold 36px serif';ctx.fillText('河出图   /   '+title,38,56,canvas.width-76)
 ctx.font='24px sans-serif';ctx.fillStyle='#bfd8ff';ctx.fillText(keys().map(k=>labelFor(k,state[k])).join(' · ')||'全流域 · 平台收录范围',38,101,canvas.width-76)
 ctx.drawImage(image,(canvas.width-image.width)/2,121)
 ctx.fillText(v==='pie'?GRADES.map(g=>g+' '+part(data(state.mid),g)).join('   '):v==='map'?$('.map-key').textContent+'  '+$('#uScope').textContent:'河出图 · 平台收录数据，详见数据来源',38,canvas.height-18,canvas.width-76)
 return download(canvas.toDataURL('image/png'),'png')
 }
 if(k==='link'){
 writeHash()
 try{await navigator.clipboard.writeText(location.href);message(location.protocol==='file:'?'已复制本机路径，跨设备分享需部署后复制':'已复制当前分析链接')}
 catch{prompt('复制当前分析链接',location.href)}return
 }
 if(k==='region'){
 const key=state.atlasMode==='river'?'segment':'province'
 return drill({[key]:v,grade:'',era:'',cat:'',pin:''},'atlas',{atlasMode:'',mid:'',atlasGrade:({one:GRADES[0],two:GRADES[1],three:GRADES[2]})[state.stat]||T})
 }
 if(k==='timeMode')return go('timeline',{deep:v==='deep'?'1':'',timeMode:v==='deep'?'':v,axis:'',pin:'',era:'',grade:'',cat:'',steps:'',relatedView:''})
 if(k==='resetScope')return go(state.section,{...clean(),steps:'',mid:'',mapSel:'',axis:'',relatedView:'',second:''})
 if(k==='prev'||k==='next'){let a=periods(),i=a.indexOf(state.era);v=a[(i<0?k==='prev'?a.length-1:0:(i+(k==='prev'?-1:1)+a.length)%a.length)];k='era'}
 if(dims.includes(k)){
 if(state.section==='timeline'&&state.timeMode&&!state.deep){
 const y=window.scrollY;drill({[k]:v});window.scrollTo(0,y);return
 }
 if(state.section==='about')return go('timeline',{...clean(),deep:'1',relatedView:'',[k]:v,steps:k})
 return drill({[k]:v})
 }
 if(k==='atlasMode'){pauseTour();return go('atlas',{atlasMode:v,stat:v==='province'?'sum':'median',mid:'',grade:'',cat:'',era:'',pin:''})}
 if(k==='rawTime'){state.rawTime=v;state.era='';return refresh()}
 if(['space','heatScale','butter'].includes(k)){state[k]=v;refresh()}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-u]');if(b)act(b.dataset.u,b.dataset.v)})

window.addEventListener('hashchange',()=>{
 const q=new URLSearchParams(location.hash.slice(1))
 if(!Object.hasOwn(SECTION_NAMES,q.get('section')))return
 if(Object.keys(initial).some(k=>String(state[k]||'')!==String(q.get(k)||'')))location.reload()
})
const params=new URLSearchParams(location.hash.slice(1))
for(let k of Object.keys(state))if(params.has(k))state[k]=params.get(k)
state.pending=state.pending==='true'
if(!Object.hasOwn(SECTION_NAMES,state.section))state.section='home'
if(!PROVINCES.includes(state.province))state.province='';if(!LEVELS.includes(state.level))state.level='';if(!GRADES.includes(state.grade))state.grade=''
if(!measures.includes(state.atlasGrade))state.atlasGrade=GRADES[0]
if(state.sortBy!=='samples')state.sortBy='cats'
for(const [k,v] of Object.entries({space:['','bubble','shade'],atlasMode:['','river','province'],timeMode:['','line','heat'],butter:['basic','cats','eras'],stat:Object.keys(ranges),shade:['median'],heatScale:['count','share'],segment:['',...riverParts],pin:['',...byMid.keys()],mid:['',...byMid.keys()],second:['',...byMid.keys()],mapSel:['',...byMid.keys()],era:['',...periods()],cat:['',...categories]}))if(!v.includes(state[k]))state[k]=initial[k]
tools();selectSlide(0);riverSky();render()
if(state.section==='about'&&state.rule)scrollToRule(state.rule)
}).catch(e=>{console.error(e);let p=document.createElement('p');p.textContent='数据加载失败，请检查 JSON 或运行启动.bat。'+e.message;document.querySelector('main').replaceChildren(p)})