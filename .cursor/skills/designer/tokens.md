# Quikly admin design tokens

Source of truth for partner palettes: `inertia/utils/_color_pallets.ts`.  
Runtime application: `inertia/contexts/ThemeContext.tsx` (`--theme-color-*`).  
Default theme key: `blue` (logo / app icon / Footer `#2563eb`).

Do not install Airbnb coral CSS variables. Do not claim Cereal or Circular fonts.

## Default brand blue (`colorPalettes.colors.blue`)

| Shade | Hex | Typical use |
|---|---|---|
| 50 | `#eff6ff` | Soft selected / tint background |
| 100 | `#dbeafe` | Light fill, skeleton tint |
| 200 | `#bfdbfe` | Soft border |
| 300 | `#93c5fd` | Supporting tint |
| 400 | `#60a5fa` | Supporting tint |
| 500 | `#3b82f6` | Secondary brand emphasis, tab underline alt |
| 600 | `#2563eb` | **Primary CTA / active indicator** |
| 700 | `#1d4ed8` | Primary hover |
| 800 | `#1e40af` | Dark brand text on light tint |
| 900 | `#1e3a8a` | Strongest brand ink |

Helpers in `inertia/utils/_theme_utils.ts`:

- `getPrimaryColor` → `500` (legacy helper; prefer `600` for CTAs in new UI)
- `getHoverColor` → `700`
- `getLightColor` → `100`
- `getBorderColor` → `200`
- `getDangerColor` → red `500`

## Theme CSS variables

Set on `:root` by `ThemeProvider` when the partner theme changes:

```
--theme-color-50
--theme-color-100
--theme-color-200
--theme-color-300
--theme-color-400
--theme-color-500
--theme-color-600
--theme-color-700
--theme-color-800
--theme-color-900
```

Example (skeleton already uses these in `inertia/css/app.css`):

```css
background-color: var(--theme-color-100, #e5e7eb);
```

In React staff UI prefer:

```tsx
const themeColors = getCurrentThemeColors()
style={{ backgroundColor: themeColors['600'] }}
```

## Neutrals (Airbnb-inspired mapping on Tailwind gray)

| Role | Hex | Tailwind / class guidance |
|---|---|---|
| Background | `#ffffff` | `bg-white` |
| Subtle surface | `#f7f7f7` / `#f9fafb` | `bg-gray-50` |
| Text (warm ink) | `#222222` | `text-gray-900` (avoid `#000`) |
| Secondary text | `#6a6a6a` | `text-gray-500` (floor for essential muted text) |
| Hairline border | `#dddddd` / `#e5e7eb` | `border-gray-200` |
| Soft border | `#ebebeb` / `#f3f4f6` | `border-gray-100` |
| Input border | `#b0b0b0` / `#d1d5db` | `border-gray-300` |
| Focus ring | near ink / theme | keep shared control focus; ink or `themeColors` ring |

## Semantic colors

| Role | Default hex | Notes |
|---|---|---|
| Destructive | `#dc2626` / red-600 | Outline by default; solid in confirms |
| Success | `#16a34a` / green-600 | Dot or text; not full coral/blue fills |
| Warning | `#d97706` / amber-600 | Same |

Brand blue is never a status color.

## Charts (suggested series order)

1. Ink / gray-900  
2. Brand `themeColors['600']` (the series that matters)  
3. Muted gray-500  
4. Success green  
5. Warning amber  

Max 3–4 series per chart.

## Type (Inter Variable)

Loaded in `inertia/css/app.css` via `@fontsource-variable/inter`.  
`tailwind.config.ts`: `fontFamily.sans: ['Inter Variable', 'sans-serif']`.

| Use | Size / weight | Tailwind guidance |
|---|---|---|
| Page title | 32px / 600 | `text-[32px] font-semibold tracking-tight` or existing `text-2xl font-semibold` |
| Section heading | 22–28px / 600 | `text-xl` / `text-2xl font-semibold` |
| Body | 16px | `text-base` |
| Dense (tables, forms) | 14px | `text-sm` |
| Caption / helper | 12px muted | `text-xs text-gray-500` |

Sentence case only. No all-caps labels.

## Spacing

Scale: 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 px (`p-1` … `p-16` as usual).

| Context | Guidance |
|---|---|
| Card padding | `p-6` |
| Between cards | `gap-6` / `space-y-6` |
| Between page sections | ~48px (`space-y-12`) |
| Page gutters | `px-4 md:px-6 lg:px-10` |

## Radius

| Token | Approx | Use |
|---|---|---|
| `rounded-lg` | 12px | Inputs, dense controls |
| `rounded-xl` | 16px | Cards, dialogs |
| `rounded-2xl` | 20px | Large cards / sheets |
| `rounded-full` | pill | Chips, search, existing themed form CTAs |

## Motion

| Token | Value |
|---|---|
| Duration | 250ms |
| Easing | `cubic-bezier(0.2, 0, 0, 1)` |
| Press | `active:scale-[0.98]` when appropriate |

Respect `prefers-reduced-motion` (skeletons already disable shimmer in `app.css`).

## Elevation

| Layer | Guidance |
|---|---|
| Static card | No shadow; hairline border only |
| Card hover | Light shadow, e.g. `0 2px 8px rgba(0,0,0,0.08)` |
| Popover / dialog | Stronger soft shadow, e.g. `0 6px 16px rgba(0,0,0,0.12)` |

## FontAwesome sizes

| Context | Classes |
|---|---|
| Dense table / tab | `h-3.5 w-3.5` |
| Default control | `h-4 w-4` |
| Empty state | `h-10 w-10` / `h-12 w-12` muted |

Archive: `faTrash` only.
