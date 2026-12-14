# 10 — Technical Architecture (v2.0)

## 1. Stack & Core Boundaries
- **Engine:** Phaser `4.3.0` ("Arrakis") — SDF vector shapes, Stencil masks, pooled particles, batched rendering.
- **Language:** Strict TypeScript 5.x (`zero code comments` per `CLAUDE.md`).
- **Headless Purity:** `src/core/` has **zero Phaser/DOM imports** and is 100% deterministic via `SeededRNG` (Mulberry32 with 4 isolated streams: `dice`, `shop`, `boss`, `events`).
- **Machine-Readable Contracts:** All entities import directly from `data/*.json` typed against `data/schemas.ts`.

---

## 2. Event-Stream Resolution Pipeline
`chainResolver.ts` resolves each roll atomically into an ordered `ResolutionEvent[]` stream (stopping cleanly at interactive decision points like `NUDGE_PROMPT`, `SPLIT_CHOICE_REQUIRED`, or `PHASED_SKIP_PROMPT` and resuming via pure reducer calls).

```
UI Intent ─► RunController.dispatch(intent)
                  │
                  ├─► Pure State Transition (src/core/)
                  ├─► SaveManager.persistAtomic(state)
                  └─► ResolutionEvent[] ─► Phaser AnimationQueue (1x/2x/4x/Skip)
                                               ├─► BoardScene (SDF + Focus Dimming)
                                               └─► SfxSynth (12-voice Web Audio pool)
```

---

## 3. BigNum Precision Strategy (Endless Mode Ante 9+)
Standard IEEE-754 integers lose precision past `2^53 ≈ 9e15`. All scores, quotas, and `RollPoints` use a lightweight `BigNum` (`{ mantissa: number, exponent: number }` normalized so `1 <= mantissa < 10`, or `0`) implemented in `src/core/scoring.ts`:
- Display formatting:
  - `< 1,000,000`: exact comma integer (`487,250`)
  - `1e6 – 9.99e14`: compact suffix (`4.82M`, `12.4B`, `3.18T`)
  - `>= 1e15`: scientific notation (`1.42e15`, `9.85e24`)
- Guarantees zero `NaN`, zero `Infinity`, and exact deterministic comparisons across all browsers.

---

## 4. Save Serialization, Migration & Cloud Sync
- **Format:** JSON `SaveFileV1` with `schemaVersion: 1`, checksum hash, active `RunState`, and `MetaProfile` (unlocks, Coil Ranks, Codex, Daily attempts).
- **Atomic Persistence:** Writes to `ouroboros_save_tmp`, verifies JSON parse, swaps into `ouroboros_save_v1`, and retains `ouroboros_save_backup` so a mid-write browser crash never wipes a run.
- **Migration Chain:** `migrateSave(raw)` runs sequential version upgraders (`v1 → v2 → ...`) before loading.
- **Steam Cloud Conflict Policy:** Compare `meta.totalRunsCompleted` + `updatedAtUtc`; merge MetaProfile unlocks via set union so players never lose an achievement or unlocked board across devices.
