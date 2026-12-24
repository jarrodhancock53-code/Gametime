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
