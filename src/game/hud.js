// v8.24: the HUD pieces that touch only the page: the element table, the banner, the timing line, the lower-third strips
// and the commentary ticker. Moved from main.js unchanged. Wall-clock timers stay here (nothing in this file reaches the sim).
// `ctx`: isSimming() and isTutOpen() say whether the screen is busy, resultTime() is how long the result pause lasts now.
export const $ = (id) => document.getElementById(id);
export const hud = {
  runs: $('runs'), overs: $('overs'), stand: $('stand'), over: $('over'), banner: $('banner'), bannerT: $('bannerT'), bannerS: $('bannerS'),
  flag: $('flag'), teamcode: $('teamcode'), timing: $('timing'), overlay: $('overlay'), title: $('title'), msg: $('msg'),
  stats: $('stats'), cardFlag: $('cardFlag'), btnTime: $('btn-time'), btnMute: $('btn-mute'), delivery: $('delivery'),
  bat1: $('bat1'), bat2: $('bat2'), bowl1: $('bowl1'), lower: $('lower'), lowerC: $('lowerC'), lowerK: $('lowerK'), lowerT: $('lowerT'),
  lowerS: $('lowerS'), controls: $('controls'), cue: $('cue'), cueZone: $('cueZone'), cuePerfect: $('cuePerfect'), cueDot: $('cueDot'), intro: $('intro'), fade: $('fade'),
  chase: $('chase'), bowlpanel: $('bowlpanel'), toss: $('toss'), result: $('result'),
};
export const css = (hex) => '#' + hex.toString(16).padStart(6, '0');
export const lum = (hex) => (((hex >> 16) & 255) * 0.3 + ((hex >> 8) & 255) * 0.59 + (hex & 255) * 0.11);
export const vivid = (t) => css(lum(t.primary) < 55 ? t.secondary : t.primary);

export function createHudControl({ isSimming, isTutOpen, resultTime }) {
  let bannerTimer = 0;
  function showBanner(text, color = '#fff', sub = '') {
    hud.bannerT.textContent = text;
    hud.bannerS.textContent = sub;
    hud.banner.style.color = color;
    hud.banner.classList.remove('show', 'hide');
    void hud.banner.offsetWidth; // restart the pop animation
    hud.banner.classList.add('show');
    bannerTimer = resultTime() - 0.3;
  }
  function showTiming(text, tone = '', why = '', suited = '') {
    hud.timing.textContent = text;
    for (const line of [why, suited]) if (line) { const w = document.createElement('small'); w.textContent = line; hud.timing.appendChild(w); }
    hud.timing.dataset.tone = tone;
    hud.timing.classList.add('show');
    clearTimeout(showTiming.h);
    showTiming.h = setTimeout(() => hud.timing.classList.remove('show'), suited ? 2600 : 1800);
  }
  // Lower-third strips (new batter, end of over); queued so two in a row both get seen.
  const lowerQueue = [];
  let lowerBusy = false;
  function showLower(k, t, sub = '', extra = null) {
    if (isSimming()) return; // v8.20: nothing from a simulated ball waits to be shown
    lowerQueue.push([k, t, sub, extra]);
    if (!lowerBusy) nextLower();
  }
  function nextLower() {
    // v8.6: a cutscene or the menu hides the strip, so a card shown then would expire unseen (the opening cards were queued before the intro): hold it until the screen is back
    if (lowerQueue.length && (document.body.classList.contains('cinematic') || document.body.classList.contains('in-menu') || isTutOpen())) { lowerBusy = true; setTimeout(nextLower, 300); return; }
    const item = lowerQueue.shift();
    if (!item) { lowerBusy = false; return; }
    lowerBusy = true;
    [hud.lowerK.textContent, hud.lowerT.textContent, hud.lowerS.textContent] = item;
    const ex = item[3]; // v8.4: a broadcast card has a colour class and stat chips
    hud.lower.className = ex && ex.cls ? ex.cls : '';
    hud.lowerC.innerHTML = ex && ex.chips ? ex.chips.map(([a, b]) => `<span>${a}<b>${b}</b></span>`).join('') : '';
    hud.lower.classList.add('show');
    lowerCurrent = item;
    lowerTimer = setTimeout(() => { lowerCurrent = null; hud.lower.classList.remove('show'); lowerTimer = setTimeout(nextLower, 600); }, 2600);
  }
  let lowerCurrent = null, lowerTimer = 0;
  // v8.20: cards that were up, or waiting, when a sim started belong to balls long gone
  function clearStrips() {
    lowerQueue.length = 0; clearTimeout(lowerTimer); lowerCurrent = null; lowerBusy = false; hud.lower.classList.remove('show');
    hud.timing.classList.remove('show'); $('splash2').classList.remove('show');
  }
  /** A cutscene is starting: put the card on screen back at the head of the queue so it is shown again afterwards. */
  function holdLower() {
    clearTimeout(lowerTimer);
    if (lowerCurrent) { lowerQueue.unshift(lowerCurrent); lowerCurrent = null; }
    hud.lower.classList.remove('show');
    lowerBusy = false;
    if (lowerQueue.length) nextLower();
  }

  /** The banner's countdown, once per tick. */
  function tickBanner(dt) {
    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) { hud.banner.classList.remove('show'); hud.banner.classList.add('hide'); }
    }
  }
  /** Forget the strips waiting and the one on screen (the intro shows the opening cards itself). */
  function dropLowerQueue() { lowerQueue.length = 0; lowerCurrent = null; }
  let tickerTimer = 0;
  function say(text) {
    const el = $('ticker');
    if (!el || !text) return;
    el.textContent = text; el.classList.add('show');
    clearTimeout(tickerTimer);
    tickerTimer = setTimeout(() => el.classList.remove('show'), 6500);
  }
  return { showBanner, tickBanner, showTiming, showLower, clearStrips, holdLower, dropLowerQueue, say };
}
