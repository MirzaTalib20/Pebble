export interface FaqItem {
  question: string
  answer: string
}

export const FAQ_DATA: FaqItem[] = [
  {
    question: 'Does Pebble work completely offline?',
    answer:
      'Yes. Pebble is built local-first. Clipboard capture, SQLite history, syntax highlighting, color conversion, fuzzy search, and license key verification all run 100% offline. The only optional network request is fetching page titles and favicons for copied links.'
  },
  {
    question: 'Where is my clipboard data stored?',
    answer:
      'Everything is stored locally on your Windows PC inside your user AppData folder (a local SQLite database plus PNG files and thumbnails for copied images). Nothing is uploaded to any server, and you can clear history anytime from Settings.'
  },
  {
    question: 'Does Pebble auto-paste into other apps?',
    answer:
      'No. Pebble never simulates keystrokes or injects input into other windows. When you click an item or press Enter, it writes that item back to the Windows clipboard in its original format, shows a small "Copied" toast, and hides the panel so you can paste manually with Ctrl+V.'
  },
  {
    question: 'How much RAM and disk space does Pebble use?',
    answer:
      'Pebble is built with Rust and Tauri 2 using Windows’ native WebView2 instead of bundling Chromium. The Windows installer is ~3 MB, cold start takes ~0.5 seconds, and Pebble idles in the system tray at ~17 MB RAM (~5 MB private memory).'
  },
  {
    question: 'Which versions of Windows are supported?',
    answer:
      'Pebble supports Windows 10 and Windows 11 (64-bit). It runs quietly in the system tray with an optional "Start with Windows" setting.'
  },
  {
    question: 'How do I pause clipboard recording?',
    answer:
      'Right-click the Pebble icon in your Windows system tray and choose "Pause recording". The tray icon switches to a paused indicator, and you can resume recording from the same menu whenever you are ready.'
  },
  {
    question: 'Is there a monthly subscription?',
    answer:
      'Never. Every download starts with a full 30-day free trial of all Premium features. After that, you can keep using the Free tier forever or unlock Premium with a single one-time payment ($6.99), with no recurring fees and no account required.'
  },
  {
    question: 'How is Pebble different from Windows built-in Win+V?',
    answer:
      'Win+V gives you a flat 25-item list with no search, no syntax highlighting, no color conversion, no file-group history, and no secret filtering. Pebble automatically sorts everything into six dedicated columns (Text, Code, Links, Files, Media, Colors), adds instant fuzzy search, Alt-hover previews, link cleaning, and built-in API-key & password-manager protection.'
  }
]
