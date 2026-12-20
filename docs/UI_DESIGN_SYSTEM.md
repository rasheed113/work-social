# Work Social — 2026 UI Design System

**Status:** Engineering standard for new UI work and approved UI polish. This document does not authorize a global redesign by itself.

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
