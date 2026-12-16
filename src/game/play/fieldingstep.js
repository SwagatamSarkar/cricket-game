// Split out of main.js (v8.32): the hit, fielding, cover and running between the wickets.
import { AI_PLACE_SD, CATCH_RADIUS, FIELDER_ACCEL, FIELDER_SPEED, MATCHUP_WINDOW, NET, RED, SPOT_FAR, SPOT_NEAR, _p, _rs, allFielders, ball, ballMesh, batAssist, batSgn, bowler, bowlerAnim, coach, dbg, drsOn, farStumps, fielderReaction, forcedShot, fx, fxOn, fxr, gatherOff, holdBall, humanBats, innings, joinWhy, keeper, latOf, nearStumps, runners, showTiming, smooth01, sound, tipOf } from '../context.js';
import { MIN_CATCH_CHANCE, RUN_REACT, THROW_RELEASE, THROW_SPEED, catchChance, chooseInterceptor, interceptPoint, overthrowChance, resolveRunning, runTime, shouldSetOff, spillBall, throwAccuracy } from '../../fielding/fielding.js';
import { S } from '../state.js';
import { placeRoles } from '../flow/matchsetup.js';
import { BAT_Z, BOUNDARY, BOWL_Z, computeShot, predictLanding } from '../../ball/physics.js';
import { rand } from '../../core/rng.js';
import { setupFit } from '../../ai/setup.js';
import { aiMoveEdgeOf } from '../../ball/edges.js';
import { poseOf } from '../../batting/shots.js';
import { flawFor } from '../../batting/mistime.js';
import { connectProfile, connectTier } from '../../render/connect.js';
import { finishDelivery, fxTrigger, runResult, startDiveSlide, stepDiveSlide } from './ballplay.js';
import { setState } from '../flow/session.js';
import { gradeTiming, withMs } from '../../batting/timing.js';
import { explainShot } from '../../batting/batting.js';
import { suitedShots, suitedText } from '../../batting/suited.js';
import { MISFIELD_DELAY, catchMoveAdj, gatherStyle, gatherTime, misfieldChance, stopRadius } from '../../fielding/gather.js';
import { trackEdge, umpireEdge } from '../../umpiring/drs.js';
import { beginReview } from './review.js';
import { awarenessOf, runChoice } from '../../ai/ai.js';
import { aiRunRisk } from '../../match/match.js';
import { BACKUP_GATHER, BACKUP_RELEASE, BACKUP_SPEED, OVER_ROLL, chooseBackUp, chooseCover, coverSpeed, coverSpot, overrunSpot } from '../../fielding/cover.js';
import * as THREE from 'three';
import { knockStumps } from '../view/environment.js';

