# V32 — Optional readable invitations
- Existing generic and guest links continue to work. New optional link uses `/i/<bounded-ascii-couple-and-side>~<opaque-invite-token>[/<opaque-guest-token>]`; label comes from published content and is never an identifier or authorization decision.
- Keep guest names out of URLs. The underlying random tokens, original published-only access, revocation, RSVP and media gates remain authoritative. No database migration.
- Generic OG metadata is canonical, not the personal or cosmetic URL. Full/lite transitions preserve the chosen readable link.
- Existing QR and share actions remain unchanged. Local demo does not create live readable routes.
