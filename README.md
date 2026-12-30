# Jungle Escape 3D — The Lost Temple

A mobile-first original 3D endless runner built with Three.js, Vite and Capacitor.

**Current Android release: `1.022`** — see [`VERSION`](VERSION) and [`CHANGELOG.md`](CHANGELOG.md). Every accepted release has a permanent rollback snapshot branch named `versions/<version>`.

## Active Android game
The Android build uses the root `index.html` entry point. It imports the locally installed Three.js package and the explicit pointer/keyboard input guard in `src/input-system.js`. It cancels incomplete gestures on pointer cancellation, window blur and document visibility loss, preventing stale touches from changing lanes after Android app switching. The separate modular scene prototype in `src/main.js` is not the active entry point for the current APK.

- Procedural ancient stone bridge sections with textured slab decks, two instanced transverse joints on solid deck sections, carved parapets, guard posts, 90-degree junctions and open jump gaps; a two-bridge recovery stretch remains between gaps.
- Locally bundled black-suit GLB adventurer with procedural arm/leg motion and the articulated procedural runner as a load-failure fallback.
- Three-lane movement with deliberate left/right swipes, jump and slide actions.
- Obstacles, coin collection, distance/best-score tracking and an original rigged dark-furred temple ape guardian with Idle/Run/Roar/Catch/Fall actions.
- Portrait-first touch controls, keyboard testing and synthesized sound effects.
- Layered low-poly canyon cliffs sit below and beyond the stone guardrails, with a second distant mountain-silhouette layer for greater valley depth; all added peaks remain outside the running deck and use shared low-cost geometry without shadows.
- The 70-tree jungle backdrop is rendered with three shared `InstancedMesh` batches (trunks and two canopy layers), reducing tree draw calls from 210 to 3 while preserving the original roadside spacing.
- Mobile renderer pixel ratio capped at 1.5 to limit GPU fill-rate on high-density displays.
- Generated track, tree, coin and obstacle geometries are disposed when recycled or when a run restarts; shared materials remain cached for reuse.

The active Android game uses the bundled black-suit GLB adventurer with procedural limb-pivot animation and the original rigged temple-ape FBX with five authored guardian actions. The procedural guardian remains as a load-failure fallback. The hero GLB has no embedded animation clips, so its run/jump/slide motion is generated at runtime. Detailed stone-temple art, real-device FPS/thermal profiling and gameplay QA remain future work; this is not yet an AAA-finished game. Android lifecycle input regression coverage is included in v1.020, but real-device touch verification is still required.

## Run locally
`npm install` then `npm run dev`.

## Build Android
`npm run build`, `npx cap add android` (first time), then `npx cap sync android`.
Open Android Studio with `npx cap open android`.

GitHub Actions runs syntax checks, input/rendering/guardian-model regression tests (including parsing the bundled FBX and checking its five clips), a Vite production build, Capacitor sync and a portrait Android debug APK build.

## Unity migration
The separate `unity-migration/phase-1` branch contains the Unity 6 migration and login prototype. Its Player Accounts dashboard configuration, Cloud Project link, Unity Editor compilation and Unity Android APK are not yet verified. See `UnityMigration/UNITY_AUTH_SETUP.md` on that branch.
