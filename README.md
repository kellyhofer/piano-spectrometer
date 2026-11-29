# Piano Spectrometer

Live spectrum analyzer, waterfall and singing tools with the 88-key piano scale on the frequency axis.

- **Phone / browser:** open the GitHub Pages site, tap ▶ Start, allow the microphone, then use Chrome's menu ▸ *Add to Home screen* (or *Install app*) to run it full-screen and offline.
- **Windows app:** `desktop/` holds the Electron wrapper (`main.js`, `preload.js`); package it together with `index.html` from the repository root.

Setups are saved as plain JSON (`piano-spectrometer-setup`, formatVersion 1); unknown keys are kept and missing ones fall back to defaults, so files move freely between versions and devices.
