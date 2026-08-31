# DAMAI KANTIN — UI System

## 1. Design Language

- **Professional** — business management tool
- **Premium** — clean, refined
- **Calm** — not noisy, not overwhelming
- **Modern** — contemporary UI patterns
- **Clean** — whitespace, clear hierarchy
- **Trustworthy** — consistent, predictable
- **Operational** — focused on getting work done
- **Business-oriented** — every element serves a purpose

## 2. Color Palette

### Primary
- Indigo-600 (#4F46E5) — primary actions, links
- Indigo-700 — hover states
- Indigo-50 — light backgrounds

### Neutral
- Slate-50 (#F8FAFC) — page backgrounds
- Slate-100 (#F1F5F9) — card backgrounds
- Slate-200 (#E2E8F0) — borders
- Slate-500 (#64748B) — secondary text
- Slate-800 (#1E293B) — primary text
- Slate-900 (#0F172A) — headings

### Semantic
- Green-600 — success, income
- Red-600 — error, expense
- Amber-500 — warning
- Blue-600 — information

## 3. Typography

- **Headings**: Inter, semibold to bold
- **Body**: Inter, regular weight
- **Monospace**: JetBrains Mono (for codes, numbers)

## 4. Spacing System

Tailwind default: 4px base unit
- `p-1` = 4px
- `p-2` = 8px
- `p-3` = 12px
- `p-4` = 16px
- `p-6` = 24px
- `p-8` = 32px

## 5. Components (shadcn/ui)

### Buttons
- Primary (indigo)
- Secondary (outline)
- Destructive (red)
- Ghost
- Loading state with spinner

### Forms
- Input, Select, Textarea
- Label + helper text
- Error state with message
- Required indicator

### Cards
- Subtle border, white background
- Consistent padding (p-6)
- Shadow: minimal

### Tables
- Alternating row colors (subtle)
- Sticky header
- Sortable columns
- Pagination controls
- Empty state messaging

### Modals / Dialogs
- Confirmation for destructive actions
- Clear title and description
- Cancel + Action buttons

### Badges
- Status indicators
- Color-coded by state
- Subtle, not overwhelming

### Alerts
- Success, Warning, Error, Info
- Clear messaging
- Dismissible where appropriate

## 6. Layout System

### Sidebar
- Fixed left, 256px width
- Collapsible on smaller screens
- DAMAI KANTIN branding at top
- Navigation with sections
- User info + logout at bottom

### Main Content
- Full width minus sidebar
- Max-width container for readability
- Consistent page padding (p-6)
- Breadcrumb navigation

### Dashboard Grid
- 4-column grid for KPI cards (responsive: 2 → 1)
- Full-width sections below KPIs
- Charts and tables in card containers

## 7. Responsive Breakpoints

- Mobile: < 640px (single column)
- Tablet: 640px - 1024px (2 columns)
- Desktop: > 1024px (full layout, sidebar visible)
- Large: > 1280px (comfortable spacing)

## 8. Empty States

Every page with data must have:
- Icon or illustration
- Descriptive message: "Belum ada pemasukan"
- Action prompt when applicable: "Klik tombol tambah untuk menambah data"

## 9. Loading States

- Skeleton loaders for page content
- Spinner for button actions
- Disabled state during mutations
- Progressive loading where applicable

## 10. Currency & Date Formatting

- Currency: IDR format — Rp 1.500.000
- Date: DD MMM YYYY (e.g., 31 Agu 2026)
- Time: HH:MM WIB
- Language: Indonesian primary
