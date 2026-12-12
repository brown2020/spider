# Roadmap

Punchlist for Spider after the current `dev` build. There are no open GitHub issues or pull requests.

## Next

1. **TypeScript 7 API.** `npm run typecheck` already uses TypeScript 7. ESLint and `next build` still import TypeScript 6 because 7.0 has no compiler API. When TypeScript 7.1 ships an API and `typescript-eslint` supports it, drop the side-by-side package and depend on TypeScript 7 only.
2. **Tighter CSP.** `script-src` includes `'unsafe-inline'` so Next.js can inline its flight payload. Replace that with hashes or nonces if the framework can emit them without a custom server.

## Known gaps

- Coyote time, wall slide, and wall jump are configured and unused.
- `isOnWall` and `isWebShooting` are stored and never read.
- The best score lives only in `localStorage`. The player can edit it. There is no server record.
- Physics and rendering share one React tree updated every tick, so large prey and particle counts cost a full render per frame.
- Slow Motion does not slow the spider, gravity, or web timers. Only prey motion and spawns change.

## Not planned unless the product changes

- Accounts, Firebase, Stripe, or an AI provider.
- A public leaderboard. That would be the first server route and would need its own auth design.
- New environment variables. The build must keep working when none are set.

## Done recently

- Night Hunt: survival and daily waves, Zen, hunger, wasps, bats, upgrades, a local journal and unlockable scenes.
- Fixed-step clock, wandering prey, capability-based touch controls, connected nets, swinging and precision zips.

- Next.js 16.4.5, Tailwind CSS 4.3.4, and `@types/node` 24.19.2 (Node 24). `minimatch` stays overridden at 11.0.4. The `typescript` package stays on 6.0.3 because 7.0.2 still has no compiler API.
- High score persistence, End Hunt, and game over.
- Web Refill, magnet, slow motion, difficulty scaling, and combo scoring.
- Vertical movement, zip that is not cancelled by walking, and a single speed-boost multiplier.
- Safe storage and sound volume handling.
- Security headers and pinned CI actions.
