# Decisions

Newest at the bottom. Each line is a call I made without asking.

1. **Concept:** kept your default (lane shooter + base). See RESEARCH.md for scores.
2. **Theme:** otters vs angry seafood. Shoot it, cook it, sell it.
3. **Real 3D, own small WebGL2 renderer.** No engine: loads faster, one file, instanced drawing for big crowds.
4. **Simulation is separate from drawing**, fixed 60 steps a second, seeded. Bots and friends' challenges run the exact same rules.
5. **Friend challenges copy the sender's loadout.** The code carries seed, level, score, name and the sender's upgrade levels, so both players start with identical power.
6. **No interstitial ads anywhere.** The "remove ads" item makes optional rewards instant instead.
7. **Branch:** you asked for the default branch, so work goes to `main`.
8. **Pages:** I did not switch Pages on through the API. You asked for the taps instead, so that setting is yours.
9. **Name:** Holy Chowder. A search turned up similar "Brine" and "Chowder Dash" titles, so I avoided those. I did not run a search on this exact name, and it is not a trademark check.
10. **Loot is fish, not coins.** It cooks at the dock in real time, including while you play, and up to 1,500 catch while you are away.
11. **Losing keeps everything you caught.** Every run moves an upgrade forward.
12. **Fire is a steady stream**, not volleys. Volleys looked like pulses and hid the growth.
13. **Fish trails between gates** fill the dead air and tempt you off the better lane.
14. **Red gates are a gamble.** Bots showed "always take the red gate" was as good as thinking, so they now need more shooting and are guarded half the time. Result: no fixed habit beats judging each gate (78% wins), but always-red (77%), always-safe (76%) and always-otters (74%) are close. Always fire rate wins 39%, always the worst pick 10%.
15. **Pier layouts are picked by bots** from 28 candidates each, to match a target win rate.
16. **Pier 1 is close to unloseable** on purpose. Pressure starts at pier 3.
17. **Boss attacks only take the part of the crowd they touch.** A half dodge is half the loss.
18. **Revive locks your shareable score** at the moment you died, so ads never buy a better challenge score. No revive in Daily or friend runs.
19. **Hints appear once each**, two to four words, the first time something new shows up.
20. **Results ignore taps for 0.3 seconds**, so a steering thumb does not press a button.
21. **Resolution drops by itself** if the phone cannot keep up.
22. **Cut:** separate captains, a level map, gacha, streak rewards, more than one base.
23. **Multiplier gates are marked as locked.** You asked for this. They show a padlock, shots bounce off, and a one-time hint explains it. Shots used to pass through, so the locked gate now also shields what is behind it. Bots: average player 16.9 runs to clear 12 piers (was 16.5), runs 1 to 6 within 5 points of before, and no fixed habit beats judging each gate.
24. **The apps have no ads, shop or purchases.** The web version keeps the demo ones.
25. **App ID is `com.holychowder.game`**, chosen to keep your name out of it. It becomes permanent at the first store upload.
26. **iPhone only, not a separate iPad layout.** iPads can still run it in iPhone size.
27. **The apps send challenge codes without a link**, because the game's web address is not public yet. Pasting the whole message works.
28. **On Android the first run waits behind the system's "Viewing full screen" notice.** The emulator showed it covering the first gates while the run played on.
29. **The apps now have the three optional ads and play stats.** You asked for both, which replaces decision 24 for ads. Still no shop or purchases.
30. **Own small plugin for ads and stats** using only Google's official kits. The usual community plugin pulls in an extra outside engine the game does not need.
31. **Test ads everywhere except a release marked real**, so testers cannot get your ad account flagged.
32. **Stats are on by default with a switch in Settings, and always off where consent rules like Europe's apply.** That loses some numbers but needs no extra pop-up.
33. **No Apple tracking pop-up.** Ads there may pay less, but new players are not met with a permission question. Easy to revisit with real numbers.
34. **Target age is 13 and over**, with ads capped at a PG rating.

## Three stranger rounds
**Round 1:** shots invisible on pale wood; waves too thin; empty stretches; first boss died in 3 seconds; crate rewards too small to read. All fixed.
**Round 2:** loss text cut off on short phones; dock customers hidden; plain deck; crowd milestones passed silently; no first-time hints. All fixed.
**Round 3:** always taking red gates was too good; first run could be lost; piers 10-11 were a wall; hint text covered the gates; text could blur on iPhone graphics chips. Improved or fixed; the last one can only be confirmed on a phone.
