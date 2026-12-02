# Keys browser extension

Practise typing on any page. Select text and type it where it is: the page's
own letters are coloured as you go, a caret shows where you are, and a small
card shows your result when you finish. Nothing on the page is changed.

Start typing a page in any of three ways:

- select text, then press **Type this** above it;
- right-click a selection, then **Type this with Keys**;
- press **Alt+Shift+K** (types the selection, or the paragraph under the pointer).

While typing: <kbd>Esc</kbd> stops, <kbd>Backspace</kbd> and <kbd>Ctrl/Alt+Backspace</kbd>
work as on the site. Clicking away pauses; click the text or **Continue** to go on.
On the result card, <kbd>Enter</kbd> types the next paragraph.

## How it works

- `lib/passage.ts` reads a selection into typable text, keeping a pointer from
  every character back to the page (curly quotes, dashes and "…" become keys you
  can press; hidden text, emoji and invisible characters are skipped; long text
  is split into chunks that end at a sentence).
- `lib/session.ts` types it with the site's own engine and scoring
  (`features/practice/engine`), colours letters with the CSS Highlight API and
  keeps the caret on the page's glyphs.
- `lib/overlay.ts` draws the caret, input, notes and result card in a closed
  shadow root. Styles are constructed stylesheets, so pages with a strict
  Content-Security-Policy work and no elements are added to the page.
- Results are stored in the extension (`lib/store.ts`) for now.

The extension shares the site's code: WXT's source root is the repo root, so
`@/...` imports mean the same as in the site.

## Develop

```sh
pnpm --filter keys-extension build   # → extension/.output/chrome-mv3
pnpm --filter keys-extension dev     # opens Chrome with the extension, reloads on change
```

Load it by hand: `chrome://extensions` → Developer mode → **Load unpacked** →
`extension/.output/chrome-mv3`.

## Test

```sh
pnpm --filter keys-extension build
pnpm exec playwright test -c extension/playwright.config.ts
SHOTS=/some/folder pnpm exec playwright test -c extension/playwright.config.ts   # also saves review screenshots
```
