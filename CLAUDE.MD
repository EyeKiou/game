# CLAUDE.md — GAMEON UI/UX & Design System

## 1. Project Context

The GAMEON project is already developed and the existing application is functional.

Your responsibility is to improve and professionalize the **frontend UI/UX, visual design, component system, layouts, and user experience**.

GAMEON is a premium live entertainment and interactive game-show platform.

**Brand identity:**
- Brand: GAMEON
- Parent brand: EYEKIOU
- Tagline: Your Party. Your Game Show.
- Slogan: SCAN. PLAY. LAUGH. WIN.

GAMEON is not simply a quiz application. It transforms real-world events, parties, corporate gatherings, hotels, and entertainment venues into interactive live game shows.

The platform has three primary interfaces:

1. Admin / Event Management Dashboard
2. Live TV / Projector Display
3. Player Mobile Interface

Each interface must have a consistent brand identity but a different visual and interaction approach.

---

## 2. MOST IMPORTANT RULE: DO NOT REBUILD THE PROJECT

The existing project is already set up.

Before making changes:

1. Inspect the complete existing project structure.
2. Identify the current frontend framework, styling system, component library, routes, layouts, and reusable components.
3. Review the existing pages and understand how they work.
4. Identify existing design inconsistencies and opportunities for improvement.
5. Create a UI improvement plan before implementing.

### Strict restrictions

- Do NOT rebuild the project.
- Do NOT initialize a new project.
- Do NOT change the backend architecture.
- Do NOT modify database schemas or Prisma models.
- Do NOT change API contracts.
- Do NOT change authentication logic.
- Do NOT modify business logic or game-engine functionality.
- Do NOT remove existing features.
- Do NOT replace working functionality with static mockups.
- Do NOT introduce unnecessary dependencies.
- Do NOT rewrite existing functionality just to change its appearance.

Preserve all existing routes, data flows, API integrations, Socket.IO connections, authentication, permissions, and application behavior.

If an existing component already works, improve its presentation rather than replacing its functionality.

If a UI change requires modifying application logic, keep the change minimal and strictly frontend-related.

---

## 3. Visual Design Direction

The desired visual identity is:

**Premium Dark SaaS + Live Entertainment**

The interface should combine:

- Linear's clean and organized layouts.
- Stripe's professional dashboard experience.
- Vercel's minimal interface design.
- Premium live TV game-show visuals.

The design must feel modern, premium, professional, energetic, and easy to use.

Avoid:
- Generic admin dashboard templates.
- Excessive gradients.
- Excessive glassmorphism.
- Too many colorful elements.
- Unnecessary animations.
- Oversized cards.
- Crowded layouts.
- Excessive borders and shadows.
- Childish game interfaces.
- Inconsistent spacing and typography.

The UI should be visually impressive without sacrificing usability.

### Design philosophy

Use a restrained visual approach for dashboards and management pages.

Use stronger colors, motion, and visual effects for:
- Live competitions.
- Game interactions.
- Countdown timers.
- Scoreboards.
- Winner announcements.
- Prizes and rewards.

---

## 4. Brand Color System

Use the following brand palette consistently.

### Primary colors

| Name | Hex |
|---|---|
| Deep Midnight | #10111B |
| Dark Navy | #171A2B |
| Electric Purple | #7856FF |
| Neon Cyan | #22D3EE |
| Electric Pink | #FF4FA3 |
| Bright Yellow | #FFD84D |
| White | #FFFFFF |

### Supporting colors

| Name | Hex |
|---|---|
| Surface Dark | #202338 |
| Surface Elevated | #292D45 |
| Border | #383D57 |
| Muted Text | #A7ADC2 |
| Success | #35D39A |
| Error | #FF5C70 |
| Warning | #FFB84D |

### Color usage

- Main application background: Deep Midnight.
- Sidebar: Dark Navy.
- Primary actions: Electric Purple.
- Interactive highlights: Neon Cyan.
- Competition highlights: Electric Pink.
- Prizes and rewards: Bright Yellow.
- Main text: White.
- Secondary text: Muted Text.

Use gradients selectively.

Signature gradient:

`linear-gradient(135deg, #7856FF 0%, #22D3EE 100%)`

Premium gradient:

`linear-gradient(135deg, #171A2B 0%, #30205D 100%)`

Do not use all accent colors in every component.

---

## 5. Typography

Use:

- Space Grotesk for headings, large numbers, and important labels.
- Inter for body text, forms, navigation, and descriptions.

Typography must have a clear hierarchy.

Use consistent:
- Font weights.
- Heading sizes.
- Line heights.
- Letter spacing.
- Text colors.

Avoid unnecessary uppercase text, except for brand elements and short labels.

---

## 6. UI Component System

Create or improve a consistent reusable component system.

First inspect the existing component structure and reuse what is already available.

The design system should include:

### Layout
- AppShell
- DashboardLayout
- Sidebar
- Header
- PageHeader
- ContentContainer
- SectionHeader
- ResponsiveGrid

### Navigation
- NavigationItem
- Breadcrumbs
- Tabs
- DropdownMenu
- MobileNavigation

