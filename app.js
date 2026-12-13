'use strict';
// 記録はこの端末の localStorage だけに置く。外へ送る処理は無い。
const KEY = 'breakrog.v1', DRAFT = 'breakrog.draft', SETTINGS = 'breakrog.settings';
const $ = id => document.getElementById(id);
const MOVES = [['ウィンドミル','パワー'],['ヘッドスピン','パワー'],['タートル','パワー'],['スワイプス','パワー'],['1990','パワー'],['トーマス','パワー'],['フットワーク','フットワーク'],['トップロック','トップ'],['フリーズ','フリーズ']];
const CONDS = [['3分腕立て','video'],['前腕','video'],['三頭','video'],['倒立サポート','video']];
const PARTS = ['膝','肩','手首','首','腰'];
const STRETCH = ['巻き足','ストレッチ'];
const LINES = ['DPAC「ええやん、記録できたで！」', 'ダヌネム「よぐやったなあ。休むのも練習だっぺ」', 'BIDDY「1枚増えたぜ。ヤバいね」'];

const pad = n => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; };
const load = () => { try { const a = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
const store = a => localStorage.setItem(KEY, JSON.stringify(a));
const sorted = () => load().sort((a, b) => b.date.localeCompare(a.date) || String(b.updatedAt).localeCompare(String(a.updatedAt)));
const blank = () => ({ id: '', date: today(), condition: { body: 0, fatigue: 0 }, pains: [], moves: [], handstandSec: 0, conditioning: [], stretch: [], did: '', next: '' });
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const btn = (text, fn, cls = 'btn') => { const b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b; };

// 本番日と体の注意は人によって違う個人の情報なので、コードに書かず端末の中の設定に持つ
function cleanSettings(s) {
  s = s && typeof s === 'object' ? s : {};
  const text = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  return {
    showLabel: text(s.showLabel, 40), showDate: /^\d{4}-\d{2}-\d{2}$/.test(s.showDate) ? s.showDate : '',
    warnings: (Array.isArray(s.warnings) ? s.warnings : []).map(w => text(w, 120)).filter(Boolean).slice(0, 6),
    shortWarning: text(s.shortWarning, 60), footworkWarning: text(s.footworkWarning, 120)
  };
}
const settings = () => { try { return cleanSettings(JSON.parse(localStorage.getItem(SETTINGS))); } catch (e) { return cleanSettings(); } };

let cur = blank();
const draft = () => localStorage.setItem(DRAFT, JSON.stringify(cur));

// ---- 入力部品 ----
function stepper(value, set, big) {
  const box = el('div', 'step'), input = el('input');
  input.inputMode = 'numeric'; input.value = value;
  const put = v => { v = Math.max(0, Math.min(99999, Math.round(v) || 0)); input.value = v; set(v); draft(); };
  input.oninput = () => { set(Math.max(0, parseInt(input.value, 10) || 0)); draft(); };
  box.append(btn('−', () => put(+input.value - 1), ''), input, btn('+', () => put(+input.value + 1), ''));
  if (big) box.append(btn('+10', () => put(+input.value + 10), ''));
  return box;
}
function item(title, list, i, ...controls) {
  const d = el('div', 'item'), head = el('div', 'head');
  head.append(el('span', '', title), btn('✕', () => { list.splice(i, 1); render(); draft(); }, 'x'));
  d.append(head, ...controls);
  return d;
}
function row(label, control) { const r = el('div', 'row'); r.append(el('span', '', label), control); return r; }
function chips(box, names, onPick) {
  box.replaceChildren(...names.map(n => btn('＋' + n, () => { onPick(n); render(); draft(); })),
    btn('＋ほか', () => { const n = (prompt('名前') || '').trim(); if (n) { onPick(n); render(); draft(); } }));
}

function render() {
  $('date').value = cur.date; $('did').value = cur.did; $('next').value = cur.next;
  for (const k of ['body', 'fatigue'])
    $(k).replaceChildren(...[1,2,3,4,5].map(n => btn(String(n), () => { cur.condition[k] = cur.condition[k] === n ? 0 : n; render(); draft(); }, cur.condition[k] === n ? 'on' : '')));

  chips($('painAdd'), PARTS.map(p => p + 'の痛み'), n => { const part = n.replace(/の痛み$/, ''); if (!cur.pains.some(p => p.part === part)) cur.pains.push({ part, level: 1 }); });
  $('pains').replaceChildren(...cur.pains.map((p, i) => {
    const seg = el('div', 'seg');
    seg.append(...[0,1,2,3].map(n => btn(String(n), () => { p.level = n; render(); draft(); }, p.level === n ? 'on' : '')));
    return item(p.part + 'の痛み（0〜3）', cur.pains, i, seg);
  }));

  chips($('moveAdd'), MOVES.map(m => m[0]), name => {
    const m = MOVES.find(x => x[0] === name), category = m ? m[1] : '';
    cur.moves.push({ name, category, unit: category === 'パワー' && name !== 'タートル' ? '回転' : '回', count: 0 });
  });
  $('moves').replaceChildren(...cur.moves.map((m, i) => {
    const parts = [];
    const fw = settings().footworkWarning;
    if (m.category === 'フットワーク' && fw) parts.push(el('div', 'warn small', '⚠︎ ' + fw));
    const unit = btn(m.unit + ' ⇄', () => { m.unit = m.unit === '回' ? '回転' : '回'; render(); draft(); });
    parts.push(row('', stepper(m.count, v => m.count = v, true)), unit);
    return item(m.name, cur.moves, i, ...parts);
  }));
  $('handstand').replaceChildren(stepper(cur.handstandSec, v => cur.handstandSec = v, true));

  chips($('condAdd'), CONDS.map(c => c[0]), name => cur.conditioning.push(CONDS.some(c => c[0] === name)
    ? { name, type: 'video', count: 1, reps: 0, sets: 0 } : { name, type: 'set', count: 0, reps: 10, sets: 3 }));
  $('conds').replaceChildren(...cur.conditioning.map((c, i) => c.type === 'video'
    ? item(c.name, cur.conditioning, i, row('完了回数', stepper(c.count, v => c.count = v)))
    : item(c.name, cur.conditioning, i, row('回数', stepper(c.reps, v => c.reps = v)), row('セット', stepper(c.sets, v => c.sets = v)))));

  $('stretch').replaceChildren(...STRETCH.map(name => {
    let s = cur.stretch.find(x => x.name === name);
    const toggle = btn(s && s.done ? '✓ ' + name + ' やった' : name, () => {
      if (s) cur.stretch.splice(cur.stretch.indexOf(s), 1); else cur.stretch.push({ name, done: true, minutes: 0 });
      render(); draft();
    }, s ? 'btn on' : 'btn');
    const r = el('div', 'row'); r.append(toggle);
    if (s) r.append(el('span', '', '分'), stepper(s.minutes, v => s.minutes = v));
    return r;
  }));
  $('del').hidden = !load().some(r => r.id === cur.id);
  $('warnRec').textContent = settings().shortWarning; $('warnRec').hidden = !settings().shortWarning;
}

// ---- 今日の画面 ----
function summary(r) {
  return [r.moves.map(m => `${m.name} ${m.count}${m.unit}`).join('・'), r.handstandSec ? `倒立 ${r.handstandSec}秒` : '',
    r.conditioning.map(c => c.type === 'video' ? `${c.name}×${c.count}` : `${c.name} ${c.reps}×${c.sets}`).join('・'),
    r.stretch.map(s => s.name + (s.minutes ? `${s.minutes}分` : '')).join('・'),
    r.pains.filter(p => p.level).map(p => `${p.part}痛${p.level}`).join('・')].filter(Boolean).join(' / ') || r.did || '（メモなし）';
}
function showToday() {
  const st = settings();
  $('countBox').hidden = !st.showDate;
  if (st.showDate) {
    const [y, m, d] = st.showDate.split('-').map(Number), now = new Date();
    const left = Math.round((new Date(y, m - 1, d) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
    $('countLabel').textContent = `${st.showLabel || '本番'} ${m}/${d} まで`;
    $('days').textContent = left > 0 ? `あと${left}日` : left === 0 ? '今日！' : '終了';
  }
  $('warnToday').replaceChildren(...(st.warnings.length
    ? st.warnings.map(w => el('div', '', '⚠︎ ' + w))
    : [el('div', '', '下の「データ」の取り込みに、自分の設定を貼ってね')]));
  const all = sorted(), last = all.find(r => r.next);
  $('lastNext').textContent = last ? last.next : 'まだ無いよ';
  $('shelf').replaceChildren(...all.slice(0, 30).map(r => {
    const b = btn('', () => open(structuredClone(r)), 'btn vinyl');
    b.append(el('i'), el('span', '', `${r.date.slice(5).replace('-', '/')}　${summary(r)}`));
    return b;
  }));
  if (!all.length) $('shelf').append(el('p', 'note', 'まだ1枚も無い'));
  $('rec').hidden = true; $('today').hidden = false; scrollTo(0, 0);
}
function open(r) { cur = r; draft(); $('today').hidden = true; $('rec').hidden = false; render(); scrollTo(0, 0); }

$('goRec').onclick = () => {
  let d = null; try { d = JSON.parse(localStorage.getItem(DRAFT)); } catch (e) {}
  open(d ? clean(d) || blank() : blank());
};
$('back').onclick = showToday;
$('date').onchange = () => { cur.date = $('date').value || today(); draft(); };
$('did').oninput = () => { cur.did = $('did').value; draft(); };
$('next').oninput = () => { cur.next = $('next').value; draft(); };
$('copyPrev').onclick = () => {
  const p = sorted().find(r => r.id !== cur.id);
  if (!p) return toast('前回の記録がまだ無いよ');
  cur.moves = p.moves.map(m => ({ ...m, count: 0 }));
  cur.conditioning = p.conditioning.map(c => ({ ...c }));
  cur.stretch = p.stretch.map(s => ({ ...s }));
  render(); draft();
};
const newId = () => 'r-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
$('save').onclick = () => {
  if (!cur.id) cur.id = newId();
  cur.updatedAt = new Date().toISOString();
  const all = load().filter(r => r.id !== cur.id); all.push(cur); store(all);
  localStorage.removeItem(DRAFT); cur = blank(); showToday();
  toast(LINES[Math.floor(Math.random() * LINES.length)]);
};
let armed = 0;
$('del').onclick = () => {
  if (Date.now() - armed > 3000) { armed = Date.now(); return toast('消すならもう1回押して'); }
  store(load().filter(r => r.id !== cur.id)); localStorage.removeItem(DRAFT); cur = blank(); armed = 0; showToday();
};
let toastTimer;
function toast(text) { $('toast').querySelector('p').textContent = text; $('toast').hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').hidden = true, 2600); }

// ---- 取り込み・書き出し ----
const str = (v, n = 2000) => typeof v === 'string' ? v.slice(0, n) : '';
const num = (v, max = 99999) => Math.max(0, Math.min(max, Math.round(Number(v)) || 0));
const arr = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [];
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); }
/** 形をそろえる。日付が無い・おかしい物は null */
function clean(r) {
  if (!r || typeof r !== 'object' || !/^\d{4}-\d{2}-\d{2}$/.test(r.date) || isNaN(Date.parse(r.date))) return null;
  const c = r.condition || {};
  return {
    id: str(r.id, 80), date: r.date, updatedAt: str(r.updatedAt, 40),
    condition: { body: num(c.body, 5), fatigue: num(c.fatigue, 5) },
    pains: arr(r.pains).map(p => ({ part: str(p.part, 20), level: num(p.level, 3) })).filter(p => p.part),
    moves: arr(r.moves).map(m => ({ name: str(m.name, 40), category: str(m.category, 20) || (MOVES.find(x => x[0] === m.name) || [,''])[1], unit: m.unit === '回転' ? '回転' : '回', count: num(m.count) })).filter(m => m.name),
    handstandSec: num(r.handstandSec),
    conditioning: arr(r.conditioning).map(x => ({ name: str(x.name, 40), type: x.type === 'video' ? 'video' : 'set', count: num(x.count), reps: num(x.reps), sets: num(x.sets) })).filter(x => x.name),
    stretch: arr(r.stretch).map(s => ({ name: str(s.name, 40), done: s.done !== false, minutes: num(s.minutes) })).filter(s => s.name && s.done),
    did: str(r.did), next: str(r.next)
  };
}
const body = r => JSON.stringify({ ...r, id: '', updatedAt: '' });
let pending = null;
function importText(text) {
  $('impAsk').hidden = true;
  let data;
  try { data = JSON.parse(text.trim().replace(/^```[a-z]*\s*|\s*```$/g, '')); }
  catch (e) { return $('impInfo').textContent = '読めない（JSON の形じゃない）'; }
  if (data && !Array.isArray(data) && data.schemaVersion !== undefined && data.schemaVersion !== 1)
    return $('impInfo').textContent = 'この版では読めない（schemaVersion は 1）';
  const hasSettings = data && !Array.isArray(data) && data.settings && typeof data.settings === 'object';
  if (hasSettings) {
    localStorage.setItem(SETTINGS, JSON.stringify(cleanSettings(data.settings)));
    showToday();
    if (!Array.isArray(data.records) || !data.records.length) { $('impText').value = ''; return $('impInfo').textContent = '設定を入れた'; }
  }
  const list = Array.isArray(data) ? data : data && Array.isArray(data.records) ? data.records : [data];
  const ok = list.map(clean).filter(Boolean), bad = list.length - ok.length;
  if (!ok.length) return $('impInfo').textContent = '取り込める記録が無い（date は YYYY-MM-DD で必須）';
  ok.forEach(r => { if (!r.id) r.id = 'h-' + hash(body(r)); if (!r.updatedAt) r.updatedAt = new Date().toISOString(); });
  const all = load(), ids = new Set(all.map(r => r.id)), same = new Set(all.map(body));
  const clash = [...new Set(ok.filter(r => !ids.has(r.id) && !same.has(body(r)) && all.some(a => a.date === r.date)).map(r => r.date))];
  pending = { ok, bad };
  if (clash.length) { $('impAskText').textContent = `${clash.join('、')} はもう記録がある。どうする？`; $('impAsk').hidden = false; return; }
  applyImport('add');
}
function applyImport(mode) {
  $('impAsk').hidden = true;
  if (!pending || mode === 'cancel') { pending = null; return $('impInfo').textContent = 'やめた'; }
  let all = load(), added = 0, updated = 0, skipped = 0;
  if (mode === 'replace') { const dates = new Set(pending.ok.map(r => r.date)), ids = new Set(pending.ok.map(r => r.id)); all = all.filter(r => !dates.has(r.date) || ids.has(r.id)); }
  for (const r of pending.ok) {
    const i = all.findIndex(a => a.id === r.id);
    if (i >= 0) { if (body(all[i]) === body(r)) skipped++; else { all[i] = r; updated++; } }
    else if (all.some(a => body(a) === body(r))) skipped++;
    else { all.push(r); added++; }
  }
  store(all);
  const msg = `追加 ${added}・更新 ${updated}・同じで飛ばし ${skipped}` + (pending.bad ? `・読めず ${pending.bad}` : '');
  pending = null; $('impText').value = ''; showToday(); $('impInfo').textContent = msg;
}
$('impGo').onclick = () => importText($('impText').value);
$('impFile').onchange = async e => { const f = e.target.files[0]; if (f) importText(await f.text()); e.target.value = ''; };
document.querySelectorAll('#impAsk button').forEach(b => b.onclick = () => applyImport(b.dataset.mode));

const exportText = () => JSON.stringify({ app: 'breakrog', schemaVersion: 1, exportedAt: new Date().toISOString(), settings: settings(), records: sorted() }, null, 1);
$('expFile').onclick = async () => {
  const name = `breakrog_${today()}.json`, file = new File([exportText()], name, { type: 'application/json' });
  // iPhone では共有シートから「ファイルに保存」を選べる
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = el('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.append(a); a.click(); a.remove();
  $('expInfo').textContent = name + ' を書き出した';
};
$('expCopy').onclick = async () => {
  try { await navigator.clipboard.writeText(exportText()); $('expInfo').textContent = `${load().length}件をコピーした`; }
  catch (e) { $('impText').value = exportText(); $('expInfo').textContent = 'コピーできないので下の欄に出した'; }
};

showToday();
setTimeout(() => $('splash').classList.add('off'), 900);
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
