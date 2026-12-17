import { rateText } from '../match/boundaryrate.js';
import { dual, pick } from '../core/hints.js';
import { teamsOf, teamById, makeRoster, flagDataURL, LEAGUES, LEAGUE_LABEL, normalizeLeague, leagueOf, homeGroundOf, currentTeamId } from '../players/teams.js';
import { VERSION, VERSION_LABEL } from '../core/version.js';
import { dailyMatch, dateKey, cleanSetup, makeShareHash, readShare, shareNote } from '../modes/share.js';
import { randomSeed } from '../core/rng.js';
import { DIFFICULTY_IDS, difficultyOf, winPercent } from '../match/match.js';
import { CHALLENGES, goalText } from '../modes/challenges.js';
import { SERIES_LENGTHS, seriesState, scoreLine } from '../modes/series.js';
import { CUP_HOSTS, CUP_NAME, LEAGUE_COMPETITION, OVERS_CHOICES, cupField, userFixture } from '../modes/tournament.js';
import { activeHTML, teamName as tnTeamName } from './tournamentview.js';
import { readSaveCode, saveSummary } from '../modes/savecode.js';
import { nextScreen, menuKeyAction, splashModel, setupSummary, MODE_CARDS } from './screens.js';
import { QUALITY_SETTINGS, QUALITY_LABEL } from '../render/quality.js';
import { VENUES, venueById, normalizeVenue, groupVenues, continentOf } from '../stadium/venues.js';
import { playMapZoom } from './mapzoom.js';
import { sceneSvg, venueTags, matchesQuery } from './venuecard.js';
import { WEATHER, WEATHER_IDS, normalizeWeather } from '../weather/weather.js';
import { conditionTags } from '../ball/conditions.js';
import { filterVenues, PITCH_FILTERS, PITCH_LABEL, TIME_FILTERS, TIME_LABEL, normalizePitch, normalizeTime } from './venuefilter.js';
import { bannerModel, recentRows } from './matchday.js';
import { CAMERAS, CAMERA_LABEL } from '../camera/broadcast.js';
import { CROWD_DETAILS, CROWD_DETAIL_LABEL } from '../stadium/crowd.js';
import { guideRows, GUIDE_INTRO } from '../batting/shotguide.js';
import { MARKER_SETTINGS, MARKER_LABEL, normalizeMarker } from '../ball/landing.js';

// Team-select menu. Pure DOM; the game supplies callbacks.
//   onStart(config)  – user pressed Play. config = { user, opp, overs, time, difficulty }
//   getRecord()      – the saved win/loss record (shown on the menu)
//   onPreview(time)  – day/dusk/night preview while choosing
//   sound            – SoundFX instance (for click blips and the mute toggle)

const ROLE = { bat: 'BAT', keeper: 'WK', allrounder: 'AR', bowler: 'BWL' };
const stars = (s) => {
  const n = Math.max(1, Math.min(5, Math.round((s - 0.6) * 20)));
  return '★'.repeat(n) + '☆'.repeat(5 - n);
};

const store = {
  get() { try { return JSON.parse(localStorage.getItem('cricket-cfg') || 'null'); } catch { return null; } },
  set(v) { try { localStorage.setItem('cricket-cfg', JSON.stringify(v)); } catch {} },
};