### Buttons
- PrimaryButton
- SecondaryButton
- GhostButton
- DestructiveButton
- IconButton

### Cards
- BaseCard
- StatCard
- EventCard
- GameCard
- ParticipantCard
- PrizeCard
- ActivityCard

### Data display
- StatusBadge
- Avatar
- AvatarGroup
- ProgressBar
- EmptyState
- Tooltip
- DataTable
- Pagination

### Forms
- FormField
- TextInput
- Select
- Textarea
- Checkbox
- RadioGroup
- Toggle
- DatePicker
- FileUpload

### Feedback
- Modal
- Drawer
- ConfirmationDialog
- Toast
- Alert
- Skeleton
- LoadingState

### Game-specific components
- QRCodePanel
- PlayerConnectionIndicator
- LiveStatusIndicator
- CountdownTimer
- ScoreDisplay
- Leaderboard
- TeamCard
- WinnerAnnouncement
- PrizeReveal
- GameInstructions
- GameProgressIndicator

All components must have consistent:
- Border radius.
- Padding.
- Spacing.
- Typography.
- Colors.
- Hover states.
- Focus states.
- Disabled states.
- Loading states.

Avoid duplicated components that perform the same visual purpose.

---

## 7. Dashboard Design

The dashboard is the primary management interface.

Its design should be clean, information-rich, and easy to navigate.

### Sidebar navigation

Use a modern, compact sidebar with:

- GAMEON logo.
- Dashboard.
- Events.
- Game Library.
- Participants.
- Prizes.
- Analytics.
- Settings.

Include a visually distinct Create Event call-to-action.

The active navigation item should have a subtle purple highlight.

On smaller screens, use an appropriate collapsible navigation or mobile menu.

### Dashboard main content

Recommended sections:

1. Welcome / Overview header.
2. Important statistics.
3. Active or upcoming event.
4. Your Events.
5. Game Library preview.
6. Live Leaderboard, when applicable.
7. Recent Activity.
8. Event Analytics.

Use cards and grids thoughtfully.

Avoid showing too much information at once.

Prioritize the most important actions.

### Event cards

Each event card should support the existing data and functionality.

Visually present:
- Event name.
- Event image or cover.
- Event date.
- Event status.
- Number of participants.
- Event duration, if available.
- Relevant management actions.

Use clear status indicators:
- Live.
- Upcoming.
- Draft.
- Completed.
- Cancelled.

Do not invent data when the actual data is unavailable.

---

## 8. Event Management UI

Improve the visual experience of all existing event-related pages.

Focus on:

- Event list.
- Event details.
- Create event.
- Edit event.
- Event settings.
- Event participants.
- Game selection.
- Event preparation.
- Event results.

The Create Event experience should feel like a guided and intuitive workflow.

Use clear sections, progress indicators, and helpful descriptions.

Do not unnecessarily expose users to complex technical settings.

Make the most important actions obvious.

---

## 9. Game Library UI

The Game Library is an important part of the GAMEON experience.

Design attractive game cards with:

- Game cover or thumbnail.
- Game name.
- Short description.
- Player count.
- Estimated duration.
- Difficulty.
- Language compatibility.
- Equipment requirements, where available.

Use visual categories and filters.

Provide a clean distinction between:
- Digital games.
- Physical games.
- Team games.
- Individual games.
- Audience participation games.

The game cards should look like a premium entertainment product, not ordinary admin cards.

---

## 10. Live Display Interface

The TV / projector display is one of the most important parts of GAMEON.

It must be designed independently from the dashboard.

### Design requirements

- Full-screen experience.
- 16:9 presentation-first layout.
- Large readable typography.
- Strong contrast.
- Clear visual hierarchy.
- Minimal unnecessary interface elements.
- Smooth transitions.
- Professional game-show atmosphere.

Use the GAMEON dark theme with controlled neon accents.

Important UI elements:

- Event branding.
- Game title.
- QR code.
- Connected participant count.
- Player avatars.
- Question or challenge.
- Countdown timer.
- Answer options.
- Team scores.
- Leaderboard.
- Winner announcements.
- Prize reveals.

The display must remain readable from a distance.

Avoid small text and dense layouts.

Do not expose private host controls or confidential game answers on the public display.

Preserve all existing real-time functionality.

---

## 11. Player Mobile Interface

The player interface must prioritize usability and speed.

Players should be able to understand what to do immediately.

Design for mobile-first usage.

Focus on:

- Simple registration.
- Player profile.
- Waiting room.
- Game instructions.
- Answer submission.
- Buzzer interaction.
- Team information.
- Personal score.
- Notifications.
- Game results.

Use:
- Large touch targets.
- Clear buttons.
- Short instructions.
- High contrast.
- Responsive layouts.
- Smooth interaction feedback.

Avoid complex navigation.

The player should spend their time playing, not figuring out how to use the application.

---

## 12. Animation and Interaction

Use the animation library already installed in the project.

If Framer Motion is already available, use it consistently.

Animations should be subtle and purposeful.

Recommended:
- Smooth page transitions.
- Card hover interactions.
- Button feedback.
- Dropdown transitions.
- Modal animations.
- Score count-up.
- Countdown effects.
- Winner celebration.
- Prize reveal animations.

