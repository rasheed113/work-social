# Work Social — UI Design System (Light Glass 2027)

**Status:** Approved engineering standard for the full-app Modern 2027 transformation under PR #288 and subsequent explicitly authorized implementation work.

## 1. Product quality target
Work Social should feel like a current, carefully engineered mobile-first social and work platform. Avoid dated, oversized, card-heavy layouts and excessive empty space. The target is **compact + readable + premium + responsive**, not simply making every element smaller.

Every surface must have a clear hierarchy, consistent spacing, useful density, predictable interaction, and real behavior.

## 2. Established visual DNA
| Token | Standard |
|---|---|
| Appearance | Light Coco; no dark theme by default |
| Primary | `#2563EB` |
| Primary hover/pressed | `#1D4ED8` |
| Primary soft surface | `#EFF6FF` |
| Page background | `#FFFFFF` |
| Secondary surface | `#F8F9FA` |
| Main text | `#111827` |
| Border | `#E5E7EB` |
| Typeface | Poppins |
| Card radius | typically 12px |
| Control radius | typically 8px |
| Pill radius | 999px |
| Touch target | aim for at least 44px where practical |

Use existing CSS variables/design tokens when available. Do not create a competing token system or duplicate global styles. Verify actual token definitions before changing them.

## 3. Density and layout
- Prefer compact headers, toolbars, tabs, metadata rows, filters, and action groups.
- Remove redundant padding, repeated labels, oversized cards, and decorative blank areas when they do not add meaning.
- Use consistent spacing steps and align related controls.
- Keep primary content visible early in the viewport.
- Use responsive grids only where they improve the information hierarchy.
- Avoid horizontal overflow at narrow mobile widths.
- Do not compress text to unreadable sizes. Body text, form labels, metadata, and touch targets must remain legible.
- Do not make every control full-width or every section a separate large card.
- Avoid fixed heights that clip translated text, validation messages, or keyboard-resized content.

## 4. Components
### Buttons
- Use concise labels and consistent height/shape.
- Primary, secondary, neutral, and destructive actions must be visually distinguishable.
- Destructive actions (Delete, Remove, Move to Trash, Empty Trash) use the established destructive/red treatment and a meaningful confirmation where data loss is possible.
- Disabled/loading states must be genuine and explainable; never show success before the operation succeeds.

### Inputs and forms
- Use consistent labels, input heights, focus rings, validation, and error placement.
- Group related fields; avoid oversized form shells.
- Show calculated values only from the real existing calculation path.
- Save, Update, Publish, Cancel, and Close must remain reachable on small screens and with the keyboard open.
- Follow the no-sticky/no-aggressive-auto-scroll keyboard preference in the coverage standard.

### Cards and lists
- Use cards only when grouping or hierarchy benefits from them.
- Prefer compact list rows for repeated records.
- Keep metadata secondary and avoid repeated headings.
- Empty, loading, error, and populated states need distinct, useful presentation.

### Menus, dropdowns, dialogs, sheets
- Match the light theme; do not rely on dark browser-native selects where the product uses custom light controls.
- Menus must fit the viewport, scroll when necessary, and have visible selected/focus states.
- Dialogs must have clear title, body, actions, close/back behavior, and safe-area handling.
- Never let a menu, tooltip, or dialog become inaccessible behind the keyboard or viewport edge.

### Media and uploads
- Use modern previews, clear selection counts, remove/retry controls, and explicit size/type feedback.
- Preserve real camera/gallery/storage behavior and permission handling.
- Do not substitute fake upload progress or placeholder images for actual uploads.

## 5. Responsive and accessibility baseline
- Verify at minimum 360px and 390px CSS viewport widths, plus a wider mobile/tablet layout where applicable.
- Respect device safe areas and browser viewport changes.
- No clipped labels, hidden primary actions, accidental horizontal scrolling, or overlapping fixed elements.
- Preserve semantic controls, keyboard focus, accessible names, visible focus, and sufficient contrast.
- Touch targets should be comfortable; compact visual styling must not shrink the interactive hit area below usable size.

## 6. Motion and feedback
- Use restrained, purposeful transitions.
- Respect reduced-motion preferences.
- Feedback must reflect real operation state: pending, success, validation error, or failure.
- Avoid stacking redundant toasts, banners, confirmations, and warnings.

## 7. Scope protection
A visual polish task must preserve existing authentication, permissions, business logic, calculations, RPCs, database schema, and data behavior unless the task explicitly authorizes a functional change. Any required functional change must be called out separately in the PR.


## 8. Work Social — Light Glass 2027 visual direction

