# Source map

`main.js` is the entry point: the game loop and state. Everything else is grouped by what you would be working on.

| Folder | What is in it |
| --- | --- |
| `core/` | shared plumbing: random numbers, event log, state table, key actions, version |
| `match/` | scoring and the flow of a match: rules, extras, overs, stats, sim |
| `modes/` | series, tournament, challenges, nets hints, tutorial, save code |
| `ball/` | ball physics, conditions, pitch wear, edges, landing aids |
| `batting/` | shot selection, timing, intent, mistimed shots |
| `bowling/` | actions, variations, release meter, feedback |
| `fielding/` | fielders, keeper, cover, field plans and radar |
| `umpiring/` | umpire decisions and DRS |
| `ai/` | computer decisions, including the bowler that learns |
| `players/` | teams, looks, movement, the player rigs |
| `stadium/` | the ground: stands, crowd, venues, turf |
| `scenery/` | beyond the stands: cities, landmarks, terrain, moving life |
| `weather/` | weather and time of day |
| `camera/` | camera paths, flyover, replay recorder |
| `render/` | effects, post-processing, quality tiers, performance |
| `audio/` | sound, crowd audio, commentary |
| `menu/` | menu screens and the ground picker |
| `hud/` | charts, lower-third graphics, intro cards |
| `game/` | the code that wires the above together |
