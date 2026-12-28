(() => {
  const cfg = window.GIFT || {};
  const $ = id => document.getElementById(id);
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const q = new URLSearchParams(local ? location.search : '');
  // Local previews only: ?demo=<saved>&goal=<goal>, ?fail
  const demo = q.has('demo');
  const jarUrl = /^https:\/\/send\.monobank\.ua\/jar\/\w+$/.test(cfg.jarUrl || '') ? cfg.jarUrl : '';
  const jar = jarUrl.split('/').pop();
  const POLL = 120_000;
  const KEY = 'jar:' + jar;

  // 5x7 dot figures
  const G = {0:'0e11131519110e',1:'040c040404040e',2:'0e11010204081f',3:'1f02040201110e',4:'02060a121f0202',5:'1f101e0101110e',6:'0608101e11110e',7:'1f010204080808',8:'0e11110e11110e',9:'0e11110f01020c','₴':'0e11021f08110e','-':'0000001f000000'};
  const money = n => Math.floor(n).toLocaleString('uk-UA').replace(/\s/g, '\u00a0') + '\u00a0₴';

  function drawSum(text, label) {
    let x = 0, dots = '';
    for (const c of text) {
      if (!G[c]) { x += 3; continue; }
      for (let r = 0; r < 7; r++) {
        const bits = parseInt(G[c].substr(r * 2, 2), 16);
        for (let k = 0; k < 5; k++) if (bits >> (4 - k) & 1) dots += `<circle cx="${x + k + .5}" cy="${r + .5}" r=".43"/>`;
      }
      x += 6;
    }
    $('sum').innerHTML = `<svg viewBox="0 0 ${x - 1} 7" fill="#222" aria-hidden="true">${dots}</svg>`;
    $('sum').setAttribute('aria-label', label);
  }

  const CELLS = 25;
  $('bar').innerHTML = Array.from({ length: CELLS }, (_, i) => `<i style="--n:${i}"></i>`).join('');
  function drawBar(share) {
    [...$('bar').children].forEach((el, i) => el.style.setProperty('--f', Math.max(0, Math.min(1, share * CELLS - i))));
    $('bar').setAttribute('aria-valuenow', Math.min(100, Math.floor(share * 100)));
  }

  function show(d, note) {
    const got = d.amount / 100, goal = d.goal / 100;
    drawSum(money(got), 'Зібрано ' + money(got));
    if (goal > 0) {
      drawBar(got / goal);
      $('goal').textContent = 'з ' + money(goal);
      $('pct').textContent = Math.floor(got / goal * 100) + '%';
    } else {
      $('bar').hidden = true; $('bar').style.display = 'none';
      $('goal').textContent = 'вже в банці';
    }
    $('note').textContent = d.closed ? 'Банку закрито. Дякую всім!'
      : goal > 0 && got >= goal ? 'Зібрали! Дякую!' : note;
  }

  const time = t => {
    const d = new Date(t), o = { hour: '2-digit', minute: '2-digit' };
    return d.toDateString() === new Date().toDateString() ? 'о ' + d.toLocaleTimeString('uk-UA', o)
      : d.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });
  };
  const saved = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };

  const get = async url => {
    if (q.has('fail')) throw 0;
    const r = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout?.(12_000) });
    if (!r.ok) throw r.status;
    return r.json();
  };
  let last = 0, best = null, longId = '';
  function keep(d) {
    if (!Number.isFinite(d?.amount) || !(d.at > (best?.at || 0))) return;
    best = d;
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {}
    show(d, 'Оновлено ' + time(d.at));
  }
  async function refresh() {
    last = Date.now();
    // 1. The amount GitHub reads on a schedule: always there, up to a few minutes old
    try {
      const d = await get(cfg.status + '?t=' + Math.floor(last / 60_000));
      if (d.jar === jar) { longId = d.longId; keep(d); }
    } catch {}
    // 2. Straight from monobank: this minute's amount, but it often answers "too many requests"
    if (longId) try {
      const j = await get('https://api.monobank.ua/bank/jar/' + longId);
      const goal = j.goal ?? j.jarGoal ?? best?.goal ?? 0;
      keep({ amount: j.amount ?? j.jarAmount, goal, closed: j.closed === true || !!j.closedAt, at: Date.now() });
    } catch {}
    if (!best) {
      drawSum('---', 'Сума зараз недоступна');
      $('note').textContent = 'Суму видно на сторінці банки. Тут спробую ще раз за кілька хвилин.';
    }
  }

  // Amount choice goes into the monobank link
  const amounts = cfg.amounts || [200, 500, 1000, 2000];
  $('amounts').insertAdjacentHTML('beforeend', amounts.map((a, i) =>
    `<label><input type="radio" name="a" value="${+a}"${i === 1 ? ' checked' : ''}><span>${money(+a)}</span></label>`).join(''));
  const link = () => {
    const a = document.querySelector('input[name=a]:checked').value;
    $('cta').textContent = 'Докинути ' + money(+a);
    if (jarUrl || demo) $('cta').href = (jarUrl || 'https://send.monobank.ua/') + '?a=' + a;
  };
  $('amounts').addEventListener('change', link);

  if (demo) {
    link();
    show({ amount: q.get('demo') * 100, goal: (q.get('goal') ?? 20000) * 100 }, 'Приклад, не справжня сума');
  } else if (!jarUrl) {
    drawSum('---', 'Банку ще не відкрито');
    $('amounts').hidden = true; $('amounts').style.display = 'none';
    $('cta').textContent = 'Банка скоро відкриється';
    $('small').textContent = 'Тут з’явиться кнопка, щоб докинути, і сума, яку вже зібрали.';
  } else {
    link();
    drawSum('---', 'Сума завантажується');
    keep(saved());
    refresh();
    setInterval(() => { if (!document.hidden) refresh(); }, POLL);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - last > 60_000) refresh(); });
  }
})();
