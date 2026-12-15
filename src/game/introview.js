// v8.28: the HTML of the intro's TV cards (the team line-ups and the venue flash card). Strings only, so it is easy to test; main.js sets innerHTML.
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** A team line-up panel: flag and name, the star rating, then the eleven in batting order. */
export function lineupHtml(card, team, flagSrc, starText) {
  const rows = card.rows.map((r) => `<li${r.star ? ' class="star"' : ''}><i>${r.n}</i><b>${esc(r.name)}</b>${r.left ? '<u>LH</u>' : ''}<em>${esc(r.tag)}</em></li>`).join('');
  return `<div class="h"><img src="${esc(flagSrc)}" alt="" /><div><div class="role">${esc(card.role)}</div><b>${esc(team.name)}</b></div></div><div class="st">${esc(starText)}</div><ol class="lineup">${rows}</ol>`;
}

/** The venue flash card. Empty when there is no venue (a random-ground menu choice is resolved before the intro). */
export function venueHtml(flash) {
  if (!flash) return '';
  return `<div class="vk">LIVE FROM</div><div class="vn">${esc(flash.name)}</div><div class="vp">${esc(flash.place)}</div>` +
    `<ul>${flash.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>`;
}
