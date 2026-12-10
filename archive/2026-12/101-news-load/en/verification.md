# 101 — Measure the news freeze · Verification

| Task | Mechanism | Commands | Outcome | Evidence | Est | Actual |
|---|---|---|---|---|---|---|
| 1 | generate + build + diff | `prisma generate`, `npm run build`, `prisma migrate diff --from-url <production> --to-schema-datamodel` | ✅ | The diff against production is exactly the migration: the five nullable columns on `server_samples` and the `pipe_samples` table with its primary key. | 0.5 | 0.25 |
| 2 | vitest + lint + build | `npx vitest run`, `npm run lint`, `npm run build` | ✅ | 5 new tests (447 in total): pipe messages counted by kind with the longest gap; counts reset each minute and a gap carried across it; a broker silent all minute reports its silence (61 s); WS skips and cuts counted then reset; a skipping client logs at most once a minute. `pipe-reader` feeds the meter on each parsed line; WS skip and cut lines and connect/disconnect lines carry the ISO time. | 1.5 | 0.5 |
| 3 | vitest + lint + build | `npx vitest run`, `npm run lint`, `npm run build` | ✅ | 1 new test (448 in total): `readBackendLoad` returns the backend CPU, loop delay and the load meter minute; `saveMinute` writes the sample with the five new figures and the pipe rows in one transaction; prune deletes both tables at 7 days. | 1 | 0.5 |
| 4 | push + psql + logs | push `727bd2c` (backend deploy alone), psql read-only over the tunnel, State EA logs read on the VPS | ✅ | Since 16:39 UTC one `server_samples` row a minute with the new columns (backend CPU 8–12 % of a core, loop mean ~29 ms, max ≤ 72 ms, no WS drops) and one `pipe_samples` row per live broker (11). Even in calm the State EAs send ~280 tick batches/min instead of 600, 38–56 positions/accounts instead of 60, with 2–7 s silences. EA logs for the 2026-12-09 20:00 Madrid release show no pipe write timeout or reconnect: the backend read the pipe; the State EA stopped sending. Deviation agreed with the user: concluded from these data instead of waiting for the next release. | 0.5 | 0.5 |
| 5 | close | builds, docs, `git mv` | ✅ | Spec closed and archived. | 0.25 | 0.25 |

## Est vs Actual

Total: est 3.75 SP · actual 2 SP. The meter was simpler than estimated.

## Conclusion

The freeze is in the State EA, not the backend or the browser: its single timer does every read and the per-minute file work, so it falls behind and goes silent. The fix is a new EA spec. The meter stays on to check it.
