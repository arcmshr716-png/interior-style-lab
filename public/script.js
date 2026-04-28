const TYPE_CONFIG = {
  NEST:  { emoji: '🌿', name: 'ナチュラル＆オーガニック', colors: ['#A7F3D0','#34D399','#059669'] },
  EDGE:  { emoji: '⚡', name: 'モダン＆ミニマリスト',    colors: ['#BFDBFE','#60A5FA','#2563EB'] },
  SOUL:  { emoji: '🏛️', name: 'クラシック＆エレガント',  colors: ['#FDE68A','#FBBF24','#D97706'] },
  BOLD:  { emoji: '🎨', name: 'マキシマリスト＆カラフル', colors: ['#FECACA','#F87171','#DC2626'] },
  LOFT:  { emoji: '🔧', name: 'インダストリアル＆クリエイティブ', colors: ['#E5E7EB','#9CA3AF','#4B5563'] },
  FLOW:  { emoji: '🌊', name: 'コースタル＆リラックス',  colors: ['#A5F3FC','#22D3EE','#0891B2'] },
  CRAFT: { emoji: '🧶', name: 'ボヘミアン＆エクレクティック', colors: ['#FDE68A','#D97706','#92400E'] },
  ZEN:   { emoji: '🍃', name: 'ジャパンディ＆禅',       colors: ['#E5E7EB','#9CA3AF','#374151'] },
};
const DETAIL_ICONS = {
  colorPalette: { icon: '🎨', label: 'カラーパレット' },
  furniture:    { icon: '🛋️', label: '家具・インテリア' },
  lighting:     { icon: '💡', label: '照明' },
  decoration:   { icon: '🖼️', label: 'デコレーション' },
  atmosphere:   { icon: '✨', label: '雰囲気' },
  spaceUsage:   { icon: '📐', label: '空間の使い方' },
};
const STYLE_COLORS = [
  'linear-gradient(90deg,#7C3AED,#A855F7)',
  'linear-gradient(90deg,#DB2777,#EC4899)',
  'linear-gradient(90deg,#0891B2,#22D3EE)',
  'linear-gradient(90deg,#D97706,#FBBF24)',
  'linear-gradient(90deg,#059669,#34D399)',
];
const fileInput   = document.getElementById('fileInput');
const uploadArea  = document.getElementById('uploadArea');
const previewArea = document.getElementById('previewArea');
const previewImg  = document.getElementById('previewImg');
const changeBtn   = document.getElementById('changeBtn');
const analyzeBtn  = document.getElementById('analyzeBtn');
const uploadSection  = document.getElementById('uploadSection');
const loadingSection = document.getElementById('loadingSection');
const resultsSection = document.getElementById('resultsSection');
let selectedFile = null;
uploadArea.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', e => handleFile(e.target.files[0]));
changeBtn.addEventListener('click', () => fileInput.click());
uploadArea.addEventListener('dragover', e => { e.preventDefault(); uploadArea.classList.add('drag-over'); });
uploadArea.addEventListener('dragleave', () => uploadArea.classList.remove('drag-over'));
uploadArea.addEventListener('drop', e => { e.preventDefault(); uploadArea.classList.remove('drag-over'); handleFile(e.dataTransfer.files[0]); });
function handleFile(file) {
  if (!file || !file.type.startsWith('image/')) return;
  selectedFile = file;
  const reader = new FileReader();
  reader.onload = e => {
    previewImg.src = e.target.result;
    uploadArea.style.display = 'none';
    previewArea.style.display = 'block';
    analyzeBtn.disabled = false;
  };
  reader.readAsDataURL(file);
}
analyzeBtn.addEventListener('click', startAnalysis);
document.getElementById('retryBtn').addEventListener('click', reset);
async function startAnalysis() {
  if (!selectedFile) return;
  uploadSection.style.display = 'none';
  loadingSection.style.display = 'flex';
  resultsSection.style.display = 'none';
  window.scrollTo({ top: 0, behavior: 'smooth' });
  const steps = document.querySelectorAll('.step');
  let stepIdx = 0;
  const stepTimer = setInterval(() => {
    if (stepIdx > 0) { steps[stepIdx - 1].classList.remove('active'); steps[stepIdx - 1].classList.add('done'); }
    if (stepIdx < steps.length) { steps[stepIdx].classList.add('active'); stepIdx++; }
  }, 1800);
  try {
    const formData = new FormData();
    formData.append('image', selectedFile);
    const res = await fetch('/api/analyze', { method: 'POST', body: formData });
    if (!res.ok) { const err = await res.json(); throw new Error(err.error || '分析に失敗しました'); }
    const data = await res.json();
    clearInterval(stepTimer);
    steps.forEach(s => { s.classList.remove('active'); s.classList.add('done'); });
    await sleep(400);
    loadingSection.style.display = 'none';
    renderResults(data);
    resultsSection.style.display = 'block';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (err) {
    clearInterval(stepTimer);
    loadingSection.style.display = 'none';
    uploadSection.style.display = 'block';
    alert('エラー: ' + err.message);
  }
}
function renderResults(data) {
  renderTypeCard(data); renderScores(data); renderStyleBreakdown(data.styleBreakdown);
  renderResidentAnalysis(data.residentAnalysis); renderDetailAnalysis(data.detailAnalysis);
  renderFunFact(data.funFact); renderImprovements(data.improvements); renderCompatibleTypes(data.compatibleTypes);
}
function renderTypeCard(data) {
  const code = data.interiorType?.code || 'NEST';
  const cfg = TYPE_CONFIG[code] || TYPE_CONFIG.NEST;
  const card = document.getElementById('typeCard');
  card.className = `type-card type-${code}`;
  document.getElementById('typeEmoji').textContent = cfg.emoji;
  document.getElementById('typeCode').textContent = data.interiorType?.name || `THE ${code}`;
  document.getElementById('typeName').textContent = cfg.name;
  document.getElementById('typeTagline').textContent = data.interiorType?.tagline || '';
  document.getElementById('typeDescription').textContent = data.interiorType?.description || '';
  document.getElementById('catchphrase').textContent = `"${data.catchphrase || ''}"`;
}
function renderScores(data) {
  const score = data.overallScore || 0;
  const circumference = 2 * Math.PI * 50;
  const offset = circumference * (1 - score / 100);
  const svg = document.querySelector('.score-circle');
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  const grad = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
  grad.id = 'scoreGrad'; grad.setAttribute('x1', '0%'); grad.setAttribute('y1', '0%'); grad.setAttribute('x2', '100%'); grad.setAttribute('y2', '0%');
  const stop1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
  stop1.setAttribute('offset', '0%'); stop1.setAttribute('stop-color', '#7C3AED');
  const stop2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
  stop2.setAttribute('offset', '100%'); stop2.setAttribute('stop-color', '#DB2777');
  grad.appendChild(stop1); grad.appendChild(stop2); defs.appendChild(grad); svg.insertBefore(defs, svg.firstChild);
  const circle = document.getElementById('scoreCircle');
  circle.style.strokeDasharray = circumference; circle.style.strokeDashoffset = circumference;
  requestAnimationFrame(() => { requestAnimationFrame(() => { circle.style.strokeDashoffset = offset; animateNumber(document.getElementById('overallScore'), 0, score, 1500); }); });
  const breakdown = data.scoreBreakdown || {};
  document.querySelectorAll('.breakdown-item').forEach(item => {
    const key = item.dataset.key; const val = breakdown[key] || 0;
    item.querySelector('.breakdown-fill').style.width = val + '%';
    item.querySelector('.breakdown-val').textContent = val;
  });
}
function renderStyleBreakdown(styles) {
  const container = document.getElementById('styleBreakdown'); container.innerHTML = '';
  if (!styles) return;
  styles.forEach((s, i) => {
    const color = STYLE_COLORS[i % STYLE_COLORS.length];
    const div = document.createElement('div'); div.className = 'style-item';
    div.innerHTML = `<div class="style-top"><span class="style-name">${s.style}</span><span class="style-pct">${s.percentage}%</span></div><div class="style-bar"><div class="style-fill" style="background:${color};width:0%"></div></div>`;
    container.appendChild(div);
    requestAnimationFrame(() => { requestAnimationFrame(() => { div.querySelector('.style-fill').style.width = s.percentage + '%'; }); });
  });
}
function renderResidentAnalysis(r) {
  if (!r) return;
  document.getElementById('residentAge').textContent = r.estimatedAge || '';
  document.getElementById('residentValues').textContent = '💎 ' + (r.values || '');
  document.getElementById('residentLifestyle').textContent = r.lifestyle || '';
  document.getElementById('mbtiHint').textContent = '🧠 ' + (r.mbtiHint || '');
  document.getElementById('personalityTags').innerHTML = (r.personality || []).map(p => `<span class="tag">${p}</span>`).join('');
  document.getElementById('hobbyTags').innerHTML = (r.hobbies || []).map(h => `<span class="tag">🎯 ${h}</span>`).join('');
}
function renderDetailAnalysis(d) {
  if (!d) return;
  const grid = document.getElementById('detailGrid'); grid.innerHTML = '';
  Object.entries(d).forEach(([key, val]) => {
    const meta = DETAIL_ICONS[key] || { icon: '📌', label: key };
    const div = document.createElement('div'); div.className = 'detail-item';
    div.innerHTML = `<div class="detail-icon">${meta.icon}</div><div class="detail-key">${meta.label}</div><div class="detail-val">${val}</div>`;
    grid.appendChild(div);
  });
}
function renderFunFact(text) {
  if (!text) { document.getElementById('funFactCard').style.display = 'none'; return; }
  document.getElementById('funFactText').textContent = text;
}
function renderImprovements(items) {
  const list = document.getElementById('improvementsList'); list.innerHTML = '';
  if (!items) return;
  items.forEach(item => {
    const div = document.createElement('div'); div.className = 'improvement-item';
    const p = item.priority || 'MED';
    const pLabel = { HIGH: '優先', MED: '推奨', LOW: '任意' }[p] || p;
    div.innerHTML = `<span class="improvement-priority priority-${p}">${pLabel}</span><div class="improvement-body"><div class="improvement-title">${item.title}</div><div class="improvement-desc">${item.description}</div>${item.effect ? `<div class="improvement-effect">→ ${item.effect}</div>` : ''}</div>`;
    list.appendChild(div);
  });
}
function renderCompatibleTypes(types) {
  const container = document.getElementById('compatibleTypes'); container.innerHTML = '';
  if (!types) return;
  types.forEach(code => {
    const cfg = TYPE_CONFIG[code]; if (!cfg) return;
    const div = document.createElement('div'); div.className = 'compat-type';
    div.innerHTML = `<span class="compat-emoji">${cfg.emoji}</span><span class="compat-code">THE ${code}</span><span class="compat-name">${cfg.name}</span>`;
    container.appendChild(div);
  });
}
function reset() {
  selectedFile = null; fileInput.value = ''; previewImg.src = '';
  previewArea.style.display = 'none'; uploadArea.style.display = 'block'; analyzeBtn.disabled = true;
  resultsSection.style.display = 'none'; uploadSection.style.display = 'block';
  document.querySelectorAll('.step').forEach((s, i) => { s.classList.remove('active', 'done'); if (i === 0) s.classList.add('active'); });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function animateNumber(el, from, to, duration) {
  const start = performance.now();
  const update = (now) => { const t = Math.min((now - start) / duration, 1); const ease = 1 - Math.pow(1 - t, 3); el.textContent = Math.round(from + (to - from) * ease); if (t < 1) requestAnimationFrame(update); };
  requestAnimationFrame(update);
}
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
