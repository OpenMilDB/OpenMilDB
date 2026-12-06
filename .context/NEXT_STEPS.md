# OpenMilDB — Session Handoff (Dec 6, 2026)

## Current Verified Baseline
- Workspace moved out of iCloud Drive to `/Users/nigel/workspace/OpenMilDB` (clean `npm run dev` & `npm run typecheck`).
- Dead copy-paste files removed; `SettingsModal` wired into `LayerPicker` + `keys.ts`; `electron/preload.js` aligned with `src/vite-env.d.ts`.
- Agent rules active in `AGENTS.md` and `.cursor/skills/plan-feature/SKILL.md` (symlinked to `.continue/skills/plan-feature`).
- IDE setup: VS Code + Continue configured with `gemini-3-flash-preview` in `~/.continue/config.yaml`.

## Next Planned Slices (Pick One Next Session)
1. **Verify SettingsModal live-refresh UX:** Confirm saving Cesium ion / CARTO keys in `SettingsModal` immediately unlocks overlays in `LayerPicker` (add `keysVersion` state trigger in `App.tsx` if needed).
2. **SQLite + Electron IPC Slice:** Install `better-sqlite3` and `umzug`, create `migrations/V1__init.sql` with sample countries/ORBAT data, and implement `db:getCapitals`, `db:getFactbook`, `db:getOrbatsByCountry`, and `db:getOrbatTree`.
3. **20-Digit MIL-STD-2525D SIDC Upgrade:** Upgrade `src/config/mockUnits.ts` and `useSymbolLayer.ts` from 15-char 2525C strings to 20-digit MIL-STD-2525D SIDCs with Field CC country modifiers.
4. **Housekeeping:** Drag old `~/Documents/workspace` to Finder Trash and enable Tier 1 pay-as-you-go billing on `Default Gemini Project` in Google AI Studio if hitting the 5 RPM Free Tier cap.
