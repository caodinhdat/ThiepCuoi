# V42 — Visual hierarchy and usable application chrome

## Objective
CaoDatA's screenshot of the owner dashboard showed disconnected buttons, an oversized trial-account banner and summary, uneven filter alignment, and too much content before the actual invitations. Reorganize the product around the owner's most important action rather than continuously adding features.

## Design rules
- Separate application UI from the invitation artwork. Preserve Times New Roman and Vietnamese diacritics. Warm neutral surfaces, deep wine accent only for primary action/active state; muted but readable metadata; status-specific colors + text.
- Use an 8px-based spacing rhythm (4/8/12/16/24/32/48), consistent surface borders, radius and elevation; primary actions first, secondary controls visually quieter. Form labels 14px+, body around 16px, touch targets 44px+, responsive wrapping or deliberate horizontal scroll for navigation, keyboard focus visible.
- Desktop workspace sidebar groups work vs account actions. On small screens use a horizontally scrollable navigation rail and compact metrics, not a vertical wall of duplicated buttons. Header contains only creation actions. First show the dashboard summary then the actual invitation list; account/plan and guidance are secondary. 
- A card should visually identify the wedding, date, status and number of replies, with one emphasized edit action. Search/status fields align and have clear labels; empty states provide the next action.
- Catalog: separate style choices from search/collection/entitlement, aligned selection controls, consistent cards/actions/badges. Collection selection and clear are synchronized with URL; existing policies remain authoritative.
- Follow through on existing project, admin and editor screens with shared icon/spacing/control rules. Do not alter invitation content, text animation, data schema, permissions, API, or music.
- Validate screenshot/size across mobile and desktop; preserve real and review route/role behavior. No new external images, libraries, configuration, paid service or remote migration.

## Acceptance
- Dashboard: no redundant shortcut row or large full-width account banner; creation CTA, metrics, search/list visible in readable order. Verify viewport 320, 390, 768, 1024, 1365, keyboard and role navigation.
- Catalog: direct Atelier URL, clear restores all policy-visible results, collection choice reflected in URL, reload and Back restore collection.
- Existing create/edit/save/publish, owner/admin and guest tests continue passing. Preserve public locked backend.

### Follow-up regression
On a slower local Chromium run the first envelope tap occasionally arrived before hydration. Keep SSR artwork visible but mark opening controls disabled with a loading cue until handlers mount; test delayed JavaScript, then first enabled tap. No change to music selection or playback.
