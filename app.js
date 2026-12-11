/* Bol: tap a picture, the phone says it. English and Hindi, offline. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const A = window.AndroidBridge || null;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  let toastT;
  const toast = m => { $('toast').textContent = m; $('toast').classList.remove('hidden'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.add('hidden'), 2400); };

  const S = Object.assign({ lang: 'en', rate: 0.9, size: 'm', hold: 0, she: 0, cat: 'need' }, load('bol-settings', {}));
  let mine = load('bol-mine', []);
  const persist = () => save('bol-settings', S);

  /* ---------- speech ---------- */
  const LANG = { en: 'en-IN', hi: 'hi-IN' };
  let voices = [];
  const loadVoices = () => { if ('speechSynthesis' in window) voices = speechSynthesis.getVoices(); };
  if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
  function pickVoice(tag) {
    const base = tag.split('-')[0];
    return voices.find(v => v.lang === tag) || voices.find(v => v.lang.replace('_', '-') === tag) || voices.find(v => v.lang.startsWith(base));
  }
  const gender = t => S.she && S.lang === 'hi' ? t.replace(/रहा हूँ/g, 'रही हूँ').replace(/गया हूँ/g, 'गई हूँ').replace(/करता हूँ/g, 'करती हूँ').replace(/सकता हूँ/g, 'सकती हूँ').replace(/चाहता हूँ/g, 'चाहती हूँ').replace(/अकेला/g, 'अकेली') : t;
  function speak(text, opts = {}) {
    text = gender(text);
    showSaid(text, opts.emoji);
    const tag = LANG[S.lang];
    if (A && A.speak) { A.speak(text, tag, S.rate); return; }
    if (!('speechSynthesis' in window)) { toast('This browser can\'t speak. The words are shown on screen instead.'); return; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = tag; u.rate = S.rate; u.volume = 1;
    const v = pickVoice(tag); if (v) u.voice = v;
    speechSynthesis.speak(u);
  }
  let history_ = [];
  function showSaid(text, emoji) {
    history_.unshift(text); history_ = history_.slice(0, 1);
    $('said').innerHTML = `<span class="said-in">${emoji ? `<i>${emoji}</i>` : ''}${esc(text)}</span><button class="again" id="again" aria-label="Say it again">🔊</button>`;
    $('said').classList.remove('pop'); void $('said').offsetWidth; $('said').classList.add('pop');
    $('again').onclick = e => { e.stopPropagation(); speak(text, { emoji }); };
    $('showTxt').textContent = text;
    try { A ? A.vibrate(18) : navigator.vibrate && navigator.vibrate(18); } catch {}
  }

  /* ---------- board ---------- */
  const L = () => S.lang === 'hi';
  function tilesFor(cat) {
    if (cat.id === 'mine') return mine.map(m => ['⭐', m.length > 26 ? m.slice(0, 24) + '…' : m, m.length > 26 ? m.slice(0, 24) + '…' : m, m, m]);
    return cat.tiles;
  }
  function renderCats() {
    $('cats').innerHTML = window.BOARD.map(c => `<button class="cat${c.id === S.cat ? ' on' : ''}" data-c="${c.id}" style="--c:${c.color}"><span>${c.e}</span>${L() ? c.hi : c.en}</button>`).join('');
  }
  function renderGrid() {
    const cat = window.BOARD.find(c => c.id === S.cat) || window.BOARD[0];
    const tiles = tilesFor(cat);
    document.body.dataset.size = S.size;
    $('grid').style.setProperty('--c', cat.color);
    $('grid').innerHTML = tiles.map((t, i) => `<button class="tile" data-i="${i}"><span class="te">${t[0]}</span><span class="tl">${esc(L() ? t[2] : t[1])}</span></button>`).join('')
      + (cat.id === 'mine' ? `<button class="tile add" id="addMine"><span class="te">＋</span><span class="tl">${L() ? 'अपना वाक्य जोड़ें' : 'Add my own'}</span></button>` : '');
    $('grid').classList.remove('in'); void $('grid').offsetWidth; $('grid').classList.add('in');
    const add = $('addMine'); if (add) add.onclick = () => { openSheet('setSheet'); setTimeout(() => $('myIn').focus(), 100); };
  }
  function render() {
    renderCats(); renderGrid();
    $('sosTxt').textContent = L() ? 'मुझे अभी मदद चाहिए' : 'I need help now';
    $('ph') && ($('ph').textContent = L() ? 'किसी तस्वीर पर टैप करें। फ़ोन बोलकर सुनाएगा।' : 'Tap a picture. The phone will say it out loud.');
    $('bodyH').textContent = L() ? 'दर्द कहाँ है?' : 'Where does it hurt?';
    $('scaleH').textContent = L() ? 'कितना दर्द है?' : 'How bad is it?';
    $('showHint').textContent = L() ? 'बंद करने के लिए टैप करें' : 'Tap to close · turn the phone to show someone';
    document.documentElement.lang = S.lang;
  }
  $('cats').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; S.cat = b.dataset.c; persist(); renderCats(); renderGrid(); });

  // tap or press-and-hold to speak
  let holdT = null, held = false;
  function fire(tile) {
    const cat = window.BOARD.find(c => c.id === S.cat), t = tilesFor(cat)[+tile.dataset.i];
    if (!t) return;
    tile.classList.remove('hit'); void tile.offsetWidth; tile.classList.add('hit');
    speak(L() ? t[4] : t[3], { emoji: t[0] });
    if (t[5] === 'body') setTimeout(() => openSheet('bodySheet'), 350);
  }
  $('grid').addEventListener('pointerdown', e => {
    const tile = e.target.closest('.tile:not(.add)'); if (!tile) return;
    if (!S.hold) return;
    held = false; tile.classList.add('holding');
    holdT = setTimeout(() => { held = true; tile.classList.remove('holding'); fire(tile); }, 650);
  });
  const cancelHold = () => { clearTimeout(holdT); document.querySelectorAll('.holding').forEach(t => t.classList.remove('holding')); };
  $('grid').addEventListener('pointerup', cancelHold); $('grid').addEventListener('pointerleave', cancelHold); $('grid').addEventListener('pointercancel', cancelHold);
  $('grid').addEventListener('click', e => { const tile = e.target.closest('.tile:not(.add)'); if (!tile) return; if (S.hold) { if (!held) toast(L() ? 'बोलने के लिए दबाकर रखें' : 'Press and hold to say it'); return; } fire(tile); });
  $('grid').addEventListener('contextmenu', e => e.preventDefault());

  /* ---------- SOS ---------- */
  let sosOn = false, sosT;
  $('sos').addEventListener('click', () => {
    sosOn = !sosOn;
    document.body.classList.toggle('alarm', sosOn);
    clearInterval(sosT);
    if (sosOn) {
      const t = L() ? 'मदद कीजिए! कृपया तुरंत डॉक्टर या नर्स को बुलाइए!' : 'Help me, please! Call a doctor or nurse right now!';
      const go = () => speak(t, { emoji: '🆘' });
      go(); sosT = setInterval(go, 5000);
      $('sosTxt').textContent = L() ? 'रोकने के लिए टैप करें' : 'Tap to stop';
      try { A ? A.vibrate(600) : navigator.vibrate && navigator.vibrate([400, 200, 400, 200, 400]); } catch {}
    } else {
      if (A && A.stopSpeaking) A.stopSpeaking(); else if ('speechSynthesis' in window) speechSynthesis.cancel();
      $('sosTxt').textContent = L() ? 'मुझे अभी मदद चाहिए' : 'I need help now';
    }
  });

  /* ---------- body map ---------- */
  let part = null;
  $('body').addEventListener('click', e => {
    const g = e.target.closest('[data-p]'); if (!g) return;
    part = g.dataset.p;
    document.querySelectorAll('.part').forEach(p => p.classList.toggle('on', p === g));
    const p = window.PAIN[part]; speak(L() ? p[1] : p[0], { emoji: '🤕' });
  });
  $('scale').innerHTML = window.SCALE.map((s, i) => `<button data-s="${i}" class="lv l${i}"><span>${s[0]}</span>${''}<b class="en">${s[1]}</b><b class="hi">${s[2]}</b></button>`).join('');
  $('scale').addEventListener('click', e => {
    const b = e.target.closest('[data-s]'); if (!b) return; const s = window.SCALE[+b.dataset.s];
    const where = part ? (L() ? window.PAIN[part][1].replace('।', ',') : window.PAIN[part][0].replace('.', ',')) + ' ' : '';
    const said = L() ? s[4] : (part ? s[3][0].toLowerCase() + s[3].slice(1) : s[3]);
    speak(where + said, { emoji: s[0] });
  });

  /* ---------- big show ---------- */
  $('showBtn').addEventListener('click', () => { if (!$('showTxt').textContent) $('showTxt').textContent = L() ? 'नमस्ते' : 'Hello'; $('show').classList.remove('hidden'); });
  $('show').addEventListener('click', () => $('show').classList.add('hidden'));
  $('said').addEventListener('click', () => { if (history_[0]) $('show').classList.remove('hidden'); });

  /* ---------- sheets & settings ---------- */
  function openSheet(id) { $(id).classList.remove('hidden'); if (id === 'setSheet') renderSettings(); if (!A) history.pushState({ sheet: id }, ''); }
  function closeSheets() { let any = false; document.querySelectorAll('.sheet:not(.hidden), .show:not(.hidden)').forEach(s => { s.classList.add('hidden'); any = true; }); return any; }
  document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => { if (!A && history.state && history.state.sheet) history.back(); else closeSheets(); }));
  document.querySelectorAll('.sheet').forEach(s => s.addEventListener('click', e => { if (e.target === s) closeSheets(); }));
  addEventListener('popstate', closeSheets);
  window.onAndroidBack = () => closeSheets();
  $('setBtn').addEventListener('click', () => openSheet('setSheet'));
  $('langBtn').addEventListener('click', () => { S.lang = L() ? 'en' : 'hi'; persist(); render(); toast(L() ? 'अब हिंदी में बोलेगा' : 'Speaking English now'); checkVoice(); });

  function renderSettings() {
    $('rate').value = S.rate;
    document.querySelectorAll('#sizeSeg button').forEach(b => b.classList.toggle('on', b.dataset.s === S.size));
    document.querySelectorAll('#holdSeg button').forEach(b => b.classList.toggle('on', +b.dataset.h === S.hold));
    document.querySelectorAll('#sheSeg button').forEach(b => b.classList.toggle('on', +b.dataset.g === S.she));
    $('mineList').innerHTML = mine.map((m, i) => `<li><span>${esc(m)}</span><button data-rm="${i}" aria-label="Remove">✕</button></li>`).join('');
  }
  $('rate').addEventListener('change', e => { S.rate = +e.target.value; persist(); speak(L() ? 'यह मेरी आवाज़ है।' : 'This is how I sound.'); });
  $('sizeSeg').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; S.size = b.dataset.s; persist(); renderSettings(); renderGrid(); });
  $('holdSeg').addEventListener('click', e => { const b = e.target.closest('[data-h]'); if (!b) return; S.hold = +b.dataset.h; persist(); renderSettings(); });
  const seg = document.createElement('div'); seg.className = 'fld';
  seg.innerHTML = `<span>Hindi sentences speak as</span><div class="seg" id="sheSeg"><button data-g="0">Man (करता हूँ)</button><button data-g="1">Woman (करती हूँ)</button></div>`;
  $('holdSeg').parentElement.after(seg);
  $('sheSeg').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; S.she = +b.dataset.g; persist(); renderSettings(); });
  const sayTyped = () => { const t = $('typeIn').value.trim(); if (t) speak(t); };
  $('typeGo').addEventListener('click', sayTyped);
  $('typeIn').addEventListener('keydown', e => { if (e.key === 'Enter') sayTyped(); });
  const addMine = () => { const t = $('myIn').value.trim(); if (!t) return; mine.push(t); save('bol-mine', mine); $('myIn').value = ''; renderSettings(); if (S.cat === 'mine') renderGrid(); toast('Saved in "Mine"'); };
  $('myAdd').addEventListener('click', addMine);
  $('myIn').addEventListener('keydown', e => { if (e.key === 'Enter') addMine(); });
  $('mineList').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (!b) return; mine.splice(+b.dataset.rm, 1); save('bol-mine', mine); renderSettings(); if (S.cat === 'mine') renderGrid(); });

  function checkVoice() {
    let msg = '';
    if (A && A.hasLang) { if (!A.hasLang(LANG[S.lang])) msg = 'This phone has no Hindi voice yet. Install it in Settings → Text-to-speech → Google → Install voice data → Hindi.'; }
    else if ('speechSynthesis' in window) { setTimeout(() => { loadVoices(); if (L() && voices.length && !pickVoice('hi-IN')) $('voiceNote').textContent = 'No Hindi voice on this device. On Android, add it in Settings → Text-to-speech. Words still show on screen.'; }, 600); }
    else msg = 'This browser can\'t speak aloud. Use Chrome, or the Android app.';
    $('voiceNote').textContent = msg;
  }

  /* ---------- start ---------- */
  render(); checkVoice();
  if ('serviceWorker' in navigator && !A && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();

/* In a phone browser, offer the Android app. Hidden inside the app itself. */
(() => {
  if (window.AndroidBridge || !/Android/i.test(navigator.userAgent) || sessionStorage.getItem('getapp-x')) return;
  const a = document.createElement('div');
  a.className = 'getapp';
  a.innerHTML = '<a href="bol.apk" download>📲 Get the Android app <small>works offline, speaks with the phone’s own voice</small></a><button aria-label="Hide">✕</button>';
  a.style.cssText = 'position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top) + 8px);z-index:50;display:flex;align-items:center;gap:6px;background:#ffd166;color:#1c1b4b;border-radius:16px;padding:10px 8px 10px 14px;box-shadow:0 10px 30px rgba(0,0,0,.3);font-weight:800;max-width:540px;margin:0 auto';
  a.querySelector('a').style.cssText = 'flex:1;color:inherit;text-decoration:none;line-height:1.2';
  a.querySelector('small').style.cssText = 'display:block;font-weight:500;opacity:.75;font-size:.8rem';
  a.querySelector('button').style.cssText = 'border:0;background:none;color:inherit;width:36px;height:36px;font-size:1rem';
  a.querySelector('button').onclick = () => { sessionStorage.setItem('getapp-x', 1); a.remove(); };
  document.body.appendChild(a);
})();
