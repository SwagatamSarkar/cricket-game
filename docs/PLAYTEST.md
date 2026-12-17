# Prime Time Cricket: how to play and send feedback

Thanks for trying it. It is a cricket game that runs in your browser: no install, no account, nothing is sent anywhere. All players are made up.

**Play:** https://swagatamsarkar.github.io/prime-time-cricket/

You need a keyboard for now. Phones can open the menus, but touch controls are not built yet.

## Playing in two minutes
1. Press any key on the title, then **Play match** (or press **Space**). Pick heads or tails (**1** or **2**).
2. **Batting:** press **Space** (or click) just as the ball reaches you. Hold **W** to hit in the air, **A** or **D** to aim leg or off side, **S** to defend. After each ball it tells you how many milliseconds early or late you were.
3. **Bowling:** pick a line (**A**/**D**) and a length (**S**/**W**), then press **Space** to bowl, and **Space** again to release when the marker is in the green zone.
4. **H** shows every control and pauses the game. **Esc** goes back to the menu.

## What to try (about 30 minutes)
Tick these off as you go. Skip any that bore you, and tell me which.
1. A **quick match** (2 or 5 overs) from the toss to the result.
2. A **series** (best of 3): does it carry on correctly between matches?
3. **Save code:** Settings, **Copy my save code**. Paste it back with **Load the pasted code**. Does it show what you expect?
4. A **tournament** (a World Cup, or a league): play one match, **Sim my match** for another.
5. The **nets** (batting and bowling): is the ball machine easy to set up?
6. A few **challenges** (one over, one goal).
7. A **bowling spell** (bowl a full over yourself): does your bowling feel like it matters?
8. A **DRS review** (when you are given out or an appeal is turned down): is it clear what happened?
9. The **Broadcast camera** (press **C**): which camera do you prefer, and why?
10. **Send a bug report** if anything looks or feels wrong (below).

## Sending feedback
Plain words are best: what you did, what you expected, what happened. Tell me:
- what felt good, boring, unfair or confusing (the AI bowler, the timing, the menus, anything);
- how long you played and which match length and difficulty.

**For a bug:** while the odd thing is still on screen, press **H**, then **Copy bug report**, paste the text into a message to me, and add a line on what went wrong. Do this before reloading: a reload loses the match. The report holds your game version, browser, window size, how smoothly it ran (frame time), graphics level, whether you have touch or a controller, and the keys you pressed. It holds no name, email or location, and nothing is sent unless you send it.

## On a phone
Touch controls are on the way. Until then a phone can only look around the menus, unless it has a Bluetooth keyboard. If you try it anyway, please tell me:
- which **phone and browser** (for example iPhone 13, Safari) and the iOS or Android version;
- that you held it **sideways** (landscape): upright, it asks you to rotate once a match starts;
- **how smooth it was**: the frame rate if you can see it (press **L** with a keyboard), otherwise "smooth", "a bit choppy" or "slideshow", and **any lag** between a press and what happened;
- whether the menus and buttons fit the screen, and whether anything is cut off by the notch or the bottom bar.

---
*Maintainer's note (delete before sharing):*
- [ ] **Measure the frame rate on one real phone** (press **L** on a Bluetooth keyboard) and write it in `PROJECT_STATE.md`. The Playwright pass (`tools/mobile.cjs`) cannot tell you touch feel, frame rate or memory.