**Approved visual benchmark:** ERGS Dynamics (the user's company product). Reuse its visual language and component principles, not its dark theme, page background, or brand-specific assets. Work Social remains a LIGHT interface.

### 8.1 Visual principles
- Premium light glass surfaces: translucent white layers, restrained backdrop blur, soft white highlights and subtle layered depth.
- Blue remains the primary action color (#2563EB); cyan (#00E5FF) is a controlled accent for edge highlights, focus, selected states and small gradient details.
- Use cool, light neutral page backgrounds (#FFFFFF / #F8F9FA) and readable dark text. Do not put dark navy/black full-page backgrounds behind the product.
- Cards should have a visible but restrained glass treatment: translucent white fill, fine cool border, soft ambient shadow, optional cyan/blue edge glow, and clear content hierarchy.
- Use gradients as accents and surface lighting, not as noisy full-card fills. Avoid excessive glow, neon overload, heavy blur, or low-contrast text.
- Use consistent iconography, deliberate spacing, crisp controls, and polished pressed/selected states. Do not add decorative controls that imply functionality.

### 8.2 Shared glass-card behavior
- Default glass surface: white with high opacity; translucent layers must remain legible over the light page background.
- Border: subtle cool blue/grey; selected/focused cards may receive a restrained cyan/blue edge.
- Shadow: soft, multi-layered elevation; never use a heavy dark shadow that makes the interface muddy.
- Hover (pointer devices): small lift and border/shadow refinement; no large scaling that shifts surrounding layout.
- Touch: short pressed-state feedback without hover-only affordances.
- Use backdrop-filter only as progressive enhancement; provide a solid/light fallback for browsers and low-end Android devices.
- Avoid applying expensive blur to long scrolling lists or every nested element. Prefer a small number of surface layers.
- Respect prefers-reduced-motion; keep transitions short and purposeful.

### 8.3 Component application
Apply the same visual language consistently to:
- Global shell, navigation, headers, tabs and shortcuts.
- Social Home, post composer, feed cards, post menus and comment/reaction surfaces.
- Friends, search results, friend requests, profile identity rows and actions.
- Marketplace search/filter panels, listing cards, media previews and forms.
- Notifications, unread states and actionable notification cards.
- Pages, Profile, Inbox, Calls, Updates, AI entry surfaces, Worker, Contractor, Teams, Finance, Salary, Expense Manager, Diary, Settings, Trash and every nested dialog/menu/form.
- Empty/loading/error/success states and native-picker entry surfaces.

A module is not visually complete merely because its page header or outer container has glass styling. Inspect and style its child cards, rows, controls, overlays, and conditional states too.

### 8.4 ERGS Dynamics reference boundary
- Reference source: rasheed113/ERGS-Dynamics, especially its design-system principles and css/components/cards.css glass-card treatment (translucent surface, cyan-tinted overlay, refined border/shadow, restrained lift).
- Adaptation: preserve Work Social's light Coco base and existing blue identity; use cyan as a secondary accent.
- Do not copy ERGS dark background tokens (#050816, #0B1224) into Work Social.
- Do not copy ERGS brand marks, content, page structure, or unrelated product-specific UI.
- This is a design-language reference, not permission to change Work Social functionality, data, auth, RLS, calculations or navigation.

### 8.5 Visual acceptance checklist
- [ ] Light theme retained on every route and overlay.
- [ ] Shared surface, border, shadow, radius, typography and spacing are consistent.
- [ ] Glass treatment is visibly intentional, not an almost-flat white card or an unreadable transparent panel.
- [ ] Blue primary and cyan accent are balanced and accessible.
- [ ] Cards, list rows, buttons, inputs, dropdowns, dialogs and empty/error states are included.
- [ ] 360px and 390px layouts remain readable with no horizontal overflow.
- [ ] Keyboard-open forms keep actions reachable without sticky bars or forced auto-scroll.
- [ ] Reduced-motion and low-end-device fallbacks are respected.
- [ ] Existing interactions and business behavior are unchanged.
- [ ] Screenshots/runtime checks are recorded before a module is marked visually verified.

## 9. Soft Colorful Premium 2027 — approved visual target

**Approval:** User selected Option C and explicitly approved the generated eight-screen Work Social mockup on 2026-12-21 as the visual target. This is the current approved direction for future full-app visual redesign work.

### 9.1 Overall visual character
Create a light, soft, colorful, premium mobile-first product. The visual language should feel warm, modern and expressive while remaining professional and highly readable. It must not look childish, overly decorative, neon-heavy, flat, or like the existing interface with random pastel backgrounds applied.

The approved reference composition demonstrates:
- Social Feed: cool blue/lavender identity, polished author rows, colorful story/profile accents, rich media presentation and compact post actions.
- Work dashboard: confident sky-blue earnings hero, blue/mint productivity tiles, clear chart and compact performance summaries.
- Finance: mint/emerald balance hero, colorful action shortcuts, clean chart visualization and readable transaction rows.
- Personal Diary: peach/pink/lavender warmth, expressive journal hero, compact calendar strip, entry previews and prominent new-entry action.
- Games: violet/cyan energetic hero, colorful game tiles and category chips while retaining a premium finish.
- Create Post and Edit Post: clean dedicated editor surfaces, clear audience controls, media previews and obvious Publish/Save/Cancel actions.
- Settings: calm light surface, strong profile identity and colorful but consistent setting icons/rows.

### 9.2 Core palette and semantic use
| Token | Hex | Use |
|---|---|---|
| Cloud background | #F8FAFC | Main app canvas |
| White surface | #FFFFFF | Main cards, sheets and editor surfaces |
| Secondary surface | #F1F5F9 | Neutral grouped areas |
| Primary text | #111827 | Headings and body text |
| Secondary text | #64748B | Metadata and helper text |
| Neutral border | #E8EDF4 | Fine separators and outlines |
| Primary blue | #2563EB | Primary actions and core Work Social identity |
| Blue hover/pressed | #1D4ED8 | Pressed/hover state |
| Soft blue | #DBEAFE | Blue-tinted surfaces |
| Lavender | #EDE9FE | Social and secondary accents |
| Soft pink | #FCE7F3 | Diary and expressive accents |
| Peach | #FFEDD5 | Diary/Finance warm highlights |
| Mint | #D1FAE5 | Work and positive finance surfaces |
| Soft cyan | #CFFAFE | Games/information accents |
| Soft amber | #FEF3C7 | Warnings and highlights |
| Violet | #7C3AED | Games/selected accents |
| Emerald | #10B981 | Positive finance indicators |

Use pastel tones primarily for soft surfaces, icon containers, selected states and illustration accents. Use stronger, accessible foreground colors for text, icons and important controls. Never place pale pastel text on white. Preserve clear contrast and semantic status meaning.

### 9.3 Module color identities
- **Social Media:** lavender + soft blue; warm identity accents and expressive but controlled reaction colors.
- **Work:** sky/electric blue + mint; blue earnings hero, mint productivity/positive indicators, clear data visualization.
- **Expense Manager / Finance:** mint + emerald + peach; positive/negative financial meaning remains explicit and must not rely on color alone.
- **Personal Diary:** peach + pink + lavender; warm journal surfaces and calm entry presentation.
- **Games:** violet + cyan + soft pink; energetic selection surfaces, never a dark/neon takeover.
- **Settings and shared utilities:** neutral cloud/white base with restrained blue and per-setting icon accents.

Each module has a recognizable accent identity but shares the same spacing, typography, radius, controls, elevation and interaction behavior.

### 9.4 Surface, card and gradient treatment
- Prefer a clean cloud/light canvas with white or lightly tinted surfaces.
- Use soft pastel gradient transitions for selected hero panels, module headers, key actions and intentional highlights—not every card.
- Use subtle multi-layer shadows, fine neutral borders and restrained ambient color.
- Retain a light glass quality only as a supporting effect: translucent white highlight, optional subtle blur, and clear solid fallback. Do not make every card translucent.
- Use compact rounded cards and rows with consistent geometry. Avoid large empty cards, thick colored borders, heavy dark shadows and excessive nested containers.
- Charts and visual summaries must represent real application data and preserve existing calculations.

### 9.5 Typography, density and controls
- Keep Poppins and existing established typography unless an evidence-based reason requires a change.
- Use clear heading/body/metadata hierarchy and readable financial numbers.
- Compact spacing and card height without shrinking text or touch targets.
- Use concise, distinct primary/secondary/destructive actions.
- Use custom light dropdowns, date pickers, calendars, dialogs, sheets and menus where the product already owns the interaction. Do not expose dark native Android/browser controls in place of the established custom light UI.
- Keep Create/Edit Post actions and every other form action reachable when the Android keyboard is open; follow the no-sticky/no-aggressive-auto-scroll requirement in AGENTS.md and FULL_UI_COVERAGE.md.

### 9.6 Reference fidelity and content safety
The approved mockup is a visual reference, not a pixel-perfect implementation contract and not production content. Do not copy sample identities, avatar photos, earnings, balances, transaction labels, chart values, post text or game artwork as hardcoded data. Use actual existing data, existing image assets and real working flows. Where the mockup depicts a component that does not exist in the real product, do not invent a feature; record the gap and request approval if needed.

### 9.7 Visual acceptance checklist
- [ ] Soft Colorful Premium direction is recognizably applied; not merely random pastel recoloring.
- [ ] Light Coco/cloud base retained; no dark full-page theme.
- [ ] Social, Work, Finance, Diary and Games each have the specified accent identity.
- [ ] Shared typography, spacing, radii, controls and navigation remain consistent.
- [ ] Gradients are purposeful and restrained; pastel text remains accessible.
- [ ] Surfaces have refined depth without excessive blur, neon or heavy shadows.
- [ ] Dashboards, feeds, forms, menus, dialogs, pickers, uploaders and nested states are covered.
- [ ] Real content and real application state are used; no mockup sample data is copied.
- [ ] 360px and 390px widths and short keyboard-open viewports remain usable.
- [ ] Keyboard actions remain reachable without sticky bars or forced aggressive auto-scroll.
- [ ] Reduced-motion, safe areas, low-end Android fallbacks and touch targets are respected.
- [ ] Existing interactions, calculations, auth, RLS, data and navigation remain unchanged.
- [ ] Screenshots and runtime evidence are recorded before a module is marked visually verified.
