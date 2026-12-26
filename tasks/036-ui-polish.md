# V36 — Polish product, workspace and invitation controls

## Audit
- Opened the actual local Worker pilot in Chromium, using normal public links and real test owner/admin sign-ins. The landing, catalog, editor, guest demo, owner dashboard and admin config were inspected at 390×844 and 1365×900.
- Mobile landing's three invitation covers collapsed into tiny marks: the grid's centered shrink-to-fit container needed an explicit width.
- The active admin configuration nav was almost blank: its permanent burgundy text color was applied on the active burgundy background.
- The logged-in navigation and editor tabs were crowded and visually inconsistent. Dashboard action links could be just 36px high; RSVP choices had only 5px padding.
- Dashboard counts lacked clear separation, and catalog filter controls lacked a containing surface.

## Changes
- Fixed the responsive landing cover grid, improved card hierarchy, action sizing, clear active navigation states and consistent borders, focus outlines, and form contrast.
- Grouped the catalog filters, styled signed-in and admin navigation with readable active states, and differentiated dashboard metrics and account tier.
- Made editor tabs consistent, clarified preview chrome, improved mobile bottom navigation and radio RSVP touch targets. Essential controls retain keyboard focus visibility; transitions respect reduced-motion.
- Preserve Times New Roman / Vietnamese support, invitation template colours and artwork, role authorization and API data contracts. No new assets, credentials, or third-party music.

## Verification
- Production build and local pilot screenshot audit.
- Regression spec: mobile cover dimensions, catalog/control hit target, real admin active nav text colour, guest RSVP touch targets and no horizontal overflow.
- V33 motion and V34 music pilot tests accompany the visual checks.
- Cloudflare production configuration, paid checkout, Google OAuth and third-party streaming availability are out of scope for this UI change; local pilot uses synthetic data only.
