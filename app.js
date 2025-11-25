// app.js - free translate PWA client
const src = document.getElementById('source');
const tgt = document.getElementById('target');
const go = document.getElementById('go');
const res = document.getElementById('result');
const status = document.getElementById('status');
const copyBtn = document.getElementById('copy');
const clearBtn = document.getElementById('clear');
const installBtn = document.getElementById('installBtn');

// Install prompt handling
let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  installBtn.classList.remove('hidden');
});

installBtn.addEventListener('click', async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  const choice = await deferredPrompt.userChoice;
  deferredPrompt = null;
  installBtn.classList.add('hidden');
});

// Translation chain: LibreTranslate -> MyMemory -> Lingva
async function translate(text, target='vi') {
  status.textContent = 'Translating...';
  try {
    return await tryLibre(text, target);
  } catch (e) {
    console.warn('Libre failed', e);
  }
  try {
    return await tryMyMemory(text, target);
  } catch (e) {
    console.warn('MyMemory failed', e);
  }
  try {
    return await tryLingva(text, target);
  } catch (e) {
    console.warn('Lingva failed', e);
  }
  throw new Error('All translators failed');
}

async function tryLibre(text, target) {
  const r = await fetch('https://libretranslate.com/translate', {
    method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ q: text, source: 'auto', target })
  });
  const j = await r.json();
  if (j && j.translatedText) return j.translatedText;
  throw new Error('Libre no result');
}

async function tryMyMemory(text, target) {
  // MyMemory expects langpair like en|vi. We'll assume source auto -> en as fallback
  const pair = 'en|' + target;
  const url = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(text) + '&langpair=' + pair;
  const r = await fetch(url);
  const j = await r.json();
  if (j && j.responseData && j.responseData.translatedText) return j.responseData.translatedText;
  throw new Error('MyMemory no result');
}

async function tryLingva(text, target) {
  const url = 'https://lingva.ml/api/v1/auto/' + encodeURIComponent(target) + '/' + encodeURIComponent(text);
  const r = await fetch(url);
  const j = await r.json();
  if (j && j.translation) return j.translation;
  throw new Error('Lingva no result');
}

go.addEventListener('click', async () => {
  const text = src.value.trim();
  if (!text) { status.textContent = 'Type some text first.'; return; }
  go.disabled = true;
  try {
    const t = await translate(text, tgt.value);
    res.value = t;
    status.textContent = 'Done';
  } catch (e) {
    console.error(e);
    status.textContent = 'Translation failed — try again later.';
    res.value = '';
  } finally { go.disabled = false; }
});

copyBtn.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(res.value); status.textContent = 'Copied'; } catch (e) { status.textContent = 'Copy failed'; }
});
clearBtn.addEventListener('click', () => { src.value=''; res.value=''; status.textContent=''; });

// Register service worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').then(()=>console.log('SW registered')).catch(()=>{});
}