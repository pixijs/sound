# AGENTS.md

`@pixi/sound` plays audio in PixiJS v8 apps, through WebAudio, with HTML audio as the fallback. `README.md` covers how to use it.

## Commands

| Task | Command |
|---|---|
| Install | `npm ci`, then `npx playwright install chromium firefox` once |
| Run one test file | `npx xs test --project chromium test/webaudio.test.ts` |
| Run all tests in Chromium | `npx xs test --project chromium` |
| Run all tests in Chromium and Firefox | `npm test` |
| Check types, in `src` and `test` | `npm run types` |
| Lint, and fix what it can | `npm run lint:fix` |
| Build (also cleans, lints and checks types) | `npm run build` |

Before you finish, run `npm run types`, `npm run lint` and the Chromium tests.

`npm start` and `npm run watch` keep running until you stop them, so don't wait for them to finish.

Never run `npm publish`, `npm run release` or `npm run deploy`, or `xs` with `release`, `deploy`, `bump`, `publish`, `upload` or `git-push`. They make a release, or publish to npm, the website or GitHub.

`dist/`, `lib/` and `docs/` are generated, so don't edit them. The API docs come from the JSDoc comments in `src/`.

## Traps

- **There are three kinds of instance.** A change to playback usually belongs in all of them: `WebAudioInstance`, `WebAudioStreamInstance` (the `streaming` option) and `HTMLAudioInstance` (the fallback). Test it with `sound.useLegacy` set to `false` and `true`, and with `streaming`.
- **HTML audio does less, by design.** It has no filters, unlocking, blur auto-pause or recovery from iOS interruptions.
- **Listeners can stop, remove or destroy a sound.** After you emit an event or call a callback, the instance may be back in the pool or destroyed. Check before you use it again.
- **Pausing has layers.** The instance, sound, channel, `pauseAll()` and a window blur can each pause playback. Ending one mustn't undo another. A focus only ends the pause its blur made, and if the app pauses or resumes while blurred, the app's choice stands.
- **`AudioContext.state` can be out of date.** Firefox and Safari only update it when `suspend()` or `resume()` settles. Either call can also reject, or never settle.
- **Only the exported `sound` is supported**, not a second `SoundLibrary`. Inside `src/`, reach it with `getInstance()`, as importing it from `src/index.ts` makes a circular import.
- **The browser bundle lists its exports by hand.** Add a new class or function to `src/browser.ts` as well as `src/index.ts`, or it'll be missing from `PIXI.sound`.

## Tests

- Tests run in real browsers through Vitest, with `describe`, `it`, `expect` and `vi` as globals.
- Add a test that fails without your change. Use the file that covers the behaviour, or add one named after it, such as `test/resume-past-end.test.ts`.
- Wait for an event or a condition, not a fixed time.
- Firefox tests time out on a machine with no audio output. That isn't a bug in your change: use Chromium, and let CI run Firefox.
- A WebKit failure doesn't fail CI, so check that job itself.
- Playwright's WebKit isn't Safari on iOS. If you change unlocking, suspending or interruptions, test on a device, or say in the PR that nobody has.

## Commits and pull requests

- Start the title with `Fix:`, `Feature:` or `Chore:`, then say what it does: `Fix: Keep an app's pause made while the window is blurred`.
- Describe the PR under `## Summary` and `## Changes`. Say if it changes existing behaviour, because the release notes list those separately.
- Update the JSDoc, `README.md` and `skills/pixijs-sound/` when the public API or its behaviour changes. The skill is for people using the library, and ships in the npm package.
- Keep each PR to one change.
- `main` is v6, for PixiJS v8. The `v5.x` and `v4.x` branches are no longer maintained.
