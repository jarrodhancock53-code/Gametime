# Friend scores today, and a real leaderboard later

**Today's scores can be faked.** A challenge code is just the seed, level, power, score and name packed together with a checksum. The checksum catches typos, not cheats: anyone who reads the page source can make a code with any score. That is fine between friends. Do not give prizes for it.

## Plan for a real one
The rules are already deterministic, which makes honest scores cheap: **send the steering, not the score.**

1. **Record inputs.** Log the squad's target position each step it changes, plus the seed and power. About 5-20 KB a run.
2. **Replay on a server.** A small function (Cloudflare Workers or Supabase) runs `src/sim.js` with those inputs and computes the score itself. The client's number is ignored.
3. **Store it.** One table: `day, mode, seed, player_id, name, score, replay, created_at`. One best row per player per day.
4. **Identity.** Start with a random device ID and a chosen name. Add Sign in with Apple only when people ask to keep scores across phones.
5. **Rules.** Server issues the daily seed, accepts one version of the game per day, limits submissions, filters names, and flags inhumanly smooth steering for review.
6. **Friends.** A group link that filters the same table.

**Check first:** math functions like `sin` and `pow` can differ slightly between browsers, so a replay could drift. Replace them in `sim.js` with fixed tables before trusting server results.

Order: replay check, then daily board, then groups. This also gives ghost races for free.
