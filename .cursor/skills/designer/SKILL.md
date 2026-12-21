---
name: quikly-admin-design
description: >-
  Designer skill for BookQuikly staff/admin SaaS UIs: white canvas, warm near-black
  ink, a single blue brand accent (partner themeColors, default #2563eb), hairline
  borders, calm motion, FontAwesome icons, Tailwind CSS, and Quikly shared components
  (ReportTable, FormSelectWithSearch, FormInputNumber, ThemedFormActionButtons). Use
  when designing, building, styling, restyling, or reviewing dashboards, settings,
  data tables, forms, sidebars, or React/Inertia staff UI, and when the user wants
  Airbnb-like, clean, warm, modern polish or says "make it look better" in this repo.
  Prefer this skill for admin visual polish; do not use for marketing landing pages.
---

# Quikly admin design

Build staff and admin UIs that feel restrained, warm, and confident: white canvas, warm ink, one blue accent, hairlines over heavy chrome. Data and content lead; UI chrome recedes. Visual language is inspired by publicly observable Airbnb traits, adapted for BookQuikly. Never use Airbnb’s logo, icons, or proprietary fonts. Never introduce shadcn/ui or Lucide.

Marketing / promotional landing pages are out of scope. Defer to existing expressive-landing guidance there.

## First steps

1. Stack is AdonisJS + Inertia + React + TypeScript, Tailwind CSS v4, FontAwesome, and `ThemeContext` / `getCurrentThemeColors()`. Do **not** add shadcn, Lucide, or an Airbnb `globals.css` drop-in.
2. Read [tokens.md](tokens.md) for the default blue palette, neutrals, type, spacing, and `--theme-color-*` vars.
3. Prefer existing Quikly primitives over new one-offs. Workspace rules win on component choice (ReportTable, FormSelectWithSearch, FormInputNumber, ThemedFormActionButtons, Switch, menu aliases, no em dash).
4. Font is already **Inter Variable** via `@fontsource-variable/inter` in `inertia/css/app.css`. Do not claim Cereal/Circular.

## Core principles

1. **White canvas, warm ink.** Background `#fff`. Text near-black `#222222` (or `text-gray-900`), never pure `#000`. Secondary text `#6a6a6a` / `text-gray-500` (do not go lighter for body text).
2. **One accent.** Brand blue (default `themeColors['600']` → `#2563eb`) is reserved for the primary action on a screen, active nav indicators, key links, and the single most important chart series. Everything else is grayscale. If more than ~5% of a screen is brand blue, remove some.
3. **Hairlines, not shadows.** Separate with 1px `border-gray-200` / `border-gray-100`. Elevation only for floating layers: popovers, dropdowns, dialogs, card hover.
4. **Soft geometry.** Inputs and dense controls `rounded-lg`. Cards `rounded-xl` / `rounded-2xl`. Chips and search pills `rounded-full`. Keep existing Quikly CTAs that already use `rounded-full` (`ThemedFormActionButtons`) rather than inventing a second button system.
5. **Generous space.** Prefer more padding: card `p-6`, page gutters `px-4 md:px-6 lg:px-10`, content max-width aligned with existing staff layouts (~1280px where applicable).
6. **Sentence case.** No ALL CAPS labels, no letter-spaced eyebrows. Weight (500/600) does hierarchy.
7. **Content first.** Avoid decorative gradients, glassmorphism, heavy illustrations, and colored card backgrounds.
8. **Calm motion.** ~250ms with `cubic-bezier(0.2, 0, 0, 1)`. Subtle press (`active:scale-[0.98]` where appropriate). Respect `prefers-reduced-motion`.

## Brand / accent

Partners pick a color theme. Always resolve accent from theme context when available:

```tsx
const { getCurrentThemeColors } = useThemeContextSafe()
const themeColors = getCurrentThemeColors()
// Primary CTA fill: themeColors['600'] (default blue #2563eb)
// Hover: themeColors['700'] (#1d4ed8)
// Soft fill / selected: themeColors['50'] / ['100']
```

CSS vars set by `ThemeProvider`: `--theme-color-50` … `--theme-color-900`.

Default brand reference (logo / app icon / Footer): `#2563eb` (`blue['600']`).

| Role | Default (blue theme) | How to apply |
|---|---|---|
| Primary action | `#2563eb` | `style={{ backgroundColor: themeColors['600'] }}` or themed shared buttons |
| Primary hover | `#1d4ed8` | `themeColors['700']` |
| Soft surface / selected | `#eff6ff` / `#dbeafe` | `themeColors['50']` / `['100']` |
| Destructive | red palette | `getDangerColor()` / red-600; never brand blue |
| Success / warning | green / amber | tinted neutrals + colored dot; brand blue is not a status color |

Hard-code `#2563eb` only on unthemed public chrome (e.g. marketing footer). In staff UI, prefer `themeColors`.

## Icons (FontAwesome)

Use `@fortawesome/react-fontawesome` and `@fortawesome/free-solid-svg-icons` (or brands when needed). Do not add Lucide or shadcn icons.

- Sizes: `h-3.5 w-3.5` (dense), `h-4 w-4` (default), `h-5 w-5` (empty / hero outline).
- Inherit text color; avoid neon icon fills.
- Archive actions: always `faTrash` (label still “Archive”). Never `faArchive` / `faBoxArchive`.

Common mappings:

| Intent | Icon |
|---|---|
| Archive | `faTrash` |
| Restore | `faRotateLeft` |
| Overflow / more | `faEllipsis` / `faEllipsisVertical` |
| Search | `faMagnifyingGlass` |
| Close | `faXmark` |
| Chevron | `faChevronLeft` / `faChevronRight` / `faChevronDown` |
| Info | `faCircleInfo` |
| Empty outline | matching solid at muted gray |

## Component recipes

### Forms

- Fields from `~/ui/forms`: `FormInput`, `FormTextArea`, `FormInputNumber`, `FormSelectWithSearch`, `PhoneNumberField`, etc.
- Numeric fields: `FormInputNumber` only (never `FormInput type="number"`).
- Dropdowns: `FormSelectWithSearch` for new single-selects.
- Active boolean: `Switch` from `~/ui/components/Switch` + plain “Active” label.
- Create / edit submit + cancel: `ThemedFormActionButtons` / `ThemedFormPrimaryButton` / `ThemedFormCancelButton`.
- Labels `text-sm font-medium`; helper `text-xs text-gray-500`; errors `text-xs text-red-600` with hairline `border-red-500` on the field.
- Dense filters may use `h-9` / `h-10`; default form controls stay comfortable (`h-11`–`h-12` where the shared component already does).

### Buttons

- **Primary:** one per view region. Use themed shared CTAs (`themeColors['600']`), not a new coral/blue hard-coded class soup.
- **Secondary:** ink/gray outline on white (`border-gray-300 bg-white text-gray-800 hover:bg-gray-50`).
- **Destructive:** outline red by default; solid red only inside confirmation dialogs.
- Table row actions: **Manage** (bordered text) + **Archive** (`faTrash` icon button). Do not replace with a coral/blue button row or Airbnb-style ellipsis-only pattern unless the screen already has a dedicated overflow menu.

### Cards

`rounded-xl` or `rounded-2xl`, `border border-gray-200 bg-white p-6`, no static shadow. Interactive cards may add a light hover shadow. Title `text-base font-semibold`; description `text-sm text-gray-500`. Do not nest bordered cards inside bordered cards; use a divider or `bg-gray-50` block.

### Data tables

Use `ReportTable` from `~/components/ReportTable`.

- No zebra stripes; no vertical grid lines. Soft row dividers.
- Header sentence case, muted.
- Numbers `tabular-nums`, right-aligned when monetary/qty.
- Primary identifier column `font-medium`.
- Loading skeletons, empty state, and error state always.
- Profile/tab lists: `variant="embedded"` `size="compact"` inside a hairline rounded wrapper when that matches existing customer tabs.

### Badge / status

`rounded-full px-2.5 py-0.5 text-xs font-medium`. Prefer muted gray background + small colored status dot over saturated fills. Brand blue is not a status color.

### Tabs and filters

- Page tabs: text tabs with a 2px underline on the active tab using `themeColors['600']` / `['500']` (see service form tab nav), not a boxed pill strip unless the screen already uses pills.
- Filter chips: `rounded-full border px-4 h-9`; selected = stronger border + `bg-gray-50` or soft theme fill.

### Dialog / sheet / popover

Rounded (`rounded-xl` / `rounded-2xl`), soft overlay, short sentence-case titles. Footer: secondary left, primary right. Destructive confirms keep semantic red/yellow.

### Empty states

Centered muted FontAwesome icon (~40–48px), `text-base font-semibold` title, one muted sentence, one primary or secondary button. No cartoon illustrations. Use menu aliases in copy (`useCustomersMenuAlias`, etc.).

### KPI / stat

Label (14px muted) → value (large semibold, `tabular-nums`) → delta (12px muted; success/destructive only for the sign). Avoid icons in colored circles.

### Charts

Ink/gray first; brand blue for the one series that matters. Hairline horizontal grid only; flat fills or very light area opacity. Headline number above the chart; muted delta line.

## Layout

- Align with the existing staff shell (sidebar + content). Do not invent a parallel sidebar system.
- Page header: title ~`text-2xl`/`text-[32px] font-semibold tracking-tight`, optional muted description, actions right; ~32–40px before content.
- Vertical rhythm: ~24px between cards, ~48px between major sections.
- Responsive: tables use `ReportTable` mobile cards or horizontal scroll; tap targets ≥ 44px where practical.

## Copy and product rules

- Sentence case, short, friendly (“Add customer”, not “ADD CUSTOMER”).
- No em dash (`—`) in UI strings; use period, comma, colon, parentheses, or hyphen.
- Customers / staff / branches display names via menu alias hooks, never hard-coded “Patient” / “Customer” when aliases exist.
- Prefer `/staff/` routes; do not add partner-route UI patterns.

## Accessibility

- Text contrast ≥ 4.5:1. Do not lighten muted text below `#6a6a6a` on white for essential copy.
- Never use brand blue alone to convey state; pair with icon or label.
- Keep visible focus rings; do not strip focus styles from shared controls.

## Do / Don't

Do:

- Use FontAwesome, `themeColors`, and Quikly shared form/table/action components.
- Use whitespace and hairlines to group content.
- Offer skeletons for async views.
- Keep one primary CTA per view region.

Don't:

- Add shadcn, Lucide, coral/Rausch, or Airbnb assets/fonts.
- Hard-code blue in staff UI when `getCurrentThemeColors()` is available.
- Use brand blue for destructive or warning actions.
- Put heavy shadows on static cards, gradients, glass blur, or colored sidebars.
- Fight workspace rules (ReportTable actions, FormSelectWithSearch, FormInputNumber, ThemedFormActionButtons, Switch+Active, menu aliases).
- Nest bordered cards or zebra-stripe tables.

## Output expectations

When building or restyling UI:

1. State assumptions in one line (Inertia/React, Tailwind v4, themed blue yes/no, dark mode: follow existing app; do not invent a parallel dark theme unless the surface already has one).
2. Produce complete TSX with Quikly components and themeColors / Tailwind utilities. Prefer semantic gray + theme vars over scattered hex.
3. Include loading, empty, and error states for data views.
4. On review: flag overuse of brand color, static card shadows, all-caps labels, zebra tables, inconsistent radii, Lucide/shadcn introductions, and missing shared primitives; then give the fixed code.

## Additional resources

- Token tables: [tokens.md](tokens.md)
- Theme source: `inertia/utils/_color_pallets.ts`, `inertia/contexts/ThemeContext.tsx`
- Shared UI: `inertia/components/ReportTable.tsx`, `inertia/ui/forms/`, `inertia/ui/components/ThemedFormActionButtons.tsx`