function prefersReducedMotion() {
  try { return !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
}

import { PACES, PACE_LABEL, normalizePace } from '../match/pacing.js';
import { normalizeVolume } from '../audio/audio.js';
import { DRS_SETTINGS, DRS_LABEL, normalizeDrs } from '../umpiring/drs.js';
import { GFX_SETTINGS, GFX_LABEL, normalizeGfx } from '../hud/gfx.js';
import { WEAR_SETTINGS, WEAR_LABEL, normalizeWear } from '../ball/wear.js';
import { COMMENTARY_SETTINGS, COMMENTARY_LABEL, normalizeCommentary } from '../audio/commentary.js';
import { canFade, normalizeFade } from '../weather/daynight.js';
import { groundReport, squadReport, OPTION_HELP, weatherHelp, tipAt, TIPS } from './menuinfo.js';

export function initMenu({ onStart, onPractice, onPreview, onVenue, onWeather, onHelp, onChallenge, getProgress, getSeries, onSeriesNew, onSeriesPlay, onSeriesEnd, getTournament, onTournamentNew, onTournamentPlay, onTournamentSim, onTournamentSimRest, onTournamentEnd, getSaveData, getSaveCode, onImport, sound, getRecord, getQuality, onQuality, getCrowdDetail, onCrowdDetail, getCamera, onCamera }) {
  const root = document.getElementById('menu');
  const saved = store.get() || {};
  // v8.6: International or franchise sides (v8.12: three franchise leagues); both teams come from the chosen league (saved settings from before it are international)
  for (const k of ['user', 'opp']) if (saved[k]) saved[k] = currentTeamId(saved[k]);
  const league0 = teamById(saved.user) ? leagueOf(saved.user) : normalizeLeague(saved.league);
  const inLeague = (id, lg) => teamById(id) && leagueOf(id) === lg;
  const cfg = {
    league: league0,
    user: inLeague(saved.user, league0) ? saved.user : teamsOf(league0)[0].id,
    opp: inLeague(saved.opp, league0) ? saved.opp : teamsOf(league0)[1].id,
    overs: [2, 5, 10, 20].includes(saved.overs) ? saved.overs : 5,
    fade: normalizeFade(saved.fade), // v8.10: the light changes during a 20-over match
    time: ['day', 'dusk', 'night'].includes(saved.time) ? saved.time : 'day',
    venue: saved.venue == null ? 'random' : normalizeVenue(saved.venue), // v7.2: a city, or 'random' (remembered)
    weather: normalizeWeather(saved.weather), // v8.1.1: changes the ball (swing, seam, turn, bounce), not yet how the ground looks
    difficulty: DIFFICULTY_IDS.includes(saved.difficulty) ? saved.difficulty : 'medium',
    crowd: ['off', 'low', 'normal'].includes(saved.crowd) ? saved.crowd : 'low',
    volume: normalizeVolume(saved.volume),
    // v6.1: ball marker (batting) and bowling aids, On by default (v8.12; also switched from the H panel). Motion: Reduced halves shake and flash.
    marker: normalizeMarker(saved.marker),
    pace: normalizePace(saved.pace),
    drs: normalizeDrs(saved.drs), // v8.4: decision review
    gfx: normalizeGfx(saved.gfx), // v8.4: broadcast cards
    commentary: normalizeCommentary(saved.commentary), // v8.7: the text ticker
    wear: normalizeWear(saved.wear), // v8.15: pitch wear, off unless chosen
    motion: ['full', 'reduced'].includes(saved.motion) ? saved.motion : (prefersReducedMotion() ? 'reduced' : 'full'),
  };
  const CROWD = { off: 0, low: 0.6, normal: 1 };
  const applyCrowd = () => sound?.setAmbience?.(CROWD[cfg.crowd]);
  if (sound) sound.ambience = CROWD[cfg.crowd];
  sound?.setVolume?.(cfg.volume);
  if (cfg.opp === cfg.user) cfg.opp = teamsOf(cfg.league).find((t) => t.id !== cfg.user).id;

  const ICON = {
    series: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M15 7h18v10a9 9 0 0 1-18 0zM15 10H8c0 7 3 10 8 10M33 10h7c0 7-3 10-8 10M24 26v8M16 41h16M19 34h10v7H19z"/></svg>',
    tournament: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="17"/><path d="M7 24h34M24 7c-8 8-8 26 0 34M24 7c8 8 8 26 0 34"/></svg>',
    quick: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="14"/><path d="M13 17c6 3 6 11 0 14M35 17c-6 3-6 11 0 14"/></svg>',
    daily: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="7" y="10" width="34" height="31" rx="4"/><path d="M7 20h34M16 6v8M32 6v8M17 29l5 5 9-10"/></svg>',
    nets: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M33 7l8 8-17 17-8-8z"/><path d="M18 26L8 36l-1 5 5-1 10-10"/></svg>',
    'nets-bat': '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M33 7l8 8-17 17-8-8z"/><path d="M18 26L8 36l-1 5 5-1 10-10"/></svg>',
    'nets-bowl': '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="30" cy="30" r="9"/><path d="M8 12l12 8M6 22l10 4M12 5l6 11"/></svg>',
    challenges: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="17"/><circle cx="24" cy="24" r="9"/><circle cx="24" cy="24" r="2"/></svg>',
    controls: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="5" y="14" width="38" height="22" rx="4"/><path d="M12 22h4M20 22h4M28 22h4M16 29h16"/></svg>',
    settings: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 14h32M8 24h32M8 34h32"/><circle cx="17" cy="14" r="3.5"/><circle cx="31" cy="24" r="3.5"/><circle cx="21" cy="34" r="3.5"/></svg>',
  };
  const card = (id) => { const c = MODE_CARDS.find((m) => m.id === id); return { ...c, icon: ICON[id] }; };
  const modeBtn = (id, domId) => { const c = card(id); return `
          <button class="mode" id="${domId}"><span class="mi">${c.icon}</span><span class="mt">${c.title}</span><span class="mb">${c.blurb}</span>${c.key ? `<kbd>${c.key}</kbd>` : ''}</button>`; };
  const TITLE = 'PRIME TIME CRICKET';
  root.innerHTML = `
    <div class="splash" id="m-splash">
      <div class="sp-title" aria-label="Prime Time Cricket">${TITLE.split(' ').map((w) => `<span class="sp-w">${[...w].map((ch) => `<span class="sp-l">${ch}</span>`).join('')}</span>`).join('')}</div>
      <div class="sp-line"><i></i></div>
      <div class="sp-tag">Fictional players · Real rivalries</div>
      <div class="sp-touch">Phone play is Casual: tap to swing, swipe to aim. Turn the phone sideways for a match.<br>The game plays best in a desktop browser with a keyboard; a phone gives the simpler Casual controls.</div>
      <div id="spIos">For full screen on iPhone: tap Share, then Add to Home Screen, and open the game from its icon.</div>
      <div class="sp-load"><div class="sp-bar"><i id="m-sp-bar"></i></div><div class="sp-prompt" id="m-sp-prompt">Loading</div></div>
      <div class="sp-ver">${VERSION_LABEL}</div>
    </div>
    <div class="mwrap">
      <section class="scr scr-home">
        <header>
          <h1>PRIME TIME CRICKET <span class="ver">${VERSION_LABEL}</span></h1>
          <div class="tag">Fictional players · Real rivalries</div>
        </header>
        <div id="m-banner" class="banner"></div>
        <div class="modes">
          <div class="mode quick" id="m-quick">
            <div class="q-teams"><img id="m-q-a" alt="" /><span>v</span><img id="m-q-b" alt="" /></div>
            <div class="q-info"><span class="mt">Quick match</span><span class="q-sum" id="m-q-sum"></span></div>
            <div class="q-btns"><div id="m-qleague" class="seg" role="group" aria-label="Team type"></div><select id="m-qvenue" class="sel venue-sel" aria-label="Ground"></select><button id="m-play" class="play">Play match <kbd>Space</kbd></button><button id="m-setup" class="seg-btn">Change setup</button></div>
          </div>${modeBtn('daily', 'm-daily')}${modeBtn('nets', 'm-nets')}${modeBtn('series', 'm-series')}${modeBtn('tournament', 'm-tournament')}${modeBtn('challenges', 'm-challenges')}${modeBtn('controls', 'm-help')}${modeBtn('settings', 'm-settings')}
        </div>
        <div id="m-record" class="rec"></div>
      </section>
      <section class="scr scr-setup">
        <div class="shead"><button class="back" id="m-back-setup">&larr; Back</button><h1>Match setup</h1>
          <div class="tabs" id="m-tabs" role="tablist"><button data-tab="teams" class="on" role="tab"><kbd>1</kbd> Teams</button><button data-tab="ground" role="tab"><kbd>2</kbd> Ground</button><button data-tab="rules" role="tab"><kbd>3</kbd> Rules</button></div>
        </div>
        <div class="pane" data-pane="teams">
          <div class="cols">
            <section class="left">
              <div id="m-league" class="seg" role="group" aria-label="Team type"></div>
              <h2>Your team</h2>
              <div id="m-teams" class="grid"></div>
              <h2>Opponent</h2>
              <div id="m-opp" class="chips"></div>
              <h2>Who to watch</h2>
              <div id="m-keys" class="keys"></div>
            </section>
            <section class="right">
              <h2 id="m-squad-title">Squad</h2>
              <table id="m-squad"></table>
              <div class="legend">BAT = timing window · PWR = shot power · BWL = bowling quality</div>
            </section>
          </div>
        </div>
        <div class="pane" data-pane="ground">
          <div class="gwrap">
            <div class="gcard">
              <div class="gart" id="m-gart"></div>
              <div class="gmeta"><b id="m-gname"></b><span id="m-gsub"></span><div class="gtags" id="m-gtags"></div>
                <div class="opt"><span>Ground</span><select id="m-venue" class="sel venue-sel" aria-label="Ground"></select></div></div>
            </div>
            <div class="gcol">
              <div class="orow"><div class="oh"><b>Time of day</b><small id="h-time"></small></div><div id="m-time" class="seg"></div></div>
              <div class="orow"><div class="oh"><b>Weather</b><small id="h-weather"></small></div><div id="m-weather" class="seg" title="Weather changes the swing, seam, turn and bounce, and the light, sky and rain."></div></div>
              <h2>What the pitch does to the ball</h2>
              <div id="m-gauges" class="gauges"></div>
              <div id="m-gline" class="gline"></div>
            </div>
          </div>
        </div>
        <div class="pane" data-pane="rules">
          <div class="rules">
            <div class="orow"><div class="oh"><b>Overs</b><small id="h-overs"></small></div><div id="m-overs" class="seg"></div></div>
            <div class="orow" id="r-fade"><div class="oh"><b>Light changes</b><small id="h-fade"></small></div><div id="m-fade" class="seg"></div></div>
            <div class="orow"><div class="oh"><b>Difficulty</b><small id="h-diff"></small></div><div id="m-diff" class="seg"></div></div>
            <div class="orow"><div class="oh"><b>Pace between balls</b><small id="h-pace"></small></div><div id="m-pace" class="seg"></div></div>
            <div class="orow"><div class="oh"><b>Decision review (DRS)</b><small id="h-drs"></small></div><div id="m-drs" class="seg"></div></div>
            <div class="orow"><div class="oh"><b>Broadcast cards</b><small id="h-gfx"></small></div><div id="m-gfx" class="seg"></div></div>
            <div class="orow"><div class="oh"><b>Commentary ticker</b><small id="h-comm"></small></div><div id="m-comm" class="seg"></div></div>
            <div class="orow"><div class="oh"><b>Pitch wear</b><small id="h-wear"></small></div><div id="m-wear" class="seg"></div></div>
            <div class="orow"><div class="oh"><b>Ball marker</b><small id="h-marker"></small></div><div id="m-marker" class="seg"></div></div>
            <div class="orow"><div class="oh"><b>Camera</b><small id="h-camera"></small></div><div id="m-camera" class="seg"></div></div>
          </div>
        </div>
        <footer class="sumbar">
          <div class="sumtext"><div id="m-sum" class="sum"></div><div id="m-share" class="sharenote" hidden></div><button type="button" id="m-tip" class="tipline" title="Next tip"></button></div>
          <button id="m-copylink" type="button" title="Copy a link to this match setup">Copy link</button>
          <button id="m-play2" class="play">Play match <kbd>Space</kbd></button>
        </footer>
      </section>
      <section class="scr scr-series">
        <div class="shead"><button class="back" id="m-back-series">&larr; Back</button><h1>Series</h1></div>
        <div id="m-sr"></div>
        <div class="setlist" id="m-sr-opts">
          <div class="srow"><div><b>Ground</b><small>Pick one for this match.</small></div><select id="m-sr-venue" class="sel venue-sel" aria-label="Ground"></select></div>
          <div class="srow"><div><b>Time of day</b></div><div id="m-sr-time" class="seg"></div></div>
          <div class="srow"><div><b>Weather</b></div><div id="m-sr-weather" class="seg"></div></div>
          <div class="srow"><div><b>Overs</b></div><div id="m-sr-overs" class="seg"></div></div>
          <div class="srow"><div><b>Difficulty</b></div><div id="m-sr-diff" class="seg"></div></div>
        </div>
        <div class="sr-foot"><button id="m-sr-play" class="play"></button><button id="m-sr-end" type="button" class="seg-btn"></button></div>
        <div class="sr-note">Other options (pace, DRS, camera and so on) are the ones in Match setup and Settings. A match you leave part way starts again from the toss. To move a series to another browser, use the save code in Settings.</div>
      </section>
      <section class="scr scr-tournament">
        <div class="shead"><button class="back" id="m-back-tournament">&larr; Back</button><h1>Tournament</h1></div>
        <div id="m-tn"></div>
        <div class="setlist" id="m-tn-opts">
          <div class="srow"><div><b>Time of day</b><small>The ground, the overs and your opponent are set by the fixture.</small></div><div id="m-tn-time" class="seg"></div></div>
          <div class="srow"><div><b>Difficulty</b></div><div id="m-tn-diff" class="seg"></div></div>
        </div>
        <div class="tn-foot"><button id="m-tn-play" class="play"></button><button id="m-tn-sim" type="button" class="seg-btn"></button><button id="m-tn-rest" type="button" class="seg-btn"></button><button id="m-tn-end" type="button" class="seg-btn"></button></div>
        <div class="sr-note">Other sides' matches are decided from their ratings. A match you leave part way starts again from the toss. One tournament and one series can run side by side. To move a tournament to another browser, use the save code in Settings.</div>
      </section>
      <section class="scr scr-challenges">
        <div class="shead"><button class="back" id="m-back-challenges">&larr; Back</button><h1>One-over challenges</h1></div>
        <div id="m-chlist" class="chlist"></div>
      </section>
      <section class="scr scr-leagues">
        <div class="shead"><button class="back" id="m-back-leagues">&larr; Back</button><h1>Franchise leagues</h1></div>
        <div id="m-lglist" class="lglist"></div>
      </section>
      <section class="scr scr-settings">
        <div class="shead"><button class="back" id="m-back-settings">&larr; Back</button><h1>Settings</h1></div>
        <div class="setlist">
          <div class="srow"><div><b>Sound</b><small>Effects and crowd. M toggles it anywhere.</small></div><div class="seg"><button id="m-sound"></button></div></div>
          <div class="srow"><div><b>Volume</b><small>Everything you hear. Sound Off still mutes it.</small></div><div class="vol"><input type="range" id="m-volume" min="0" max="100" step="5" aria-label="Volume"><output id="m-volume-out"></output></div></div>
          <div class="srow"><div><b>Crowd</b><small>Volume of the crowd noise.</small></div><div id="m-crowd" class="seg"></div></div>
          <div class="srow"><div><b>Crowd detail</b><small>How lively the stands look: sides stand and groan, flags, waves. Low draws fewer people and no flags. Separate from graphics quality.</small></div><div id="m-cdetail" class="seg"></div></div>
          <div class="srow"><div><b>Ground</b><small>Which of the stadiums you play in, or Random. Each city also suggests its own time of day.</small></div><select id="m-svenue" class="sel venue-sel" aria-label="Ground"></select></div>
          <div class="srow"><div><b>Graphics quality</b><small>Auto picks for your computer and steps down if frames get slow. L shows the frame-time overlay in a match.</small></div><div id="m-quality" class="seg"></div></div>
          <div class="srow"><div><b>Motion</b><small>Reduced halves camera shake and flashes.</small></div><div id="m-motion" class="seg"></div></div>
          <div class="srow guide">
            <details>
              <summary><b>How to play each shot</b><small>Keys, footwork and the ball each shot suits.</small></summary>
              <p class="gd-intro">${GUIDE_INTRO}</p>
              <table class="gd-tab"><tr><th>Shot</th><th>Keys</th><th>Foot</th><th>Ball</th><th>Tip</th></tr>${guideRows().map((g) => `<tr><td><b>${g.label}</b></td><td>${g.keys}</td><td>${g.foot}</td><td>${g.ball}</td><td>${g.tip}</td></tr>`).join('')}</table>
            </details>
          </div>
          <div class="srow save">
            <div><b>Save code</b><small>Your series, win/loss record and challenge progress as text. Keep a copy, or paste it into another browser. Settings are not in it.</small></div>
            <textarea id="m-code" rows="3" spellcheck="false" aria-label="Save code" placeholder="Paste a save code here to load it"></textarea>
            <div class="sv-btns"><button id="m-code-copy" type="button" class="seg-btn">Copy my save code</button><button id="m-code-load" type="button" class="seg-btn">Load the pasted code</button></div>
            <div id="m-code-note" class="sv-note" role="status"></div>
            <div id="m-code-confirm" class="sv-confirm" hidden>
              <div>This browser: <b id="m-code-now"></b></div><div>In the code: <b id="m-code-new"></b></div>
              <div class="sv-btns"><button id="m-code-yes" type="button" class="seg-btn warn">Replace what is here</button><button id="m-code-no" type="button" class="seg-btn">Cancel</button></div>
            </div>
          </div>
        </div>
      </section>
    </div>`;

  const $ = (id) => root.querySelector(id);

  function renderTeams() {
    $('#m-teams').innerHTML = teamsOf(cfg.league).map((t) => `
      <button class="card ${t.id === cfg.user ? 'on' : ''}" data-id="${t.id}" aria-pressed="${t.id === cfg.user}">
        <img src="${flagDataURL(t.id)}" alt="${t.name} flag" />
        <span class="nm">${t.name}</span>
        <span class="st">${stars(t.strength)}</span>
      </button>`).join('');
  }
  function renderOpp() {
    $('#m-opp').innerHTML = teamsOf(cfg.league).map((t) => `
      <button class="chip ${t.id === cfg.opp ? 'on' : ''}" data-id="${t.id}" ${t.id === cfg.user ? 'disabled' : ''}
        title="${t.name}" aria-label="${t.name}" aria-pressed="${t.id === cfg.opp}">
        <img src="${flagDataURL(t.id)}" alt="" /><span>${t.id}</span>
      </button>`).join('');
  }
  function renderSquad() {
    const { team, players } = makeRoster(cfg.user);
    $('#m-squad-title').innerHTML = `<img class="mini" src="${flagDataURL(team.id)}" alt="" /> ${team.name} squad <small>(batting order)</small>`;
    const bar = (v) => `<span class="bar" style="--v:${v}%"><i>${v}</i></span>`;
    $('#m-squad').innerHTML =
      '<tr><th></th><th>Player</th><th>Role</th><th>BAT</th><th>PWR</th><th>BWL</th></tr>' +
      players.map((p, i) => `<tr><td class="n">${i + 1}</td><td class="pn">${p.name}${p.hand === 'L' ? ' <small title="left-handed batter">LH</small>' : ''}</td><td class="r">${ROLE[p.role]}${p.type ? ' · ' + p.type : ''}</td>` +
        `<td>${bar(p.bat)}</td><td>${bar(p.power)}</td><td>${bar(p.bowl)}</td></tr>`).join('');
    renderSetupInfo();
  }
  // ---- v8.2: the setup screen explains the depth: who to watch, what the ground does, what each option changes, a tip
  let setupTab = 'teams', tipIdx = Math.floor(Math.random() * TIPS.length);
  function setTab(t) {
    if (!['teams', 'ground', 'rules'].includes(t)) return;
    setupTab = t;
    root.querySelectorAll('#m-tabs button').forEach((b) => { b.classList.toggle('on', b.dataset.tab === t); b.setAttribute('aria-selected', b.dataset.tab === t); });
    root.querySelectorAll('.scr-setup .pane').forEach((p) => { p.hidden = p.dataset.pane !== t; });
  }
  function keysHtml(id) {
    const r = squadReport(makeRoster(id)); if (!r) return '';
    const t = teamById(id);
    const bowlers = r.attack.slice(0, 5).map((a) => `<li><b>${a.short}</b> <small>${a.type}${a.gift ? ' · ' + a.gift.toLowerCase() : ''}</small></li>`).join('');
    return `<div class="key"><div class="kh"><img src="${flagDataURL(id)}" alt="" /> <b>${t.name}</b></div>` +
      `<div class="kl">Best bat: <b>${r.bestBat.short}</b> (BAT ${r.bestBat.bat}) · Hardest hitter: <b>${r.power.short}</b> (PWR ${r.power.power})</div>` +
      `<div class="kl">Left-handers: ${r.lefties.length ? r.lefties.join(', ') : 'none'}</div>` +
      `<div class="kl">Attack: ${r.line}</div><ul>${bowlers}</ul></div>`;
  }
  function renderSetupInfo() {
    const keys = $('#m-keys'); if (!keys) return;
    keys.innerHTML = keysHtml(cfg.user) + keysHtml(cfg.opp);
    // ground card and what the pitch does
    const v = venueById(cfg.venue), rep = groundReport(cfg.venue, cfg.weather);
    $('#m-gart').innerHTML = v ? sceneSvg(v, cfg.time) : '<div class="grand">🎲</div>';
    $('#m-gname').textContent = v ? v.city : 'Random ground';
    $('#m-gsub').textContent = v ? `${v.name} · ${v.country}` : 'A different ground each match';
    $('#m-gtags').innerHTML = v ? [...venueTags(v), cfg.time].map((t) => `<i>${t}</i>`).join('') : '';
    $('#m-gauges').innerHTML = rep.random ? '<div class="gnone">Pick a ground to see its swing, seam, turn, bounce and pace.</div>' : rep.gauges.map((g) => {
      const half = Math.abs(g.fill - 0.5) * 100, side = g.pct >= 0 ? 'pos' : 'neg';
      return `<div class="gauge"><span class="gl">${g.label}</span><span class="gb"><i class="mid"></i><i class="gf ${side}" style="${g.pct >= 0 ? 'left:50%' : `right:50%`};width:${half}%"></i></span><span class="gv">${g.pct > 0 ? '+' : ''}${g.pct}%</span></div>`;
    }).join('');
    $('#m-gline').textContent = [rep.line, rep.weatherLine].filter(Boolean).join(' ');
    $('#h-time').textContent = OPTION_HELP.time[cfg.time] || '';
    $('#h-weather').textContent = weatherHelp(cfg.weather);
    $('#h-overs').textContent = OPTION_HELP.overs[cfg.overs] || '';
    $('#r-fade').style.display = canFade(cfg.overs, cfg.time) ? '' : 'none'; // 20 overs, starting by day or at dusk
    $('#h-fade').textContent = (OPTION_HELP.fade[normalizeFade(cfg.fade)] || '').replace('{from}', cfg.time === 'dusk' ? 'dusk into night' : 'day through dusk into night');
    $('#h-diff').textContent = OPTION_HELP.difficulty[cfg.difficulty] || '';
    $('#h-pace').textContent = OPTION_HELP.pace[cfg.pace] || '';
    $('#h-drs').textContent = OPTION_HELP.drs[cfg.drs] || '';
    $('#h-gfx').textContent = OPTION_HELP.gfx[cfg.gfx] || '';
    $('#h-comm').textContent = OPTION_HELP.commentary[cfg.commentary] || '';
    $('#h-wear').textContent = OPTION_HELP.wear[cfg.wear] || '';
    $('#h-marker').textContent = OPTION_HELP.marker[cfg.marker] || '';
    $('#h-camera').textContent = OPTION_HELP.camera[getCamera ? getCamera() : 'classic'] || '';
    $('#m-sum').textContent = setupSummary(cfg, (d) => difficultyOf(d).label) + ' · ' + (v ? v.city : 'Random ground') + ' · ' + cfg.time + (cfg.weather !== 'clear' ? ' · ' + WEATHER[cfg.weather].label : '');
    $('#m-tip').textContent = 'Tip: ' + tipAt(tipIdx);
  }
  function seg(el, items, current, set) {
    el.innerHTML = items.map(([v, label]) => `<button data-v="${v}" class="${String(v) === String(current) ? 'on' : ''}">${label}</button>`).join('');
    el.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return;
      sound?.init(); sound?.ui();
      set(b.dataset.v);
    };
  }

  // ---- v7.8: ground picker (card grid with a painted preview of each ground)
  let pickerEl = null;
  function openVenuePicker(sel) {
    if (!pickerEl) {
      const st = document.createElement('style');
      st.textContent = `
        .venue-btn{display:flex;align-items:baseline;gap:8px;min-width:190px;padding:8px 12px;background:var(--glass);color:#fff;border:1px solid var(--line);border-radius:10px;font:600 14px system-ui,sans-serif;cursor:pointer;text-align:left}
        .venue-btn:hover{border-color:var(--accent)}.venue-btn small{opacity:.65;font-weight:500}.venue-btn i{margin-left:auto;font-style:normal;opacity:.7}
        #vp{position:fixed;inset:0;z-index:120;display:none;align-items:center;justify-content:center;background:rgba(4,8,16,.72);backdrop-filter:blur(6px)}
        #vp.open{display:flex}
        #vp .vp-box{width:min(980px,94vw);max-height:90vh;display:flex;flex-direction:column;background:#0f1724;border:1px solid var(--line);border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,.6);color:#fff}
        #vp .vp-head{display:flex;gap:12px;align-items:center;padding:14px 18px;border-bottom:1px solid var(--line)}
        #vp .vp-head h3{margin:0;font:700 18px system-ui,sans-serif;flex:none}
        #vp input{flex:1;min-width:0;padding:9px 12px;background:#18243a;color:#fff;border:1px solid var(--line);border-radius:10px;font:500 14px system-ui,sans-serif}
        #vp .vp-x{background:transparent;color:#fff;border:1px solid var(--line);border-radius:8px;padding:6px 11px;cursor:pointer;font:600 13px system-ui,sans-serif}
        #vp .vp-grid{display:grid;grid-auto-rows:max-content;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px;padding:16px 18px 20px;overflow:auto}
        #vp .vp-card{flex:none;display:flex;flex-direction:column;padding:0;background:#16213a;color:#fff;border:2px solid transparent;border-radius:12px;overflow:hidden;cursor:pointer;text-align:left;font:inherit;transition:transform .12s,border-color .12s}
        #vp .vp-card:hover,#vp .vp-card:focus-visible{transform:translateY(-2px);border-color:var(--accent);outline:none}
        #vp .vp-card.on{border-color:var(--accent);box-shadow:0 0 0 2px rgba(120,230,160,.25)}
        #vp .vp-art{flex:none;width:100%;aspect-ratio:16/9;overflow:hidden}#vp .vp-art svg{display:block;width:100%;height:100%}
        #vp .vp-rand{flex:none;aspect-ratio:16/9;width:100%;display:flex;align-items:center;justify-content:center;font-size:44px;background:linear-gradient(135deg,#243a66,#3b2a5e)}
        #vp .vp-meta{padding:9px 11px 11px}#vp .vp-meta b{display:block;font:700 15px system-ui,sans-serif}
        #vp .vp-meta span{display:block;opacity:.7;font:500 12px system-ui,sans-serif;margin-top:2px}
        #vp .vp-tags{display:flex;gap:5px;flex-wrap:wrap;margin-top:7px}
        #vp .vp-cond i{background:rgba(120,190,255,.2)}
        #vp .vp-tags i{font-style:normal;font:600 10.5px system-ui,sans-serif;letter-spacing:.04em;padding:2px 7px;border-radius:99px;background:rgba(255,255,255,.1)}
        #vp .vp-cont{grid-column:1/-1;margin:10px 0 0;padding-bottom:5px;border-bottom:1px solid var(--line);font:700 15px system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--accent)}
        #vp .vp-country{grid-column:1/-1;margin:2px 0 -2px;font:600 13px system-ui,sans-serif;opacity:.75}
        #vp .vp-chips{display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:10px 18px 0}
        #vp .vp-chips b{font:600 11px system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;opacity:.55;margin:0 2px 0 8px}#vp .vp-chips b:first-child{margin-left:0}
        #vp .vp-chip{padding:4px 11px;border-radius:99px;border:1px solid var(--line);background:rgba(255,255,255,.06);color:#fff;font:600 12px system-ui,sans-serif;cursor:pointer}
        #vp .vp-chip.on{background:rgba(120,230,160,.2);border-color:var(--accent)}
        #vp .vp-count{margin-left:auto;font:500 12px system-ui,sans-serif;opacity:.6}
        #vp .vp-none{padding:30px;opacity:.7;text-align:center;grid-column:1/-1}`;
      document.head.appendChild(st);
      pickerEl = document.createElement('div');
      pickerEl.id = 'vp';
      pickerEl.innerHTML = '<div class="vp-box"><div class="vp-head"><h3>Choose a ground</h3><input type="search" placeholder="Search city, country or ground" aria-label="Search grounds"><button class="vp-x" type="button">Close <kbd>Esc</kbd></button></div><div class="vp-chips"></div><div class="vp-grid"></div></div>';
      document.body.appendChild(pickerEl);
    }
    const grid = pickerEl.querySelector('.vp-grid'), input = pickerEl.querySelector('input'), chips = pickerEl.querySelector('.vp-chips');
    const fl = { pitch: 'any', time: 'any' }; // v8.8: filter chips; they combine with the search box and reset each time the picker opens
    const chipRow = (label, key, ids, names) => `<b>${label}</b>` + ids.map((id) => `<button class="vp-chip ${fl[key] === id ? 'on' : ''}" data-k="${key}" data-v="${id}" type="button">${names[id]}</button>`).join('');
    const close = () => { pickerEl.classList.remove('open'); document.removeEventListener('keydown', onKey, true); };
    const choose = (id) => {
      sel.value = id; close(); sel.dispatchEvent(new Event('change'));
      const v = venueById(id); // v8.4: fly down from the country map to the city (not for Random)
      if (v) playMapZoom(v, { reduced: cfg.motion === 'reduced' });
    };
    const draw = () => {
      const q = input.value, cards = [];
      const list = filterVenues(VENUES, { q, pitch: normalizePitch(fl.pitch), time: normalizeTime(fl.time) });
      const filtered = fl.pitch !== 'any' || fl.time !== 'any';
      chips.innerHTML = chipRow('Pitch', 'pitch', PITCH_FILTERS, PITCH_LABEL) + chipRow('Usually', 'time', TIME_FILTERS, TIME_LABEL) + `<span class="vp-count">${list.length} of ${VENUES.length} grounds</span>`;
      if (!filtered && matchesQuery({ city: 'random', country: 'surprise', name: 'any ground', id: 'random' }, q)) {
        cards.push(`<button class="vp-card ${cfg.venue === 'random' ? 'on' : ''}" data-id="random" type="button"><div class="vp-rand">🎲</div><div class="vp-meta"><b>Random ground</b><span>A different ground each match</span></div></button>`);
      }
      const card = (v) => `<button class="vp-card ${cfg.venue === v.id ? 'on' : ''}" data-id="${v.id}" type="button"><div class="vp-art">${sceneSvg(v)}</div><div class="vp-meta"><b>${v.city}</b><span>${v.name} · ${v.country}</span><div class="vp-tags">${venueTags(v).map((t) => `<i>${t}</i>`).join('')}<i>${(v.defaultTime || 'day')}</i></div><div class="vp-tags vp-cond">${conditionTags(v).map((t) => `<i>${t}</i>`).join('')}</div></div></button>`;
      // v8.4: grouped by continent, then country, each A to Z
      for (const g of groupVenues(list)) {
        cards.push(`<h4 class="vp-cont">${g.label}</h4>`);
        for (const c of g.countries) { cards.push(`<h5 class="vp-country">${c.country}</h5>`); for (const v of c.venues) cards.push(card(v)); }
      }
      grid.innerHTML = cards.join('') || '<div class="vp-none">No ground matches. Clear a filter or the search.</div>';
    };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
      if (e.target !== input) e.stopPropagation(); // the menu's own keys (Space, digits) must not fire behind the picker
    };
    input.value = '';
    chips.onclick = (e) => { const c = e.target.closest('.vp-chip'); if (!c) return; sound?.ui(); fl[c.dataset.k] = c.dataset.v; draw(); };
    input.oninput = draw;
    input.onkeydown = (e) => { if (e.key !== 'Escape') e.stopPropagation(); };
    input.onkeyup = (e) => e.stopPropagation();
    pickerEl.querySelector('.vp-x').onclick = close;
    pickerEl.onclick = (e) => { if (e.target === pickerEl) close(); const c = e.target.closest('.vp-card'); if (c) { sound?.ui(); choose(c.dataset.id); } };
    draw();
    document.addEventListener('keydown', onKey, true);
    pickerEl.classList.add('open');
    setTimeout(() => input.focus(), 30);
  }
  function renderOptions() {
    for (const el of [$('#m-overs'), $('#m-sr-overs')]) seg(el, [[2, '2'], [5, '5'], [10, '10'], [20, '20']], cfg.overs, (v) => { cfg.overs = Number(v); persist(); renderOptions(); renderRecord(); });
    seg($('#m-fade'), [['off', 'Off'], ['on', 'On']], normalizeFade(cfg.fade), (v) => { cfg.fade = normalizeFade(v); persist(); renderOptions(); });
    for (const el of [$('#m-diff'), $('#m-sr-diff'), $('#m-tn-diff')]) seg(el, DIFFICULTY_IDS.map((id) => [id, difficultyOf(id).label]), cfg.difficulty, (v) => { cfg.difficulty = v; persist(); renderOptions(); renderRecord(); });
    // v7.4: the Ground picker lives on the Quick match card, in Match setup and in Settings; all three stay in step
    document.querySelectorAll('select.venue-sel').forEach((sel) => {
      if (!sel.options.length) {
        sel.innerHTML = '<option value="random">Random ground</option>' + groupVenues(VENUES).map((g) => `<optgroup label="${g.label}">` + g.countries.flatMap((c) => c.venues.map((v) => `<option value="${v.id}">${c.country} · ${v.city} · ${v.name}</option>`)).join('') + '</optgroup>').join('');
        sel.onchange = () => {
          sound?.init(); sound?.ui();
          cfg.venue = normalizeVenue(sel.value);
          const v = venueById(cfg.venue);
          if (v) cfg.time = v.defaultTime; // each ground suggests its own time of day; the Time buttons still override
          persist(); renderOptions(); onVenue?.(cfg.venue); onWeather?.(cfg.weather); onPreview?.(cfg.time);
        };
        sel.addEventListener('click', (e) => e.stopPropagation());
        sel.addEventListener('keydown', (e) => e.stopPropagation()); // arrow keys and Space belong to the dropdown, not the menu
        // v7.8: the native dropdown is replaced by a button that opens a card grid; the select stays as the hidden source of truth
        sel.style.display = 'none';
        const btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'venue-btn';
        btn.addEventListener('click', (e) => { e.stopPropagation(); sound?.init(); sound?.ui(); openVenuePicker(sel); });
        btn.addEventListener('keydown', (e) => e.stopPropagation());
        sel.after(btn);
      }
      sel.value = cfg.venue;
      if (sel.nextElementSibling && sel.nextElementSibling.classList.contains('venue-btn')) {
        const v = venueById(cfg.venue);
        sel.nextElementSibling.innerHTML = v ? `<b>${v.city}</b><small>${v.country}</small><i>▾</i>` : '<b>Random ground</b><small>surprise me</small><i>▾</i>';
      }
    });
    for (const el of [$('#m-time'), $('#m-sr-time'), $('#m-tn-time')]) seg(el, [['day', 'Day'], ['dusk', 'Dusk'], ['night', 'Night']], cfg.time, (v) => {
      cfg.time = v; persist(); renderOptions(); onPreview?.(v);
    });
    { // v8.1.1: only the weather this ground allows (any, when the ground is random: it is cut down to what the draw allows at the start)
      const vv = venueById(cfg.venue), ok = vv ? vv.weather : WEATHER_IDS;
      cfg.weather = normalizeWeather(cfg.weather, ok);
      for (const el of [$('#m-weather'), $('#m-sr-weather')]) seg(el, ok.map((id) => [id, WEATHER[id].label]), cfg.weather, (v) => { cfg.weather = normalizeWeather(v, ok); persist(); renderOptions(); onWeather?.(cfg.weather); });
    }
    seg($('#m-crowd'), [['off', 'Off'], ['low', 'Low'], ['normal', 'Normal']], cfg.crowd, (v) => {
      cfg.crowd = v; persist(); applyCrowd(); renderOptions();
    });
    if (getCrowdDetail) seg($('#m-cdetail'), CROWD_DETAILS.map((v) => [v, CROWD_DETAIL_LABEL[v]]), getCrowdDetail(), (v) => { onCrowdDetail?.(v); renderOptions(); });
    seg($('#m-marker'), MARKER_SETTINGS.map((v) => [v, MARKER_LABEL[v]]), cfg.marker, (v) => { cfg.marker = normalizeMarker(v); persist(); renderOptions(); });
    seg($('#m-gfx'), GFX_SETTINGS.map((v) => [v, GFX_LABEL[v]]), cfg.gfx, (v) => { cfg.gfx = normalizeGfx(v); persist(); renderOptions(); });
    seg($('#m-comm'), COMMENTARY_SETTINGS.map((v) => [v, COMMENTARY_LABEL[v]]), cfg.commentary, (v) => { cfg.commentary = normalizeCommentary(v); persist(); renderOptions(); });
    seg($('#m-wear'), WEAR_SETTINGS.map((v) => [v, WEAR_LABEL[v]]), cfg.wear, (v) => { cfg.wear = normalizeWear(v); persist(); renderOptions(); });
    seg($('#m-drs'), DRS_SETTINGS.map((v) => [v, DRS_LABEL[v]]), cfg.drs, (v) => { cfg.drs = normalizeDrs(v); persist(); renderOptions(); });
    seg($('#m-pace'), PACES.map((v) => [v, PACE_LABEL[v]]), cfg.pace, (v) => { cfg.pace = normalizePace(v); persist(); renderOptions(); });
    if (getCamera) seg($('#m-camera'), CAMERAS.map((v) => [v, CAMERA_LABEL[v]]), getCamera(), (v) => { onCamera?.(v); renderOptions(); });
    if (getQuality) seg($('#m-quality'), QUALITY_SETTINGS.map((v) => [v, QUALITY_LABEL[v]]), getQuality(), (v) => { onQuality?.(v); renderOptions(); });
    seg($('#m-motion'), [['full', 'Full'], ['reduced', 'Reduced']], cfg.motion, (v) => { cfg.motion = v === 'reduced' ? 'reduced' : 'full'; persist(); renderOptions(); });
    $('#m-sound').textContent = sound?.muted ? 'Off' : 'On';
    $('#m-sound').className = sound?.muted ? '' : 'on';
    $('#m-volume').value = cfg.volume;
    $('#m-volume-out').textContent = `${cfg.volume}%`;
    renderSetupInfo();
  }
  const persist = () => { if (!shared) store.set(cfg); try { renderHome(); } catch {} };

  function recentHtml(r) {
    const rows = recentRows(r.recent, { nameOf: (id) => (teamById(id) ? teamById(id).name : id), cityOf: (id) => (venueById(id) ? venueById(id).city : '') });
    if (!rows.length) return '';
    return '<div class="recent"><h3>Recent matches</h3>' + rows.map((x) => `<div class="rc ${x.outcome}"><i>${x.letter}</i><span>${x.text}${x.where ? ' · ' + x.where : ''}</span><b>${x.score}</b></div>`).join('') + '</div>';
  }
  function renderRecord() {
    const r = getRecord ? getRecord() : null;
    if (!r || !r.played) {
      $('#m-record').innerHTML = '<h2>Your record</h2><div class="recline">No matches played yet. Win the toss, set a target, chase one down.</div>';
      return;
    }
    const st = r.streak > 0 ? `W${r.streak}` : r.streak < 0 ? `L${-r.streak}` : '-';
    const d = r.byDifficulty[cfg.difficulty];
    $('#m-record').innerHTML = '<h2>Your record</h2>' +
      `<div class="recgrid"><div><b>${r.played}</b>Played</div><div><b>${r.won}</b>Won</div><div><b>${r.lost}</b>Lost</div><div><b>${r.tied}</b>Tied</div><div><b>${winPercent(r)}%</b>Win rate</div></div>` +
      recentHtml(r) +
      `<div class="recline">Streak ${st} · ${difficultyOf(cfg.difficulty).label}: ${d.won}W ${d.lost}L ${d.tied}T · best score (${cfg.overs} ov): <b>${r.best[String(cfg.overs)] || 0}</b></div>` +
      (rateText(r) ? `<div class="recline" id="m-boundary">Your boundaries: <b>${rateText(r)}</b></div>` : '');
  }

  $('#m-teams').onclick = (e) => {
    const b = e.target.closest('.card'); if (!b) return;
    sound?.init(); sound?.ui(true);
    cfg.user = b.dataset.id;
    if (cfg.opp === cfg.user) cfg.opp = teamsOf(cfg.league).find((t) => t.id !== cfg.user).id;
    persist(); renderTeams(); renderOpp(); renderSquad();
    if (suggestHome()) refreshGround();
  };
  // a franchise suggests its home ground (the ground picker still overrides it)
  function suggestHome() {
    const hv = venueById(homeGroundOf(cfg.user));
    if (!hv) return false;
    cfg.venue = hv.id; cfg.time = hv.defaultTime; persist();
    return true;
  }
  function refreshGround() { renderOptions(); onVenue?.(cfg.venue); onWeather?.(cfg.weather); onPreview?.(cfg.time); }
  const picks = {};
  function setLeague(v) {
    const lg = normalizeLeague(v); if (lg === cfg.league) return;
    picks[cfg.league] = { user: cfg.user, opp: cfg.opp }; // each league remembers its own pair while the menu is open
    cfg.league = lg;
    const list = teamsOf(lg), was = picks[lg];
    cfg.user = was ? was.user : list[0].id;
    cfg.opp = was ? was.opp : list[1].id;
    const moved = suggestHome();
    persist(); renderLeague(); renderTeams(); renderOpp(); renderSquad();
    if (moved) refreshGround();
  }
  // v8.22: two choices on home and setup; the franchise leagues are on their own screen
  function renderLeague() {
    const fr = cfg.league !== 'intl';
    for (const id of ['#m-league', '#m-qleague']) {
      seg($(id), [['intl', 'International'], ['fr', fr ? `Franchise: ${LEAGUE_LABEL[cfg.league]}` : 'Franchise']], fr ? 'fr' : 'intl', (v) => {
        if (v === 'intl') { setLeague(v); return; }
        leaguesFrom = screen; go('leagues');
      });
    }
  }
  function renderLeagues() {
    // v8.22: each league is a card with its teams' crests (drawn in code), tinted with its first team's colour
    const tint = (t) => `#${(t.primary || 0x2e9e5b).toString(16).padStart(6, '0')}`;
    $('#m-lglist').innerHTML = LEAGUES.filter((l) => l !== 'intl').map((l) => {
      const list = teamsOf(l);
      return `<button type="button" class="lg${l === cfg.league ? ' on' : ''}" data-id="${l}" style="--tint:${tint(list[0])}">` +
        `<span class="lg-top"><b>${LEAGUE_LABEL[l]}</b><i>${l === cfg.league ? 'Selected' : ''}</i></span>` +
        `<span class="lg-sub">${list.length} teams</span>` +
        `<span class="lg-crests">${list.map((t) => `<img src="${flagDataURL(t.id)}" alt="" title="${t.name}" />`).join('')}</span></button>`;
    }).join('');
  }
  $('#m-lglist').onclick = (e) => {
    const b = e.target.closest('.lg'); if (!b) return;
    sound?.init(); sound?.ui(true);
    setLeague(b.dataset.id); go('back');
  };
  $('#m-back-leagues').onclick = () => { sound?.ui(); go('back'); };
  $('#m-opp').onclick = (e) => {
    const b = e.target.closest('.chip'); if (!b || b.disabled) return;
    sound?.init(); sound?.ui();
    cfg.opp = b.dataset.id; persist(); renderOpp(); renderSetupInfo();
  };
  $('#m-tabs').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; sound?.init(); sound?.ui(); setTab(b.dataset.tab); };
  $('#m-tip').onclick = () => { tipIdx++; sound?.ui(); renderSetupInfo(); };
  $('#m-help').onclick = () => { sound?.init(); sound?.ui(); onHelp?.(); };
  $('#m-sound').onclick = () => {
    sound?.init();
    sound?.toggleMute();
    sound?.ui();
    renderOptions();
  };
  $('#m-volume').oninput = (e) => {
    cfg.volume = normalizeVolume(e.target.value);
    sound?.init(); sound?.setVolume(cfg.volume);
    persist(); renderOptions();
  };
  $('#m-volume').onchange = () => sound?.ui(); // a click at the new level
  const startNets = (mode) => { sound?.init(); sound?.ui(true); persist(); onPractice?.({ ...cfg }, mode); };
  // v8.34: one Nets card on the home screen; it opens a small card that picks batting or bowling nets (keys 1 and 2, Esc closes)
  let netsPick = null;
  function openNetsPick() {
    if (!netsPick) {
      netsPick = document.createElement('div');
      netsPick.id = 'netspick';
      netsPick.setAttribute('role', 'dialog'); netsPick.setAttribute('aria-label', 'Choose nets');
      netsPick.innerHTML = `<div class="np-box"><h3>Nets</h3><p>No score and no wickets. Practise, then ${dual('press Esc to leave', 'tap Menu to leave')}.</p>
        <div class="np-row"><button type="button" class="np-btn" data-mode="bat"><span class="mi">${ICON['nets-bat']}</span><b>Batting</b><small>Face a ball machine you set up</small><kbd>1</kbd></button>
        <button type="button" class="np-btn" data-mode="bowl"><span class="mi">${ICON['nets-bowl']}</span><b>Bowling</b><small>Practise line, length and release</small><kbd>2</kbd></button></div>
        <button type="button" class="np-x">Cancel <kbd>Esc</kbd></button></div>`;
      document.body.appendChild(netsPick);
      netsPick.addEventListener('click', (e) => {
        const b = e.target.closest('.np-btn');
        if (b) { closeNetsPick(); startNets(b.dataset.mode); } else if (e.target === netsPick || e.target.closest('.np-x')) { sound?.ui(); closeNetsPick(); }
      });
    }
    netsPick.classList.add('open');
    document.addEventListener('keydown', netsKey, true);
    netsPick.querySelector('.np-btn').focus();
  }
  function closeNetsPick() { if (netsPick) netsPick.classList.remove('open'); document.removeEventListener('keydown', netsKey, true); }
  function netsKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); sound?.ui(); closeNetsPick(); }
    else if (e.key === '1' || e.key === '2') { e.preventDefault(); e.stopPropagation(); closeNetsPick(); startNets(e.key === '1' ? 'bat' : 'bowl'); }
    else if (e.key !== 'Tab' && e.key !== 'Enter' && e.key !== ' ') e.stopPropagation(); // menu keys must not act behind the card
  }
  $('#m-nets').addEventListener('click', () => { sound?.init(); sound?.ui(); openNetsPick(); });
  const start = () => {
    sound?.init(); sound?.ui(true); persist();
    const seed = shared ? shared.seed : nextSeed;
    nextSeed = null;
    onStart({ ...cfg }, seed != null ? { seed } : {});
    if (shared) leaveShared(false);
  };
  $('#m-play').onclick = start;
  $('#m-play2').onclick = start;

  function renderBanner() {
    const v = venueById(cfg.venue), w = WEATHER[cfg.weather];
    const m = bannerModel({ userName: teamById(cfg.user).name, oppName: teamById(cfg.opp).name, venue: v, time: cfg.time, weatherLabel: w ? w.label : '', overs: cfg.overs });
    $('#m-banner').innerHTML = `<div class="bn-t"><i style="background:#${(teamById(cfg.user).primary || 0x2e9e5b).toString(16).padStart(6, '0')}"></i><b>${m.title}</b></div><div class="bn-w">${m.where}</div><div class="bn-s">${m.sub}</div>`;
  }
  function renderChallenges() {
    const done = getProgress ? getProgress() : {};
    const row = (ch) => {
      const e = done[ch.id];
      return `<button type="button" class="ch${e && e.passed ? ' done' : ''}" data-id="${ch.id}"><b>${ch.title}</b><span>${goalText(ch)}</span>` +
        `<i>${difficultyOf(ch.difficulty).label}<br />${e ? (e.passed ? 'Passed' : `${e.tries} ${e.tries === 1 ? 'try' : 'tries'}`) : 'Not tried'}</i></button>`;
    };
    $('#m-chlist').innerHTML = [['bat', 'Batting'], ['bowl', 'Bowling']].map(([role, label]) => `<h2>${label}</h2>` + CHALLENGES.filter((ch) => ch.role === role).map(row).join('')).join('');
  }
  $('#m-chlist').onclick = (e) => {
    const b = e.target.closest('.ch'); if (!b) return;
    sound?.init(); sound?.ui(true); persist(); onChallenge?.(b.dataset.id);
  };
  // ---- v8.19: series (src/modes/series.js). main.js owns the saved series; this screen starts it, shows it and picks each match.
  let draft = null, endArmed = false;
  const teamName = (id) => (teamById(id) ? teamById(id).name : id);
  const flagImg = (id) => `<img src="${flagDataURL(id)}" alt="" />`;
  function matchRow(m, i) {
    const v = venueById(m.venue);
    const word = m.outcome === 'won' ? 'Won' : m.outcome === 'lost' ? 'Lost' : 'Tied';
    return `<div class="rc ${m.outcome}"><i>${word[0]}</i><span>Match ${i + 1}${v ? ' · ' + v.city : ''} · ${m.overs} ov · ${difficultyOf(m.difficulty).label}</span><b>${m.userRuns}/${m.userWickets} - ${m.oppRuns}/${m.oppWickets}</b></div>`;
  }
  function renderSeries() {
    const s = getSeries?.(), play = $('#m-sr-play'), end = $('#m-sr-end');
    endArmed = false;
    if (!s) {
      if (!draft) draft = { user: cfg.user, opp: cfg.opp, length: 3 };
      const options = (lg, current, skip) => teamsOf(lg).filter((t) => t.id !== skip).map((t) => `<option value="${t.id}" ${t.id === current ? 'selected' : ''}>${t.name}</option>`).join('');
      const league = leagueOf(draft.user);
      $('#m-sr').innerHTML = '<div class="setlist">' +
        `<div class="srow"><div><b>Your team</b><small>Both teams stay the same for the whole series.</small></div><select id="m-sr-user" class="sel">${LEAGUES.map((l) => `<optgroup label="${LEAGUE_LABEL[l]}">${options(l, draft.user)}</optgroup>`).join('')}</select></div>` +
        `<div class="srow"><div><b>Opponent</b></div><select id="m-sr-opp" class="sel">${options(league, draft.opp, draft.user)}</select></div>` +
        '<div class="srow"><div><b>Length</b><small>It ends as soon as one side cannot be caught.</small></div><div id="m-sr-len" class="seg"></div></div></div>';
      seg($('#m-sr-len'), SERIES_LENGTHS.map((n) => [n, `Best of ${n}`]), draft.length, (v) => { draft.length = Number(v); renderSeries(); });
      $('#m-sr-user').onchange = (e) => {
        draft.user = e.target.value;
        if (leagueOf(draft.opp) !== leagueOf(draft.user) || draft.opp === draft.user) draft.opp = teamsOf(leagueOf(draft.user)).find((t) => t.id !== draft.user).id;
        renderSeries();
      };
      $('#m-sr-opp').onchange = (e) => { draft.opp = e.target.value; };
      for (const sel of $('#m-sr').querySelectorAll('select')) sel.onkeydown = (e) => e.stopPropagation();
      $('#m-sr-opts').hidden = true;
      play.innerHTML = 'Start series <kbd>Space</kbd>';
      end.hidden = true;
      return;
    }
    const st = seriesState(s);
    const names = { user: teamName(s.user), opp: teamName(s.opp) };
    const champ = st.winner === 'user' ? s.user : st.winner === 'opp' ? s.opp : null;
    $('#m-sr').innerHTML =
      (st.over ? `<div class="sr-win ${st.winner}">${champ ? flagImg(champ) : ''}<b>${champ ? `${teamName(champ)} win the series` : 'Series drawn'}</b><span>${st.winner === 'user' ? 'Your trophy.' : st.winner === 'opp' ? 'They take it this time.' : 'Honours even.'}</span></div>` : '') +
      `<div class="sr-score"><div>${flagImg(s.user)}<span>${names.user}</span></div><b>${st.userWins} - ${st.oppWins}</b><div>${flagImg(s.opp)}<span>${names.opp}</span></div></div>` +
      `<div class="sr-line">Best of ${s.length} · ${st.over ? scoreLine(s, names) : `${scoreLine(s, names)} · match ${st.next} next`}</div>` +
      (s.matches.length ? `<div class="recent">${s.matches.map(matchRow).join('')}</div>` : '');
    $('#m-sr-opts').hidden = st.over;
    play.innerHTML = st.over ? 'New series <kbd>Space</kbd>' : `Play match ${st.next} <kbd>Space</kbd>`;
    end.hidden = st.over;
    end.textContent = 'Abandon series';
  }
  function seriesGo() {
    const s = getSeries?.();
    sound?.init(); sound?.ui(true);
    if (!s) { onSeriesNew?.(draft); renderSeries(); return; }
    if (seriesState(s).over) { onSeriesEnd?.(); draft = null; renderSeries(); return; }
    persist(); onSeriesPlay?.({ ...cfg });
  }
  $('#m-sr-play').onclick = seriesGo;
  $('#m-sr-end').onclick = () => {
    sound?.ui();
    if (!endArmed) { endArmed = true; $('#m-sr-end').textContent = 'Click again to abandon it'; return; }
    onSeriesEnd?.(); draft = null; renderSeries();
  };

  // ---- v8.33: tournaments (src/modes/tournament.js). The game owns the saved tournament; this screen starts it, shows it and plays each fixture.
  let tdraft = null, tnArmed = null;
  function renderTournament() {
    const t = getTournament?.(), play = $('#m-tn-play'), sim = $('#m-tn-sim'), rest = $('#m-tn-rest'), end = $('#m-tn-end');
    tnArmed = null;
    rest.textContent = 'Sim to the end'; end.textContent = t && t.done ? 'Close' : 'Abandon tournament';
    if (!t) {
      if (!tdraft) tdraft = { kind: 'cup', league: 'ipl', user: leagueOf(cfg.user) === 'intl' ? cfg.user : 'IND', host: 'India', overs: cfg.overs };
      const cup = tdraft.kind === 'cup';
      const sides = cup ? teamsOf('intl') : teamsOf(tdraft.league);
      if (!sides.some((x) => x.id === tdraft.user)) tdraft.user = sides[0].id;
      const inField = !cup || cupField(tdraft.user).includes(tdraft.user);
      $('#m-tn').innerHTML = '<div class="setlist">' +
        '<div class="srow"><div><b>Competition</b><small>The cup has 16 sides in four groups, a Super stage, semi-finals and a final. The league is one table, then semi-finals and a final.</small></div><div id="m-tn-kind" class="seg"></div></div>' +
        (cup ? '' : `<div class="srow"><div><b>League</b><small>${LEAGUE_COMPETITION[tdraft.league]}: one table, then semi-finals and a final. Each match is at the home side's ground.</small></div><select id="m-tn-league" class="sel">${Object.keys(LEAGUE_COMPETITION).map((l) => `<option value="${l}" ${l === tdraft.league ? 'selected' : ''}>${LEAGUE_LABEL[l]}</option>`).join('')}</select></div>`) +
        `<div class="srow"><div><b>Your team</b>${cup && !inField ? '<small>Not among the sixteen best sides: you would take the last place.</small>' : ''}</div><select id="m-tn-user" class="sel">${sides.map((x) => `<option value="${x.id}" ${x.id === tdraft.user ? 'selected' : ''}>${x.name}</option>`).join('')}</select></div>` +
        (cup ? `<div class="srow"><div><b>Host country</b><small>Matches are spread over its grounds, the semi-finals and final on the biggest.</small></div><select id="m-tn-host" class="sel">${CUP_HOSTS.map((h) => `<option ${h === tdraft.host ? 'selected' : ''}>${h}</option>`).join('')}</select></div>` : '') +
        '<div class="srow"><div><b>Overs</b><small>The same in every match.</small></div><div id="m-tn-overs" class="seg"></div></div></div>';
      seg($('#m-tn-kind'), [['cup', 'World Cup'], ['league', 'League']], tdraft.kind, (v) => { tdraft.kind = v; tdraft.user = v === 'cup' ? 'IND' : teamsOf(tdraft.league)[0].id; renderTournament(); });
      seg($('#m-tn-overs'), OVERS_CHOICES.map((n) => [n, String(n)]), tdraft.overs, (v) => { tdraft.overs = Number(v); renderTournament(); });
      if (!cup) $('#m-tn-league').onchange = (e) => { tdraft.league = e.target.value; tdraft.user = teamsOf(tdraft.league)[0].id; renderTournament(); };
      $('#m-tn-user').onchange = (e) => { tdraft.user = e.target.value; renderTournament(); };
      if (cup) $('#m-tn-host').onchange = (e) => { tdraft.host = e.target.value; };
      for (const sel of $('#m-tn').querySelectorAll('select')) sel.onkeydown = (e) => e.stopPropagation();
      $('#m-tn-opts').hidden = true;
      play.innerHTML = 'Start tournament <kbd>Space</kbd>';
      sim.hidden = rest.hidden = end.hidden = true;
      return;
    }
    const live = !t.done && !!userFixture(t);
    $('#m-tn').innerHTML = activeHTML(t).replace(/(<table class="tn-table">[\s\S]*)$/, (m) => `<div class="tn-tables">${m}</div>`);
    $('#m-tn-opts').hidden = !live;
    play.innerHTML = t.done ? 'New tournament <kbd>Space</kbd>' : live ? 'Play match <kbd>Space</kbd>' : 'Finish tournament <kbd>Space</kbd>';
    sim.hidden = !live; sim.textContent = 'Sim my match';
    rest.hidden = t.done; end.hidden = false;
  }
  function tournamentGo() {
    const t = getTournament?.();
    sound?.init(); sound?.ui(true);
    if (!t) { onTournamentNew?.(tdraft); tdraft = null; renderTournament(); return; }
    if (t.done) { onTournamentEnd?.(); tdraft = null; renderTournament(); return; }
    if (!userFixture(t)) { onTournamentSimRest?.(); renderTournament(); return; }
    persist(); onTournamentPlay?.({ ...cfg });
  }
  const armed = (key, el, text, run) => { if (tnArmed !== key) { tnArmed = key; el.textContent = text; return; } tnArmed = null; run(); renderTournament(); };
  $('#m-tn-play').onclick = tournamentGo;
  $('#m-tn-sim').onclick = () => { sound?.ui(); onTournamentSim?.(); renderTournament(); };
  $('#m-tn-rest').onclick = () => { sound?.ui(); armed('rest', $('#m-tn-rest'), 'Click again to sim everything', () => onTournamentSimRest?.()); };
  $('#m-tn-end').onclick = () => { sound?.ui(); armed('end', $('#m-tn-end'), 'Click again to abandon it', () => { onTournamentEnd?.(); tdraft = null; }); };

  // ---- v8.19: the save code (src/modes/savecode.js). Loading one replaces what is here, after showing both.
  {
    const box = $('#m-code'), note = (t) => { $('#m-code-note').textContent = t; };
    let pending = null;
    const cancel = () => { pending = null; $('#m-code-confirm').hidden = true; };
    box.onkeydown = box.onkeyup = (e) => e.stopPropagation(); // typing here must not drive the menu
    box.oninput = () => { cancel(); note(''); };
    $('#m-code-copy').onclick = () => {
      sound?.ui(); cancel();
      box.value = getSaveCode();
      box.select();
      const manual = () => note('Press Cmd+C or Ctrl+C to copy the selected code.');
      try { navigator.clipboard.writeText(box.value).then(() => note('Copied. Paste it somewhere safe.'), manual); } catch { manual(); }
    };
    $('#m-code-load').onclick = () => {
      sound?.ui(); cancel();
      const res = readSaveCode(box.value);
      if (!res.ok) { note(box.value.trim() ? res.error : 'Paste a save code in the box first.'); return; }
      pending = res.data; note('');
      $('#m-code-now').textContent = saveSummary(getSaveData());
      $('#m-code-new').textContent = saveSummary(res.data);
      $('#m-code-confirm').hidden = false;
    };
    $('#m-code-no').onclick = () => { sound?.ui(); cancel(); };
    $('#m-code-yes').onclick = () => {
      if (!pending) return;
      sound?.ui(true); onImport?.(pending); cancel(); box.value = ''; draft = null; tdraft = null; renderRecord(); note('Loaded.');
    };
  }

  // v9.0: the daily match and share links. A loaded setup replaces cfg while the setup screen is open; Back or Play puts the player's own setup back,
  // and nothing of it is saved meanwhile. `shared.seed` is the match seed Play will use.
  let shared = null, nextSeed = null, openSetupAfterSplash = false;
  function applySetup(s) {
    cfg.league = s.league; cfg.user = s.user; cfg.opp = s.opp; cfg.venue = s.venue; cfg.overs = s.overs;
    cfg.difficulty = s.difficulty; cfg.time = s.time; cfg.weather = s.weather;
    renderLeague(); renderTeams(); renderOpp(); renderSquad(); renderOptions(); renderHome();
  }
  function renderShareNote() {
    const el = $('#m-share'); if (!el) return;
    el.hidden = !shared;
    if (shared) el.textContent = shareNote(shared, VERSION);
  }
  function enterShared(info, setup) {
    const s = cleanSetup(setup); if (!s) return false;
    if (!shared) info.backup = { ...cfg }; else info.backup = shared.backup;
    shared = info; nextSeed = null;
    applySetup(s); refreshGround(); renderShareNote();
    return true;
  }
  function leaveShared(refresh) {
    if (!shared) return;
    Object.assign(cfg, shared.backup);
    shared = null; renderShareNote();
    renderLeague(); renderTeams(); renderOpp(); renderSquad(); renderOptions(); renderHome();
    if (refresh) refreshGround();
  }
  function openDaily() {
    const d = dailyMatch(dateKey(), VERSION);
    if (enterShared({ kind: 'daily', date: d.date, seed: d.seed, build: VERSION }, d.setup)) { setTab('teams'); go('setup'); }
  }
  function copyLink() {
    const s = cleanSetup(cfg); if (!s) return;
    const seed = shared ? shared.seed : (nextSeed = nextSeed == null ? randomSeed() : nextSeed);
    const url = location.href.split('#')[0] + makeShareHash({ setup: s, seed, build: VERSION });
    const el = $('#m-share');
    const done = (msg) => { el.hidden = false; el.textContent = msg; };
    const shown = () => done(`Copy this link: ${url}`);
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(() => done('Link copied. Whoever opens it gets this setup and the same seed.'), shown);
    else shown();
  }

  const renderHome = () => {
    renderBanner();
    const a = $('#m-q-a'), b2 = $('#m-q-b');
    a.src = flagDataURL(cfg.user); b2.src = flagDataURL(cfg.opp);
    { const d = dailyMatch(dateKey(), VERSION).setup, v = venueById(d.venue), dm = $('#m-daily .mb'); if (dm) dm.textContent = `${teamById(d.user).name} v ${teamById(d.opp).name} · ${d.overs} ov · ${v ? v.city : ''}`; }
    { const v = venueById(cfg.venue); $('#m-q-sum').textContent = setupSummary(cfg, (d) => difficultyOf(d).label) + ' · ' + (v ? v.city : 'Random ground'); }
  };
  let screen = 'home', leaguesFrom = 'home';
  let splashT0 = 0, splashRaf = 0, splashReady = false, splashDone = false;
  const go = (action) => {
    let to = nextScreen(screen, action, leaguesFrom);
    if (action === 'continue' && screen === 'splash' && to === 'home' && openSetupAfterSplash) { openSetupAfterSplash = false; to = 'setup'; setTab('teams'); }
    if (action === 'back' && screen === 'setup' && shared) leaveShared(true);
    if (to === screen) return;
    screen = to;
    root.dataset.screen = screen;
    document.body.classList.toggle('splashing', screen === 'splash');
    if (screen === 'home') { renderHome(); renderRecord(); }
    if (screen === 'challenges') renderChallenges();
    if (screen === 'series') renderSeries();
    if (screen === 'tournament') renderTournament();
    if (screen === 'leagues') renderLeagues();
    if (screen !== 'splash') cancelAnimationFrame(splashRaf);
  };
  const setScreen = (name) => { screen = name === 'splash' ? 'splash' : name; root.dataset.screen = screen; document.body.classList.toggle('splashing', screen === 'splash'); if (screen === 'home') { renderHome(); renderRecord(); } if (screen === 'challenges') renderChallenges(); if (screen === 'series') renderSeries(); if (screen === 'tournament') renderTournament(); if (screen === 'leagues') renderLeagues(); };
  const splashLetters = [...root.querySelectorAll('.sp-l')];
  function splashFrame(now) {
    if (screen !== 'splash') return;
    if (!splashT0) splashT0 = now;
    const m = splashModel((now - splashT0) / 1000, { ready: splashReady, reduced: cfg.motion === 'reduced', letters: splashLetters.length });
    splashLetters.forEach((el, i) => el.classList.toggle('in', i < m.reveal));
    $('#m-sp-bar').style.width = `${Math.round(m.progress * 100)}%`;
    if (m.canContinue && !splashDone) { splashDone = true; $('#m-sp-prompt').textContent = document.body.classList.contains('touch-only') ? 'Tap to continue' : 'Press any key or click'; root.classList.add('sp-ready'); }
    splashRaf = requestAnimationFrame(splashFrame);
  }
  const startSplash = () => {
    setScreen('splash'); splashDone = false; splashT0 = 0; root.classList.remove('sp-ready');
    $('#m-sp-prompt').textContent = 'Loading';
    splashRaf = requestAnimationFrame(splashFrame);
  };
  $('#m-splash').addEventListener('click', () => { if (splashDone) { sound?.init(); sound?.ui(true); go('continue'); } });
  $('#m-setup').onclick = () => { sound?.init(); sound?.ui(); go('setup'); };
  $('#m-daily').onclick = () => { sound?.init(); sound?.ui(); openDaily(); };
  $('#m-copylink').onclick = () => { sound?.ui(); copyLink(); };
  $('#m-settings').onclick = () => { sound?.init(); sound?.ui(); go('settings'); };
  $('#m-challenges').onclick = () => { sound?.init(); sound?.ui(); go('challenges'); };
  $('#m-back-challenges').onclick = () => { sound?.ui(); go('back'); };
  $('#m-series').onclick = () => { sound?.init(); sound?.ui(); go('series'); };
  $('#m-back-series').onclick = () => { sound?.ui(); go('back'); };
  $('#m-tournament').onclick = () => { sound?.init(); sound?.ui(); go('tournament'); };
  $('#m-back-tournament').onclick = () => { sound?.ui(); go('back'); };
  $('#m-back-setup').onclick = () => { sound?.ui(); go('back'); };
  $('#m-back-settings').onclick = () => { sound?.ui(); go('back'); };

  renderLeague(); renderTeams(); renderOpp(); renderSquad(); renderOptions(); renderRecord(); renderHome(); setTab('teams');
  root.dataset.screen = 'home';
  { // a share link in the address opens the setup screen pre-filled once the splash is done; the hash is removed so a reload does not apply it again
    const r = readShare(location.hash);
    if (r.ok && enterShared({ kind: 'link', seed: r.seed, build: r.build }, r.setup)) { openSetupAfterSplash = true; try { history.replaceState(null, '', location.pathname + location.search); } catch {} }
  }
  onPreview?.(cfg.time);
  onWeather?.(cfg.weather);

  return {
    get config() { return { ...cfg }; },
    get screen() { return screen; },
    start,
    // 'splash' | 'home' | 'setup' | 'settings'
    go: (name) => (name === 'splash' ? startSplash() : setScreen(name)),
    setReady() { splashReady = true; },
    // Menu key handling: returns true when the key was used (Space/Enter plays, Escape goes back, any key ends the splash).
    onKey(key) {
      if (screen === 'setup' && ['1', '2', '3'].includes(key)) { setTab(['teams', 'ground', 'rules'][+key - 1]); sound?.ui(); return true; }
      const a = menuKeyAction(screen, key);
      if (a === 'continue') { if (splashDone) { sound?.init(); sound?.ui(true); go('continue'); } return true; }
      if (a === 'play') { if (screen === 'series') seriesGo(); else if (screen === 'tournament') tournamentGo(); else start(); return true; }
      if (a === 'back') { sound?.ui(); go('back'); return true; }
      return false;
    },
    show() { root.classList.add('show'); document.body.classList.add('in-menu'); if (screen !== 'splash') setScreen('home'); renderOptions(); renderRecord(); renderHome(); },
    hide() { root.classList.remove('show'); document.body.classList.remove('in-menu'); },
    refresh: renderOptions,
    setTime(v) { cfg.time = v; persist(); renderOptions(); },
    setMarker(v) { cfg.marker = normalizeMarker(v); persist(); renderOptions(); },
  };
}
