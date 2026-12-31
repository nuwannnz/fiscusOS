# fiscusOS: Design System

The design system is the `ui` package, in `packages/ui`. It holds the design tokens and wraps [React Aria Components](https://react-aria.adobe.com/), styled with Tailwind. Application code uses `ui`, never React Aria directly.

See every component and state, in both themes, with:

```bash
pnpm --filter @fiscus-os/ui gallery
```

## Principles

1. **Plain words first, accounting underneath.** Lead with "Customers owe you $10,850.00". Let people open the debits and credits in the same place.
2. **Content gets the space.** One header row, compact table rows and a menu that folds.
3. **Clear lines on tables, soft edges elsewhere.** A grid helps people read figures. Cards only need a hint of an edge.
4. **One amount leads.** Each screen has one `large` figure and one `primary` button.
5. **Say how to fix it.** Errors name the problem and the next step, and never lose work.

## Using it

An app imports the styles once, and sets up the locale and its router:

```tsx
import "@fiscus-os/ui/styles.css";
import { I18nProvider, RouterProvider } from "@fiscus-os/ui";
```

The app also needs the `@tailwindcss/vite` plugin. The theme follows the device until `data-theme="light"` or `data-theme="dark"` is set on the `html` element, which `ThemeButton` does. The app saves the choice.

- **Components take no `className`.** If a screen needs a new look, add a variant here so that every screen can use it.
- **Only our tokens exist as Tailwind classes.** `bg-surface` works and `bg-blue-500` does not. Tokens are in [`tokens.css`](../packages/ui/src/styles/tokens.css), and each colour holds its light and dark value.
- **`ui` never does arithmetic on money.** Amounts arrive formatted, and totals arrive added up. `share` in `MoneyBar` only sets the width of a bar.

## Which component

| Need | Use |
|---|---|
| Read, sort or select records | `DataTable` |
| Type in several lines, such as a journal | `EntryTable` |
| Pick from a short list | `SelectField` |
| Pick from a long list, such as accounts | `SearchSelectField` |
| Show the amount a screen is about | `Figure`, then `MoneyBar` for its parts |
| Say something needs attention | `Notice` for the screen, `StatusChip` for a record, `error` on a field |
| Say that something the person did has failed | `Notice` with `isUrgent` |
| Offer several actions behind one button | `Menu` |
| Ask before something hard to undo | `Dialog` |

## Rules

- **Colour is never the only signal.** A status always has a word.
- **Contrast is tested.** Text holds 4.5:1 and edges hold 3:1 in both themes. When you pair two colours in a new way, add the pair to the [contrast test](../packages/ui/src/test/constants/contrast-pairs.ts). A new colour must be in a pair, or listed there as decorative with a reason.
- **Everything works by keyboard.** The focus ring is 2px of the `focus` colour. In a `DataTable`, arrow keys move by row and cell, and Space selects. In an `EntryTable`, Up and Down move within a column, and Enter in the last column goes to the next line or adds one. In a `Menu`, arrow keys move, Enter selects and Escape closes.
- **Rows are 32px, and controls are 34px.** On phones, buttons and fields are 44px.
- **Mark less important columns `isWideOnly`**, so a table fits a phone. A table that is still too wide scrolls inside its card.
- **Design for 1440 by 900 first**, then check 1366 by 768 and a phone.
- **Write in sentence case and plain English**, with dates as 04 Dec 2026 and amounts as 1,150.00.

## Adding a component

Write its test first, including `findAccessibilityProblems`, then add it and each of its states to the gallery, and export it from `src/index.ts`. A test fails if an exported component is not in the gallery. `pnpm e2e` checks the gallery in a browser, in both themes and at desktop and phone sizes. If the component opens over the page, add it to [`OVERLAYS`](../apps/e2e/src/constants/gallery.ts). Words that a component supplies itself go in [`labels.ts`](../packages/ui/src/constants/labels.ts), so they can be translated.
