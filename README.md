# Guide to Humans — Interactive 3D Brain & MRI Presentation

**Live Presentation (GitHub Pages):** https://bolatmansur.github.io/PPT-for-brain-/  
**Source Repository:** https://github.com/BolatMansur/PPT-for-brain-

An open-source, interactive 3D HTML5 presentation explaining humanity, science, the human brain, emotions, senses, dopamine, history, and biological vs. silicon compute (Human Brain `20W` vs. NVIDIA GB200 NVL72 `120,000W`) — built for the KUAS *Talking to Aliens* project.

### Features
- **Interactive 3D Human Head, Openable Folded Brain & MRI Mode** powered by local Three.js (`vendor/three.module.js`, zero CDN dependencies).
- Drag **360°**, scroll to zoom, **Open/Close Brain hemispheres**, toggle **MRI Scan** mode, and toggle the translucent **Head Shell**.
- Interactive demos on slides: **System 1 vs. System 2 Bat & Ball**, **All 5+1 Senses Console** (including Smell bypassing the Thalamus & Ebbinghaus Illusion), **5-Emotion MRI Switchboard**, **7-Era Human History Timeline**, and **Brain vs. NVIDIA Power Simulator**.
- Keyboard shortcuts: `←` / `→` / `Space` navigate · `G` Slide Grid · `N` Speaker Script · `P` Laser Pointer · `F` Fullscreen.

---

## Run Locally (Zero Dependencies!)

Anyone with this link can clone and run it locally in seconds—no `npm install` required:

```bash
git clone https://github.com/BolatMansur/PPT-for-brain-.git
cd PPT-for-brain-
```

### Windows (1-Click)
Double-click **`OPEN_PRESENTATION.bat`** (requires Node.js), **OR** open `Guide_to_Humans_3D_Standalone.html` directly in any browser without any server!

### Mac / Linux / Any OS
```bash
# Option A: Python 3 (pre-installed on macOS & Linux)
python3 -m http.server 8766
# Then open http://localhost:8766/

# Option B: Node.js
node serve.js
# Then open http://localhost:8766/
```

---

## Host a Free Public Link in 30 Seconds

1. **GitHub Pages (Open Source + Permanent Link):**
   - Create a public repository on GitHub and push this folder.
   - Go to **Settings → Pages → Deploy from a branch → `main` / `/ (root)` → Save**.
   - Share your live URL (`https://<your-username>.github.io/<repo-name>/`) and repo link!
2. **Netlify Drop (Instant Drag & Drop, No Git Needed):**
   - Go to `https://app.netlify.com/drop` and drag this folder onto the page to get a shareable HTTPS link immediately.

## License
Released under the **MIT License** — free to view, share, remix, and run locally.
