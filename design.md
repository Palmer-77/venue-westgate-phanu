# Design: Venue Westgate

The shared system for the resident LIFF and staff CMS. The implementation tokens live in `apps/web/src/tokens.css`.

## System
- Genre: modern-minimal, using the Niti VN-WG brand identity
- Shape: app screens inside the existing LIFF and CMS shells
- Theme: light brand system with Niti VN-WG cream, navy, orange and leaf green
- Axes: cream background, white cards, navy headings, slate secondary text and orange actions
- Posture: restrained brand colour, with the existing layout and workflows retained

## Tokens
`apps/web/src/tokens.css` is the source of truth. Its roles are:
- `--vnwg-*`: official Niti VN-WG brand colors
- `--color-paper`, `--color-paper-2`, `--color-paper-3`: cream ground and white work surfaces
- `--color-ink`, `--color-ink-2`, `--color-muted`, `--color-rule`: navy text hierarchy, slate secondary text and greige dividers
- `--color-accent`, `--color-accent-ink`, `--color-focus`: orange actions, white text and focus
- `--font-display`, `--font-body`: Poppins headings and Kanit-first Thai body text
- `--radius-card`, `--radius-control`, `--radius-pill`, `--shadow-card`: surface and control shape

## Controls
- Primary: orange fill, white text, 12px radius, 44px minimum hit target
- Secondary: white surface, navy outline and text, same radius and hit target
- Status: leaf green success and existing error token

## Motion
- Character: calm; short state transitions only
- Reduced motion: transitions collapse immediately

## Exports
`apps/web/src/tokens.css` is the source of truth for this project. No external token format is exported.