For dashboards, keep animations restrained.

For live game experiences, allow more expressive animations.

Respect reduced-motion accessibility preferences.

Do not add animations that negatively affect performance or interfere with real-time updates.

---

## 13. Responsive Design

Every UI change must be responsive.

Test the experience across:

- Large desktop.
- Standard desktop.
- Laptop.
- Tablet.
- Mobile.

The dashboard should adapt intelligently.

The TV Display should prioritize large-screen presentation.

The player interface should prioritize mobile devices.

Avoid horizontal overflow, broken grids, clipped content, and inaccessible controls.

---

## 14. UX and Accessibility

Follow modern accessibility practices.

Ensure:
- Proper semantic HTML.
- Keyboard navigation.
- Visible focus states.
- Accessible form labels.
- Sufficient color contrast.
- Useful validation messages.
- Clear error states.
- Screen-reader-friendly controls where applicable.

Every interactive element must have a meaningful action.

Do not create decorative buttons that do nothing.

Do not use placeholder interactions as replacements for existing functionality.

---

## 15. Implementation Strategy

Work incrementally.

### Phase 1 — Audit

Inspect the existing frontend and report:

- Current UI structure.
- Existing components.
- Existing styling approach.
- Pages that need improvement.
- Inconsistent design patterns.
- Missing reusable components.

Do not make destructive changes.

### Phase 2 — Design System

Establish a consistent design system.

Implement:
- Color tokens.
- Typography.
- Spacing.
- Border radius.
- Shadows.
- Component variants.
- Global styles.

Use the project's existing styling conventions.

### Phase 3 — Core Layout

Improve:
- Application shell.
- Sidebar.
- Header.
- Navigation.
- Responsive behavior.
- Page layouts.

### Phase 4 — Page Improvements

Improve the existing pages in priority order:

1. Dashboard.
2. Events.
3. Event details and creation.
4. Game Library.
5. Participants.
6. Prizes.
7. Analytics.
8. Settings.
9. Live Display.
10. Player Mobile Interface.

Preserve existing functionality on every page.

### Phase 5 — Quality Assurance

After implementation:

- Run the existing build command.
- Run linting.
- Run TypeScript checks.
- Fix UI-related errors.
- Check responsive behavior.
- Check all navigation.
- Check forms and interactions.
- Verify that existing API and real-time integrations still work.

Do not claim that a feature works unless it has actually been tested.

---

## 16. Code Quality Rules

- Use reusable components.
- Keep components focused and maintainable.
- Avoid unnecessarily large page components.
- Avoid duplicated styles.
- Avoid hardcoded colors when design tokens are available.
- Use TypeScript correctly.
- Follow existing naming conventions.
- Preserve existing project architecture.
- Avoid unnecessary dependencies.
- Keep accessibility in mind.
- Do not introduce fake data into production interfaces.
- Do not remove existing functionality.
- Do not change backend contracts.

Prefer clean, maintainable code over quick visual hacks.

---

## 17. Final Design Quality Standard

The finished product should look like a professionally designed commercial SaaS platform.

It should feel:

- Premium.
- Modern.
- Minimal.
- Consistent.
- Fast.
- Intuitive.
- Entertainment-focused.
- Production-ready.

The visual quality must be consistent across every page.

Do not focus only on the dashboard while leaving the rest of the application visually inconsistent.

### Final instruction

Start by auditing the existing project.

Then propose a concise implementation plan based on the actual codebase.

Implement the improvements incrementally without rebuilding the application.

**Your mission is to make the existing GAMEON product look and feel like a premium international game-show platform — without breaking anything that already works.**

---

## 18. Project Skills (.claude/skills)

Stack: Next.js 15 App Router + React 19 + Tailwind v4 (apps/web), NestJS 11 + Prisma (apps/api), served by the web app on Vercel; live updates through Supabase Realtime, pnpm + Turbo monorepo.

Use these skills for this codebase:

| Task | Skill |
|---|---|
| Any UI review, accessibility or UX audit | web-design-guidelines |
| React components, Next.js pages, performance | vercel-react-best-practices |
| HTML/CSS/client JS patterns (dialogs, forms, motion, CWV) | modern-web-guidance |
| App Router routing, layouts, Server/Client Components | nextjs |
| Landing page and public metadata | seo |
| Input handling, auth flows, sockets, dependencies | security-and-hardening |
| Bug fixes and logic changes (e.g. showFlow, gameRules) | test-driven-development |
| NestJS endpoints and tests (within section 2 limits) | nestjs-feature, nestjs-testing |
| Cross-module type contracts (packages/types) | api-and-interface-design |

Not applicable to this stack; ignore unless it changes:
- shadcn: no components.json; use the in-house components in apps/web/src/components/ui.
- next-cache-components: Next.js 16 only; this project is on 15.
- nestjs-data: covers Drizzle/TypeORM; this project uses Prisma, and schema changes are prohibited.
- vercel-react-native-skills: there is no native app; the player interface is mobile web.

Skills never override sections 2 and 16 of this file.
