# Plan — Oyo Election Monitor (resumed after PC shutdown)

## Completed (this session)

### Shared active-election util
Created `src/lib/results/active-election.ts` with `getActiveElectionId()`, `getActiveElectionType()`, `getActiveElectionConfig()` — LGA (29 Dec 2026) vs Governorship (6 Feb 2027) selected by current date.

### Removed hardcoded `elec-oyo-gov-2027` (all replaced with `getActiveElectionId()`)
- `src/app/api/whatsapp/webhook/route.ts` — removed local duplicate, imports shared util
- `src/lib/supabase/data-service.ts` — lines 124, 778, 836, 838
- `src/components/situation-room/SituationRoomView.tsx` — line 135
- `src/components/reviewer/ReviewDeskView.tsx` — line 178
- `src/lib/results/pu-vote-calculator.ts` — line 122
- `src/contexts/ElectionDataContext.tsx` — defaults + candidate fallback
- `src/app/results/page.tsx` — default election id
- `src/app/page.tsx` — result links
- `src/app/coverage/page.tsx` — result links
- `src/components/public/OyoStateMap.tsx` — default electionId
- `src/components/public/HeroLiveCollationSimulation.tsx` — result link
- `src/components/incidents/IncidentsView.tsx` — incident election_id

### Keepalive route deleted
Removed empty `src/app/api/cron/keepalive/route.ts` (was in working tree diff as deletion).

### Missing polling units — fully integrated (101/101)
Fixed `scripts/resolve_missing_pus.py`:
- Cell text was triplicated (regex `^...$` anchors prevented match); removed anchors, extract first match
- Ward heading style is `Heading2` (no space) in raw XML — fixed check
- LGA/ward/name text triplicated — added `dedup_triple()` helper
- **All 101 missing PUs resolved** with names + full INEC codes
- Mapped each missing PU to its project ward/LGA ID in `src/data/oyo-hierarchy.ts`
- Added 101 PU entries to `ALL_OYO_POLLING_UNITS`
- **PU count: 6,289 → 6,390** (matches expected baseline exactly)
- `npm run build` — compiles successfully, TypeScript clean

### Pre-existing (uncommitted from before PC shutdown)
- `6289` → `6390` PU count across all `src/` (now redundant since actual count is 6,390)
- Election dates updated (Gov: Feb 6 2027; LGA Chair: Dec 29 2026)
- LGA Chairmanship candidates added (`LGA_CHAIRMANSHIP_CANDIDATES` + map entries)
- CountdownTimer + selectedElectionId wired on results/coverage pages

## Remaining
- `review-results.ts` (~95 hardcoded `elec-oyo-gov-2027`) — static seed fixture tied to governorship election; acceptable as-is
- Commit when user requests
