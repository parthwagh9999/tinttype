# TintType — Pixel Color Picker, Font Detective & Contrast Studio

> Sample any pixel color, inspect live fonts & spacing on hover, extract page palettes, and check WCAG contrast in one click.

**Manifest V3 (`v1.0.0`)** · Local-First · Zero Login · Zero Tracking

![TintType Preview](docs/preview.png)

## What It Can Do (Screenshots)

| 1. Color Swatches & Eyedropper | 2. HSL / RGB / HEX Converter |
| :---: | :---: |
| ![1. Color Swatches & Eyedropper](docs/01-overview.png)<br>_Extracts dominant webpage colors with 9-step shade ramps._ | ![2. HSL / RGB / HEX Converter](docs/02-action.png)<br>_Switch color tokens cleanly between HEX, RGB, and HSL._ |

| 3. Live WCAG Contrast Checker | 4. Font & Token Inspector |
| :---: | :---: |
| ![3. Live WCAG Contrast Checker](docs/03-controls.png)<br>_Verifies AA / AAA text contrast ratios dynamically._ | ![4. Font & Token Inspector](docs/04-result.png)<br>_Inspect page typography specs and export token values._ |

## Overview
Pixel EyeDropper, hover font inspector, page palette extractor, and WCAG contrast checker. Built using `Toolbar Action Popup` with `chrome.storage.local` persistence and zero external dependencies.

## Features
- Native pixel-accurate EyeDropper API saving immediately to Recent Swatches with persisted HEX/RGB/HSL format copy
- Live Hover Font Detective with element outline box, click-to-lock inspection, and 1-click Font CSS snippet copy
- Automatic page color palette extractor (DOM, borders, SVGs, CSS variables) + Rescan + 9-step shade ramp
- Built-in WCAG AA/AAA contrast ratio calculator with editable HEX inputs, FG/BG swap, live preview, and Reset
- Local swatch history with Clear Recent Swatches and zero login

## Reset & Data Controls
Dedicated recovery and reset actions are built into the UI so you can clear state cleanly at any point:

- `Clear`
- `Reset`

## Permissions & Privacy
**Permissions declared in `manifest.json`:** `activeTab, scripting, storage, clipboardWrite`

- **`activeTab`**: Grants temporary access to the currently active tab solely upon explicit toolbar or shortcut invocation.
- **`scripting`**: Injects local styles or reader/helper scripts into pages when requested.
- **`storage`**: Persists user preferences, rules, and local data inside `chrome.storage` without external servers.
- **`clipboardWrite`**: Copies formatted text, citations, markdown, or images cleanly to the system clipboard.

All data stays inside your browser profile. See [PRIVACY.md](PRIVACY.md).

## Install Locally (Developer Mode)
1. Clone or download this repository:
   ```bash
   git clone https://github.com/parthwagh9999/tinttype.git
   ```
2. Open Chrome and go to `chrome://extensions`.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the cloned `tinttype` folder.

## Project Structure
```text
tinttype/
.gitignore
LICENSE.md
PRIVACY.md
README.md
manifest.json
docs/
  preview.png
  01-overview.png
  02-action.png
  03-controls.png
  04-result.png
icons/
  icon128.png
  icon16.png
  icon48.png
popup/
  popup.css
  popup.html
  popup.js
```

## License
Source-Available for **Personal, Non-Commercial Use Only**. See [LICENSE.md](LICENSE.md).
