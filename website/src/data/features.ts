export type FeatureMockupId =
  | 'code'
  | 'colors-files'
  | 'search-pins'
  | 'link-cleaning'
  | 'alt-preview'
  | 'keyboard'

export interface FeatureItem {
  id: FeatureMockupId
  badge: string
  title: string
  description: string
  bullets: string[]
}

export const FEATURES_DATA: FeatureItem[] = [
  {
    id: 'code',
    badge: 'Code Detection',
    title: '50+ languages detected, highlighted in 30+ themes.',
    description:
      'Copy a TypeScript hook, SQL query, or shell one-liner and Pebble automatically identifies the language, applies crisp syntax highlighting, and tags it with a language badge.',
    bullets: [
      'Automatic language detection for 50+ languages',
      '30+ offline themes including GitHub Dark, Nord, Tokyo Night, and Monokai',
      'Keeps indentation intact when copied back'
    ]
  },
  {
    id: 'colors-files',
    badge: 'Colors & Files',
    title: 'Live color swatches and whole file batches, sorted for you.',
    description:
      'Copy a HEX, RGB, HSL, or OKLCH token and Pebble renders a live swatch ready to convert on the spot. Copy a single file, ten assets, or an entire folder in File Explorer and Pebble groups them into one clean item with native icons.',
    bullets: [
      'Detects 20+ color formats (HEX, RGB, HSL, OKLCH, Lab, CMYK, Display P3) with one-click conversion',
      'Preserves multi-file and folder selections natively on Windows as one clipboard drop',
      'Shows live swatches, file counts, sizes, and real File Explorer icons at a glance'
    ]
  },
  {
    id: 'search-pins',
    badge: 'Fuzzy Search & Pins',
    title: 'Find anything in two keystrokes. Pin what matters.',
    description:
      'Start typing the moment the panel opens. Fuzzy search matches across text, code, filenames, URLs, and source apps. Pin your go-to snippets so they stay at the top forever.',
    bullets: [
      'Instant typo-tolerant fuzzy search across all six columns',
      'Pinned items stay anchored at the top and are never auto-pruned',
      'Switch between compact List view and visual Grid view'
    ]
  },
  {
    id: 'link-cleaning',
    badge: 'Link Cleaning',
    title: 'Strip ugly tracking parameters automatically.',
    description:
      'Copied a link bloated with utm_source, fbclid, gclid, or igshid? Pebble trims tracking noise before saving and fetches the page title and favicon so you recognize every link.',
    bullets: [
      'Removes utm_*, fbclid, gclid, mc_eid, igshid, and 30+ trackers',
      'Toggleable anytime in Settings',
      'Page title & favicon previews are the only optional network requests'
    ]
  },
  {
    id: 'alt-preview',
    badge: 'Alt-Hover Preview',
    title: 'Hold Alt to inspect the full item without leaving the list.',
    description:
      'Need to check a 60-line snippet, read a full paragraph, or inspect a high-res screenshot before copying? Hold Alt while hovering over any card to pop open a full preview.',
    bullets: [
      'Full text, syntax-highlighted code, full-resolution images, and color tables',
      'Zero clicks required. Release Alt to dismiss instantly',
      'Keeps your main history list compact and fast'
    ]
  },
  {
    id: 'keyboard',
    badge: 'Keyboard First',
    title: 'Designed for hands that never leave the home row.',
    description:
      'Summon Pebble near your cursor, filter by typing, jump between columns with Ctrl+1 to Ctrl+6, and hit Enter to copy back. No auto-paste surprises, so you stay in control with Ctrl+V.',
    bullets: [
      'Configurable global hotkey (default Ctrl+Shift+V)',
      'Instant column switching with Ctrl+1 through Ctrl+6',
      'Copy-back only. Never injects fake keystrokes into other apps'
    ]
  }
]
