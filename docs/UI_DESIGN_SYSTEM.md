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