// Position and heading of a runner at run-clock time `tau`, for `n` attempted runs.
function runState(isStriker, tau, n, out, turn = false) {
  const A = isStriker ? SPOT_NEAR : SPOT_FAR;
  const B = isStriker ? SPOT_FAR : SPOT_NEAR;
  let from = A, to = A, p = 0, moving = false;
  for (let i = 1; i <= n; i++) {
    const s = i === 1 ? RUN_REACT : runTime(i - 1);
    const e = runTime(i);
    const a = i % 2 === 1 ? A : B, b = i % 2 === 1 ? B : A;
    if (tau < s) { from = a; to = a; break; }
    if (tau <= e) {
      from = a; to = b; p = (tau - s) / (e - s); moving = true;
      if (turn && i === n) { if (p < 0.5) p *= 0.9; else { from = b; to = a; p = 1 - 0.9 * (1 - p); } } // v8.3: set off, get 45% of the way, turn and go back to the end he left
      break;
    }
    from = b; to = b;
    if (turn && i === n) { from = a; to = a; } // a turned-back run ends where it began
  }
  const eased = p * 0.6 + smooth01(p) * 0.4;
  out.pos.lerpVectors(from, to, eased);
  out.pos.x += (isStriker ? 0 : 0.9) * Math.sin(Math.PI * p); // separate lanes so they pass each other
  out.heading = Math.atan2(to.x - from.x, to.z - from.z);
  out.moving = moving;
  return out;
}
function startRunners() {
  runners.active = true; runners.mode = 'go'; runners.tau = RUN_REACT; runners.n = 3; runners.frozen = false; runners.turn = false;
}
export function abortRunners() {
  if (!runners.active || runners.mode === 'return') return;
  runners.start[0].copy(S.strikerRig.root.position);
  runners.start[1].copy(S.nonRig.root.position);
  runners.rigs = [S.strikerRig, S.nonRig];
  runners.mode = 'return'; runners.t = 0;
}
export function updateRunners(dt) {
  if (!runners.active) return;
  if (runners.mode === 'return') {
    runners.t += dt;
    const u = smooth01(runners.t / 1.0);
    const spots = [SPOT_NEAR, SPOT_FAR];
    runners.rigs.forEach((rig, i) => {
      if (rig.mode === 'out' || rig.mode === 'milestone') return; // v7.11: a dismissed batter walks off; a centurion salutes
      _p.lerpVectors(runners.start[i], spots[i], u);
      const d = spots[i].clone().sub(runners.start[i]);
      rig.root.position.copy(_p);
      if (u < 1 && d.lengthSq() > 0.01) { rig.setMode('run'); rig.root.rotation.y = Math.atan2(d.x, d.z); } else rig.setMode('rest');
    });
    if (runners.t >= 1.0) { runners.active = false; placeRoles(); }
    return;
  }
  if (!runners.frozen) runners.tau += dt;
  [[S.strikerRig, true], [S.nonRig, false]].forEach(([rig, isStriker]) => {
    if (rig.mode === 'out' || rig.mode === 'milestone') return;
    runState(isStriker, runners.tau, runners.n, _rs, runners.turn);
    rig.root.position.copy(_rs.pos);
    if (_rs.moving && !runners.frozen) { rig.setMode('run'); rig.root.rotation.y = _rs.heading; }
    else { rig.setMode('rest'); rig.root.rotation.y = rig.root.position.z > 0 ? Math.PI : 0; }
  });
}
export function registerHit(t, ms = null) { // ms: your own timing, shown in the readout
  if (typeof dbg.hitT === 'number') t = dbg.hitT; // debugging aid: force the timing of the next hits
  const hsg = batSgn();
  const relX = (ball.x - S.strikerRig.root.position.x) * hsg; // batter-relative: + = his off side
  const shot = computeShot({
    t, aim: S.swing.aim * hsg, loft: S.swing.loft, ballSpeed: S.ballSpeed, power: S.swing.ai ? S.powerMul * (S.ai && S.ai.plan.power != null ? S.ai.plan.power : 1) : S.powerMul * batAssist().power,
    defend: S.swing.defend, ballY: ball.y, ballX: relX, spin: S.bowlerKind === 'spin',
    pitchLen: S.pitchLen, move: S.moveNow, force: S.swing.ai ? null : forcedShot(),
    advance: S.swing.advance ? 1 : 0, rnd: dbg.shotRnd || rand, strengths: S.batStrengths, v8off: dbg.v8off || null, setup: dbg.v8off && dbg.v8off.setup ? 0 : setupFit(S.setupNow.score),
    ...(S.swing.ai ? { moveEdge: aiMoveEdgeOf(S.cfg.difficulty), placeSd: AI_PLACE_SD[S.cfg.difficulty] ?? AI_PLACE_SD.medium } : { edgeFrom: batAssist().edgeFrom, edgeMax: batAssist().edgeMax, moveEdge: batAssist().moveEdge }),
    moveDir: Math.sign((S.variation.swing || 0) + (S.variation.turn || 0)) * hsg, moveEdgeMul: 1 + MATCHUP_WINDOW * S.matchupNow, // v7.9.1: movement edges follow the movement (away = outside edge)
  });
  if (hsg < 0) shot.vel[0] = -shot.vel[0]; // back to world x (the physics ran on the batter's own off side)
  S.strikerRig.setContact({
    x: ball.x, y: ball.y, z: ball.z, type: poseOf(shot.type), foot: shot.foot,
    theta: shot.edge ? 0 : Math.atan2(shot.vel[0], -shot.vel[2]),
    flaw: dbg.v8off && dbg.v8off.mistime ? null : flawFor({ t, mishitKind: shot.mishit ? shot.mishitKind : null, edge: !!shot.edge }),
  });
  const tier = connectTier({ t, mishit: shot.mishit, edge: shot.edge });
  const prof = connectProfile(tier, { vel: shot.vel, type: shot.type });
  const pf = fxTrigger(prof, ball.x, ball.y, ball.z);
  sound.batHit(shot.quality, shot.mishit || shot.edge, pf ? prof.sound : null);
  if (pf) fxr.startTrail({ life: pf.trail * 0.5, color: prof.color, width: 0.1 + 0.12 * pf.trail, streak: tier === 'great' || tier === 'perfect' });
  else fxr.clearTrail();
  ball.vx = shot.vel[0]; ball.vy = shot.vel[1]; ball.vz = shot.vel[2];
  ball.bounces = 0;
  ball.onPitch = false;
  ball.ax = 0; ball.turn = 0;
  const land = predictLanding(ball);

  // Anyone who could plausibly reach it chases; the nearest to the landing spot goes first.
  const forward = land.z < BAT_Z - 3;
  const candidates = allFielders.filter((f) => (forward ? !f.behind : true));
  const sorted = [...candidates].sort((a, b) =>
    Math.hypot(a.mesh.position.x - land.x, a.mesh.position.z - land.z) -
    Math.hypot(b.mesh.position.x - land.x, b.mesh.position.z - land.z));
  // v6.6: the fielder who can actually reach the ball's path first goes for it (not just whoever stands nearest the landing spot)
  const fpos = (f) => [f.mesh.position.x, f.mesh.position.z];
  const meetIc = chooseInterceptor({ x: ball.x, y: ball.y, z: ball.z, vx: ball.vx, vy: ball.vy, vz: ball.vz, bounces: 0 }, candidates.map(fpos));
  for (const f of allFielders) f.vNow = 0;
  S.hitInfo = {
    time: 0, chaser: meetIc ? candidates[meetIc.index] : sorted[0], meet: meetIc ? { x: meetIc.x, z: meetIc.z } : null, landing: land, mishit: shot.mishit, edge: shot.edge, shot,
    rolled: new Set(), near: new Map(), dived: false, dive: null, went: false,
    six: !shot.edge && Math.hypot(land.x, land.z) > BOUNDARY + 1 && !(dbg.v8off && dbg.v8off.sixcam), // v8.7.2: flight carries the rope (sixes camera)
  };
  // v6.3: a ball hit behind the batter (an edge, a late cut) goes to whoever stands where it flies: the slips, gully or keeper
  if (shot.edge || land.z > BAT_Z - 1) {
    const bf = allFielders.filter((f) => f.behind);
    const ic = interceptPoint(ball, bf.map((f) => [f.mesh.position.x, f.mesh.position.z]));
    if (ic) { S.hitInfo.chaser = bf[ic.index]; S.hitInfo.landing = { x: ic.x, z: ic.z }; S.hitInfo.meet = null; }
    S.hitInfo.behind = true;
  }
  if (shot.edge && fxOn()) fx.trigger({ hitStop: 0.05, slowScale: 0.45, slowDur: 0.6, shake: 0.03, shakeDur: 0.15 });
  setState('hit');
  S.stateTime = 0;

  dbg.hits = dbg.hits || [];
  dbg.hits.push({ type: shot.type, vx: +shot.vel[0].toFixed(1), left: hsg < 0, edge: shot.edge, six: S.hitInfo.six, t: +t.toFixed(2), sp: +Math.hypot(...shot.vel).toFixed(1), y: +ball.y.toFixed(2) });
  const g = gradeTiming(t, { mishit: shot.mishit, edge: shot.edge });
  const moveWhy = S.bowlerKind === 'spin' ? 'turn' : Math.abs(S.variation.swing || 0) > 0 ? 'swing' : 'seam';
  const why = explainShot(shot); // v8.0: why it worked or failed (footwork, length, strengths, the kind of mishit)
  const head = shot.edge ? `Edge! · ${shot.edgeKind === 'movement' ? withMs(`beaten by ${moveWhy}`, ms) : withMs(g.label, ms)}` : shot.mishit && shot.mishitKind ? `${shot.label} · ${withMs(shot.mishitKind, ms)}` : `${shot.label} · ${withMs(g.label, ms)}`;
  const poor = !S.swing.ai && (shot.edge || shot.mishit || g.tone === 'ok' || (why && why.tone === 'bad'));
  const suited = poor ? suitedText(suitedShots({ pitchLen: S.pitchLen, ballY: ball.y, ballX: relX, spin: S.bowlerKind === 'spin' }), hsg) : '';
  const tip = S.practiceOn && coach.enabled && !S.swing.ai ? tipOf(coach.bat({ t, pitchLen: S.pitchLen, aim: S.swing.aim * batSgn(), ballX: relX, fit: shot.fit, spin: S.bowlerKind === 'spin', defend: S.swing.defend, loft: S.swing.loft })) : '';
  showTiming(head, why && why.tone === 'bad' && g.tone === 'ok' ? 'bad' : g.tone, joinWhy(why ? why.text : '', tip), suited);
}
export function stepFielding(dt) {
  if (S.practiceOn) return stepNetBall(dt);
  S.hitInfo.time += dt;
  const chaser = S.hitInfo.chaser;
  const speed = Math.hypot(ball.vx, ball.vy, ball.vz);

  // v6.5: once the ball is on the ground, hand the chase to whoever can reach it soonest (checked twice a second),
  // so a fielder who has dived, or was simply sent the wrong way, does not leave the ball with nobody chasing it.
  if (ball.bounces > 0 && !S.hitInfo.dive && S.hitInfo.time - (S.hitInfo.lastPick || 0) > 0.5) {
    S.hitInfo.lastPick = S.hitInfo.time;
    const pos = allFielders.map((f) => [f.mesh.position.x, f.mesh.position.z]);
    const ic = chooseInterceptor({ x: ball.x, y: ball.y, z: ball.z, vx: ball.vx, vy: ball.vy, vz: ball.vz, bounces: ball.bounces }, pos);
    const cur = ic ? ic.all[allFielders.indexOf(chaser)] : null;
    let best = chaser;
    if (ic && (!cur || ic.t < cur.t - 0.3)) best = allFielders[ic.index];
    if (best !== chaser) {
      if (chaser.anim.mode === 'run') chaser.anim.setMode(chaser.behind ? 'crouch' : 'ready');
      S.hitInfo.chaser = best;
      return stepFielding(0);
    }
  }

  for (const f of allFielders) if (f.slide && !f.slide.held) stepDiveSlide(f, dt);
  // Chaser moves toward the landing spot, then toward the ball once it has bounced.
  if (S.hitInfo.dive) {
    const d = S.hitInfo.dive;
    d.t += dt;
    if (d.t < 0.25) { chaser.mesh.position.x += d.dx * dt; chaser.mesh.position.z += d.dz * dt; }
    else if (d.t > 0.75) S.hitInfo.dive = null; // v6.5: back on his feet, chase resumes (it used to stop here for good)
  } else if (S.hitInfo.time > fielderReaction(chaser)) {
    const tgt = S.hitInfo.meet || S.hitInfo.landing;
    const tx = ball.bounces === 0 ? tgt.x : ball.x;
    const tz = ball.bounces === 0 ? tgt.z : ball.z;
    const dx = tx - chaser.mesh.position.x, dz = tz - chaser.mesh.position.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.3) {
      // v6.6.2: speed ramps up (about 0.35 s to full pace) and he turns toward the ball instead of snapping round
      chaser.vNow = Math.min(FIELDER_SPEED, (chaser.vNow || 0) + FIELDER_ACCEL * dt);
      const step = Math.min(d, chaser.vNow * dt);
      chaser.mesh.position.x += (dx / d) * step;
      chaser.mesh.position.z += (dz / d) * step;
      const want = Math.atan2(dx, dz);
      let da = want - chaser.mesh.rotation.y;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      chaser.mesh.rotation.y += da * Math.min(1, 14 * dt);
      chaser.anim.snapTurn(); // v8.18: the 14 rad/s turn above is the whole turn; a second, slower ease had him running sideways
      chaser.anim.setPace(chaser.vNow);
      chaser.anim.setMode('run');
      // v7.10: stoop to a ball running along the ground as he closes on it (animation only)
      if (ball.bounces > 0 && ball.y < 0.6 && d < 2.6) chaser.anim.setReach((2.6 - d) / 1.6, latOf(chaser, ball.x, ball.z));
      else chaser.anim.setReach(0);
    } else if (chaser.anim.mode === 'run') {
      chaser.vNow = 0;
      chaser.anim.setReach(0);
      chaser.anim.setMode(chaser.behind ? 'crouch' : 'ready');
    }
  }

  // Batters set off once the ball is clearly through the field.
  if (!S.hitInfo.went && S.hitInfo.time > (S.hitInfo.extra ? 0.2 : 0.5)) { // (shouldSetOff applies the longer edge delay)
    const nearest = Math.min(...allFielders.map((f) => Math.hypot(f.mesh.position.x - ball.x, f.mesh.position.z - ball.z)));
    const sixBound = ball.bounces === 0 && Math.hypot(S.hitInfo.landing.x, S.hitInfo.landing.z) > BOUNDARY + 1;
    if (shouldSetOff({ time: S.hitInfo.time, nearest, sixBound, edge: !!S.hitInfo.edge, extra: !!S.hitInfo.extra })) { S.hitInfo.went = true; startRunners(); }
  }

  const dist0 = Math.hypot(ball.x, ball.z);

  // Boundary
  if (dist0 >= BOUNDARY) {
    const six = ball.bounces === 0;
    const r = six && !S.hitInfo.extra ? 6 : 4;
    finishDelivery({ wicket: false, ...runResult(r), where: { x: ball.x, z: ball.z } });
    return;
  }

  // Catches: each fielder gets one chance per ball, and chances can be dropped.
  // v6.6.2: the chance is rolled at the ball's closest approach (not the moment it first enters his reach, which was its
  // farthest point and inflated the stretch penalty), and a hopeless dive is just a ball that beat him, not a "Dropped!".
  const inBand = !S.hitInfo.extra && ball.bounces === 0 && ball.y < 2.6 && ball.y > 0.3;
  if (inBand) {
    for (const f of allFielders) {
      if (S.hitInfo.rolled.has(f)) continue;
      const dist = Math.hypot(f.mesh.position.x - ball.x, f.mesh.position.z - ball.z);
      const diving = f === chaser && dist >= CATCH_RADIUS && dist < 2.4 && ball.y < 1.4;
      if (dist < CATCH_RADIUS || diving) {
        const nr = S.hitInfo.near.get(f);
        if (!nr || dist < nr.dist) S.hitInfo.near.set(f, { dist, speed, h: ball.y, diving, lat: latOf(f, ball.x, ball.z), mv: f.vNow || 0 });
      }
    }
  }
  for (const [f, nr] of S.hitInfo.near) {
    if (S.hitInfo.rolled.has(f)) continue;
    const dNow = Math.hypot(f.mesh.position.x - ball.x, f.mesh.position.z - ball.z);
    const leaving = !inBand || dNow > nr.dist + 0.04 || ball.y <= 0.45;
    if (!leaving) continue;
    S.hitInfo.rolled.add(f);
    const p = catchChance({ dist: nr.dist, speed: nr.speed, height: nr.h, skill: f.skill, dive: nr.diving, edge: S.hitInfo.edge, move: gatherOff() || (dbg.v8off && dbg.v8off.catchmove) ? 0 : catchMoveAdj(nr.mv) });
    if (p < MIN_CATCH_CHANCE) continue; // beaten: no roll, nothing dropped
    const roll = rand();
    (dbg.catchLog = dbg.catchLog || []).push({ p: +p.toFixed(2), dist: +nr.dist.toFixed(2), speed: +nr.speed.toFixed(1), h: +nr.h.toFixed(2), dive: nr.diving, edge: !!S.hitInfo.edge, role: f.role, held: roll < p });
    if (roll < p) {
      if (nr.diving) f.anim.setDive(nr.h, nr.lat, true, (nr.dist - CATCH_RADIUS) / 1.2); else f.anim.setCatch(nr.h, nr.lat);
      f.anim.setMode(nr.diving ? 'dive' : f.role === 'keeper' ? 'keeperTake' : 'catch');
      holdBall(f);
      if (nr.diving) startDiveSlide(f, nr, true);
      const behindStumps = f.behind;
      const how = S.hitInfo.edge && f.role === 'keeper' ? 'caught behind' : 'caught';
      const text = how === 'caught behind' ? 'CAUGHT BEHIND!' : S.hitInfo.edge && behindStumps ? 'CAUGHT IN THE SLIPS!' : nr.diving ? 'DIVING CATCH!' : 'CAUGHT!';
      const caughtO = { runs: 0, wicket: true, extra: null, how, text, color: RED, where: { x: ball.x, z: ball.z } };
      if (drsOn() && S.hitInfo.edge && (how === 'caught behind' || behindStumps)) { // v8.4: a nick: the umpire may not hear it, and the bowling side can review
        const heard = umpireEdge({ edge: true }, rand);
        beginReview({ kind: 'edge', onFieldOut: heard, track: trackEdge({ edge: true }), done: (out) => (out ? finishDelivery(caughtO) : finishDelivery({ runs: 0, wicket: false, extra: null, text: 'NOT OUT', color: '#cfd8dc', where: caughtO.where })) });
        return;
      }
      finishDelivery(caughtO);
      return;
    }
    if (nr.diving) f.anim.setDive(nr.h, nr.lat, false, (nr.dist - CATCH_RADIUS) / 1.2); else f.anim.setCatch(nr.h, nr.lat);
    f.anim.setMode(nr.diving ? 'dive' : 'fumble');
    if (nr.diving) startDiveSlide(f, nr, false);
    bowlerAnim.react('drop');
    spillBall(ball); // v7.10.1: it pops out and drops near him instead of carrying on to the rope
    dbg.spills = (dbg.spills || 0) + 1;
    showTiming('Dropped!');
    sound.groan();
  }

  // Dive at a fast ground ball that is nearly past the chaser
  if (!S.hitInfo.dived && ball.bounces > 0 && ball.y < 0.8 && speed > 7) {
    const dx = ball.x - chaser.mesh.position.x, dz = ball.z - chaser.mesh.position.z;
    const d = Math.hypot(dx, dz);
    if (d > 1.0 && d < 2.6) {
      S.hitInfo.dived = true;
      chaser.mesh.rotation.y = Math.atan2(dx, dz);
      chaser.anim.setDive(0.2, 0, false);
      chaser.anim.setMode('dive');
      S.hitInfo.dive = { dx: (dx / d) * 9, dz: (dz / d) * 9, t: 0 };
    }
  }

  // Pick-up after the ball has touched the ground
  if (ball.bounces > 0 && ball.y < 1.0) {
    for (const f of allFielders) {
      if (f === S.hitInfo.skip && S.hitInfo.time < 0.9) continue; // the keeper has to turn round first
      const radius = S.hitInfo.dived ? (gatherOff() ? 1.4 : stopRadius(chaser.skill, f === chaser)) : 0.9;
      if (Math.hypot(f.mesh.position.x - ball.x, f.mesh.position.z - ball.z) < radius) {
        pickUp(f);
        return;
      }
    }
  }

  // v6.5: a ball that has all but stopped is collected by the nearest fielder instead of waiting for the timeout
  if (ball.bounces > 0 && ball.y < 0.3 && speed < 0.6) {
    S.hitInfo.still = (S.hitInfo.still || 0) + dt;
    if (S.hitInfo.still > 0.6) {
      let near = allFielders[0], nd = Infinity;
      for (const f of allFielders) { const d = Math.hypot(f.mesh.position.x - ball.x, f.mesh.position.z - ball.z); if (d < nd) { nd = d; near = f; } }
      pickUp(near);
      return;
    }
  } else S.hitInfo.still = 0;

  // Safety timeout
  if (S.hitInfo.time > 14) {
    dbg.stallTimeouts = (dbg.stallTimeouts || 0) + 1;
    finishDelivery({ wicket: false, ...runResult(1), where: { x: ball.x, z: ball.z } });
  }
}
// v7.2 nets: no fielders. The ball runs until it meets the netting, drops, and the delivery ends.
function stepNetBall(dt) {
  S.hitInfo.time += dt;
  const out = Math.abs(ball.x) > NET.halfW || ball.z < NET.zFar || ball.z > NET.zNear || ball.y > NET.roof;
  if (out && !S.hitInfo.netT) {
    S.hitInfo.netT = S.hitInfo.time;
    ball.x = Math.max(-NET.halfW, Math.min(NET.halfW, ball.x));
    ball.z = Math.max(NET.zFar, Math.min(NET.zNear, ball.z));
    if (ball.y > NET.roof) { ball.y = NET.roof; ball.vy = -Math.abs(ball.vy) * 0.2; }
    ball.vx *= -0.08; ball.vz *= -0.08;
    sound.bounce(0.5);
  }
  const speed = Math.hypot(ball.vx, ball.vy, ball.vz);
  const rest = ball.bounces > 0 && ball.y < 0.3 && speed < 0.6;
  if (rest) S.hitInfo.still = (S.hitInfo.still || 0) + dt; else S.hitInfo.still = 0;
  if ((S.hitInfo.netT && S.hitInfo.time - S.hitInfo.netT > 0.8) || S.hitInfo.still > 0.6 || S.hitInfo.time > 10) {
    finishDelivery({ runs: 0, wicket: false, extra: null, text: S.hitInfo.netT ? 'INTO THE NET' : 'STOPPED', color: '#cfd8dc', where: { x: ball.x, z: ball.z } });
  }
}
function pickUp(f) {
  const bs = Math.hypot(ball.vx, ball.vy, ball.vz), arrive = f.vNow || 0, nearRope = Math.hypot(ball.x, ball.z) > BOUNDARY - 9;
  (dbg.pickTimes = dbg.pickTimes || []).push(+S.hitInfo.time.toFixed(2));
  const dived = f.anim.mode === 'dive';
  if (!dived) f.anim.setMode('pick');
  ball.vx = ball.vy = ball.vz = 0;
  setState('run');
  S.stateTime = 0;
  const fp = f.mesh.position;
  const o0 = { x: ball.x, z: ball.z };

  if (!S.hitInfo.went) { // batters never set off: dot ball
    const o = runResult(0);
    S.plan = { n: 0, f, t: 0, res: { runs: 0, runOut: false, attempted: 0 }, endAt: 0.5, fp: fp.clone(), where: o0, text: o.text, color: o.color };
    return;
  }
  // v8.2: how he gathers it (dive, scoop on the move, two hands set) costs or saves a little time, and a fast ball can get through
  const style = gatherStyle({ dived, arrivalSpeed: arrive });
  const mis = !gatherOff() && rand() < misfieldChance({ speed: bs, skill: f.skill, style });
  const gTime = gatherOff() ? 0 : gatherTime(style, f.skill) + (mis ? MISFIELD_DELAY : 0);
  if (mis) { f.anim.setCatch(0.3, 0); f.anim.setMode('fumble'); bowlerAnim.react('drop'); showTiming('Misfield!', 'bad', 'it got through his hands'); }
  else if (dived && bs >= 12 && !gatherOff()) showTiming(nearRope ? 'Saved a boundary!' : 'Great stop!', 'great', 'he dived and stopped it');
  const tauRun = runners.tau + (dived ? 0.35 : 0) + gTime;
  const dNear = Math.hypot(fp.x, fp.z - BAT_Z), dFar = Math.hypot(fp.x, fp.z - BOWL_Z);
  const runInProgress = (arr) => { let k = 1; while (runTime(k) <= arr) k++; return k; };
  // throw at the nearer end; whoever is heading there is in danger
  const targetFar = dFar < dNear;
  const dTarget = targetFar ? dFar : dNear;
  const aiSit = humanBats() ? null : { chasing: S.match.isChase, target: S.match.target, runs: innings.runs, wickets: innings.wickets, legalBalls: innings.legalBalls, maxBalls: S.match.maxBalls, maxWickets: S.match.maxWickets, ballsPerOver: innings.ballsPerOver };
  const res = resolveRunning({
    fieldTime: tauRun, throwDist: dTarget, rnd: rand,
    accuracy: dbg.accuracy ?? (dbg.v8off && dbg.v8off.throw ? 0.6 : throwAccuracy({ skill: f.skill, dist: dTarget, offBalance: dived })), overthrows: !(dbg.v8off && dbg.v8off.throw), overP: dbg.overP ?? overthrowChance(dTarget, f.skill),
    turnBack: dbg.turnBack ?? (S.practiceOn || (dbg.v8off && dbg.v8off.turnback) ? 0 : humanBats() ? 0.7 : awarenessOf(S.cfg.difficulty)), // v8.3: turn back from a run that would be late
    risk: dbg.risk ?? (humanBats() ? 0.3 : aiRunRisk(S.aiIntentNow, { profile: S.aiProfileNow, difficulty: S.cfg.difficulty, situation: aiSit })),
    decide: humanBats() || S.practiceOn ? null : (safe) => runChoice({ safe, striker: S.curBatter, non: S.curNon, difficulty: S.cfg.difficulty, profile: S.aiProfileNow, situation: aiSit, rnd: rand }), // v7.9 strike rotation
  });
  const k = runInProgress(res.arrive);
  const who = targetFar === (k % 2 === 1) ? 'striker' : 'nonStriker';
  if (res.attempted === 0 && runners.active && runners.tau > RUN_REACT) abortRunners(); // already out of the crease: walk back
  if (runners.mode !== 'return') runners.mode = 'plan'; // v8.18: 'plan' used to overwrite the walk back, so they jumped to the crease
  runners.n = Math.max(res.attempted, 0);
  runners.turn = !!res.turned;
  if (res.turned) showTiming('Turned back', '', 'the fielder was too quick for the extra run');
  S.plan = {
    n: res.attempted, f, t: 0, res, targetFar, who, fp: fp.clone(), where: o0,
    dist: dTarget, mis, throwAt: THROW_RELEASE + (dived ? 0.35 : 0) + Math.max(0, gTime), flightT: dTarget / THROW_SPEED,
    arrived: false, thrown: false,
  };
  if (res.attempted === 0) { S.plan.endAt = 0.5; S.plan.n = 0; }
  else startCover(S.plan);
}
function startCover(pl) {
  const stumpsZ = pl.targetFar ? BOWL_Z : BAT_Z;
  const people = allFielders.map((f) => ({ x: f.mesh.position.x, z: f.mesh.position.z, keeper: f === keeper })), thrower = allFielders.indexOf(pl.f);
  const who = chooseCover({ far: pl.targetFar, stumpsZ, thrower, people });
  if (!who) return;
  const f = who.bowler ? null : allFielders[who.index];
  if (f) f.walk = false;
  S.cover = { pl, mesh: f ? f.mesh : bowler, anim: f ? f.anim : bowlerAnim, bowler: !f, spot: coverSpot({ fromX: pl.fp.x, fromZ: pl.fp.z, stumpsZ }), t: 0, due: pl.throwAt + pl.flightT, set: false, took: false, take: 0, back: null, loose: null };
  if (pl.res.over) {
    const spot = overrunSpot({ fromX: pl.fp.x, fromZ: pl.fp.z, stumpsZ });
    const i = chooseBackUp({ spot, people, exclude: [thrower, who.bowler ? -1 : who.index] });
    if (i >= 0) { allFielders[i].walk = false; S.cover.back = { f: allFielders[i], spot, stumpsZ, there: false, got: -1 }; }
  }
}
// v8.20: the overthrow. The ball runs on (only the drawn ball moves: the sim's stays put), is gathered and thrown back.
function stepBackUp(c, dt) {
  const b = c.back, f = b.f, p = f.mesh.position, over = c.t - c.due;
  if (b.got < 0) {
    const dx = b.spot.x - p.x, dz = b.spot.z - p.z, d = Math.hypot(dx, dz);
    if (!b.there && d > 0.6) {
      const v = coverSpeed(d, OVER_ROLL - over), step = Math.min(d, v * dt);
      p.x += (dx / d) * step; p.z += (dz / d) * step;
      f.mesh.rotation.y = Math.atan2(dx, dz); f.anim.snapTurn(); f.anim.setPace(v); if (f.anim.mode !== 'run') f.anim.setMode('run');
    } else {
      if (!b.there) { b.there = true; f.anim.setMode('crouch'); }
      f.mesh.rotation.y = Math.atan2(-p.x, b.stumpsZ - p.z); f.anim.snapTurn();
    }
    if (over >= 0) { // past the stumps and slowing to a stop
      const u = Math.min(1, over / OVER_ROLL), e = 1 - (1 - u) * (1 - u);
      c.loose = c.loose || new THREE.Vector3();
      c.loose.set(b.spot.x * e, 0.3 + (0.12 - 0.3) * u, b.stumpsZ + (b.spot.z - b.stumpsZ) * e);
    }
    if (b.there && over >= OVER_ROLL) { b.got = c.t; f.anim.setMode('pick'); holdBall(f); c.loose = null; }
    return;
  }
  const s = c.t - b.got;
  if (s >= BACKUP_GATHER && f.anim.mode === 'pick') f.anim.setMode('throw');
  if (s < BACKUP_RELEASE) return;
  if (!b.from) { b.from = ballMesh.position.clone(); S.ballHeld = null; }
  const u = Math.min(1, (s - BACKUP_RELEASE) / Math.max(0.2, Math.hypot(b.from.x, b.from.z - b.stumpsZ) / BACKUP_SPEED));
  c.loose = c.loose || new THREE.Vector3();
  c.loose.set(b.from.x * (1 - u), b.from.y + (0.6 - b.from.y) * u + 1.4 * Math.sin(Math.PI * u), b.from.z + (b.stumpsZ - b.from.z) * u);
  if (s > BACKUP_RELEASE + 0.4 && f.anim.mode === 'throw') f.anim.setMode('ready');
  if (u >= 1 && c.set) { c.loose = null; holdBall(c); c.back = null; c.took = true; }
}
export function stepCover(dt) {
  const c = S.cover;
  if (!c) return;
  if (!c.bowler && !['ready', 'crouch', 'run', 'keeperTake', 'bails'].includes(c.anim.mode)) return; // he has moved on to a reaction
  c.t += dt;
  const p = c.mesh.position, dx = c.spot.x - p.x, dz = c.spot.z - p.z, d = Math.hypot(dx, dz);
  if (!c.set && d > 0.12) {
    const v = coverSpeed(d, c.due - c.t), step = Math.min(d, v * dt);
    p.x += (dx / d) * step; p.z += (dz / d) * step;
    if (!c.bowler) { c.mesh.rotation.y = Math.atan2(dx, dz); c.anim.snapTurn(); c.anim.setPace(v); if (c.anim.mode !== 'run') c.anim.setMode('run'); }
  } else {
    if (!c.set) { c.set = true; if (!c.bowler) c.anim.setMode('keeperTake'); }
    const from = c.back && c.back.got >= 0 ? c.back.f.mesh.position : c.pl.fp;
    c.mesh.rotation.y = Math.atan2(from.x - p.x, from.z - p.z);
    if (!c.bowler) c.anim.snapTurn();
  }
  c.take = Math.min(1, c.take + dt / 0.25);
  if (c.back) stepBackUp(c, dt);
  if (!c.took && c.set && c.t >= c.due && !c.pl.res.over) {
    c.took = true;
    holdBall(c);
    if (c.pl.res.runOut && !c.bowler) c.anim.setMode('bails');
  }
}
export function endCover() {
  if (S.cover && S.cover.bowler) bowler.rotation.y = 0;
  S.cover = null;
}
export function stepRun(dt) {
  const pl = S.plan;
  pl.t += dt;
  const fy = pl.fp;
  if (pl.n === 0) {
    ball.x = fy.x; ball.y = 0.2; ball.z = fy.z;
    if (pl.t >= pl.endAt) finishDelivery({ runs: 0, wicket: false, extra: null, text: pl.text || 'DOT BALL', color: pl.color || '#cfd8dc', where: pl.where });
    return;
  }
  const target = pl.targetFar ? farStumps : nearStumps;
  const pf = pl.f;
  // v7.2: he does not stop dead: the run-in carries through the pick-up, then he turns square to the target to throw
  if (pl.carry === undefined) pl.carry = pf.vNow || 0;
  if (pl.carry > 0.3 && pl.t < 0.35) {
    const v = pl.carry * (1 - pl.t / 0.35);
    const h = pf.mesh.rotation.y;
    pf.mesh.position.x += Math.sin(h) * v * dt; pf.mesh.position.z += Math.cos(h) * v * dt;
    fy.copy(pf.mesh.position);
    pf.anim.setPace(v);
  }
  if (pl.t < pl.throwAt) {
    let da = Math.atan2(target.x === undefined ? 0 : target.x - fy.x, target.z - fy.z) - pf.mesh.rotation.y;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    if (pl.t > 0.15) pf.mesh.rotation.y += da * Math.min(1, 9 * dt);
    ball.x = fy.x; ball.y = 0.6; ball.z = fy.z;
    // v7.10: the wind-up is 0.22 s and ends exactly at the release; a fielder who dived gets up into it from the ground
    if (pl.mis && pf.anim.mode === 'fumble' && pl.t > 0.45) pf.anim.setMode('pick');
    if (pl.t > pl.throwAt - 0.22 && (pl.f.anim.mode === 'pick' || pl.f.anim.mode === 'dive')) pl.f.anim.setMode('throw');
  } else {
    const u = Math.min(1, (pl.t - pl.throwAt) / Math.max(0.05, pl.flightT));
    ball.x = fy.x + (0 - fy.x) * u;
    ball.z = fy.z + (target.z - fy.z) * u;
    ball.y = 1.0 + (0.3 - 1.0) * u + 2.2 * Math.sin(Math.PI * u) * Math.min(1, pl.dist / 30);
    if (pl.f.anim.mode === 'throw' && pl.t > pl.throwAt + 0.4) pl.f.anim.setMode(pl.f.behind ? 'crouch' : 'ready');
    if (u >= 1 && !pl.arrived) {
      pl.arrived = true;
      sound.bounce(0.7);
      // v8.2: say what the throw did when a batter was short
      if (pl.res.missed) showTiming(pl.res.over ? 'Overthrow!' : 'Throw missed the stumps', pl.res.over ? 'good' : '', pl.res.over ? 'the throw ran on: an extra run' : 'the batter was short but the throw missed');
      if (pl.res.runOut) {
        knockStumps(target, pl.targetFar ? -1 : 1);
        runners.frozen = true;
        finishDelivery({
          runs: pl.res.runs, wicket: true, extra: (S.hitInfo && S.hitInfo.extra) || null, how: 'run out', runOutWho: pl.who,
          text: pl.dist > 25 ? 'RUN OUT! Direct hit from the deep' : 'RUN OUT!', color: RED, where: { x: 0, z: target.z },
        });
        return;
      }
    }
  }
  const runsDone = runners.tau >= runTime(pl.n);
  if (pl.arrived && runsDone) {
    finishDelivery({ wicket: false, ...runResult(pl.res.runs), where: pl.where });
  }
}
