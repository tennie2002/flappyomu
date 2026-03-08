# 🐦 Flappy Idol Fanclub

A browser-based Flappy Bird game for idol fanclubs — pick your idol character,
fly through pipes, and compete on the global leaderboard!

---

## 📁 Project Structure

```
flappy-idol-fanclub/
├── index.html            ← Main entry point (hero + character selection)
├── game.html             ← Game canvas page
├── leaderboard.html      ← Global & daily leaderboard
├── style.css             ← All styles (one file)
├── firebase.js           ← Firebase init, auth, Firestore helpers
├── ui.js                 ← Index page logic + IDOL character data
├── game.js               ← Game engine (Canvas, physics, rendering)
├── leaderboard.js        ← Leaderboard page logic
├── share.js              ← Score sharing system
├── firestore.rules       ← Firestore security rules (deploy to Firebase)
├── generate_placeholders.py  ← Helper to create test placeholder images
└── assets/
    ├── idol1.png         ← Add your 6 idol images here
    ├── idol2.png
    ├── idol3.png
    ├── idol4.png
    ├── idol5.png
    └── idol6.png
```

---

## 🚀 Setup & Deployment

### Step 1 — Add your idol images

Place your 6 idol face images in the `/assets/` folder:
```
assets/idol1.png
assets/idol2.png
assets/idol3.png
assets/idol4.png
assets/idol5.png
assets/idol6.png
```

Any PNG/JPG square image works well. Recommended size: 200×200px minimum.
Circular cropping is applied automatically in the game.

For testing without real images, run:
```bash
pip install Pillow
python3 generate_placeholders.py
```

---

### Step 2 — Update idol names (optional)

Open `ui.js` and edit the `IDOLS` array at the top:

```js
export const IDOLS = [
  { id: "idol1", name: "Your Idol Name", image: "assets/idol1.png", emoji: "⭐" },
  // ... etc
];
```

---

### Step 3 — Create a Firebase project

1. Go to https://console.firebase.google.com
2. Click **Add project** → name it (e.g., `flappy-idol-fanclub`)
3. Disable Google Analytics if you prefer (optional)
4. Click **Create project**

---

### Step 4 — Enable Firestore Database

1. In your Firebase project, go to **Build → Firestore Database**
2. Click **Create database**
3. Choose **Start in production mode** (rules are provided)
4. Select your preferred region → **Enable**

---

### Step 5 — Enable Anonymous Authentication

1. Go to **Build → Authentication**
2. Click **Get started**
3. Under **Sign-in method**, find **Anonymous**
4. Toggle it **ON** → Save

---

### Step 6 — Get your Firebase config

1. Go to **Project Settings** (gear icon) → **Your apps**
2. Click **Add app** → choose **Web** (`</>`)
3. Register the app (no Firebase Hosting needed)
4. Copy the config object — it looks like:

```js
const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123"
};
```

5. Open `firebase.js` and paste your values into the `FIREBASE_CONFIG` object at the top.

---

### Step 7 — Deploy Firestore security rules

**Option A — Firebase CLI:**
```bash
npm install -g firebase-tools
firebase login
firebase init firestore   # select your project
# Copy firestore.rules content into the generated rules file
firebase deploy --only firestore:rules
```

**Option B — Firebase Console:**
1. Go to Firestore → **Rules** tab
2. Paste the contents of `firestore.rules`
3. Click **Publish**

---

### Step 8 — Deploy to GitHub Pages

1. Create a new GitHub repository
2. Push all files to the `main` branch
3. Go to **Settings → Pages**
4. Set Source to **Deploy from a branch** → `main` → `/ (root)`
5. Save — your site will be live at:
   `https://YOUR_USERNAME.github.io/YOUR_REPO_NAME/`

**OR — Deploy to Cloudflare Pages (faster, free):**
1. Go to https://pages.cloudflare.com
2. **Create a project** → Connect to Git → select your repo
3. No build command needed (static site)
4. Click **Save and Deploy**

---

## 🎮 How to Play

- **Space / Click / Tap** — make your idol fly
- Dodge the green pipes
- Each pipe you pass = +1 point
- Your personal best and global rank are saved automatically

---

## 📋 Leaderboard Notes

- **All Time** tab: shows each player's best score ever
- **Today** tab: shows the best score submitted today (resets at midnight)
- Top 3 players get a special podium display 🥇🥈🥉
- Your rank is highlighted in the list

---

## 🛡️ Anti-Cheat

- Scores above 999 are automatically rejected
- Score can only increase by 1 per pipe passage
- Rate limiting prevents score spam (4 second cooldown)
- Firestore rules enforce server-side validation
- Anonymous auth means no fake accounts benefit you

---

## 🎨 Customization Tips

| What to change | Where |
|---|---|
| Idol names | `ui.js` → `IDOLS` array |
| Idol images | `/assets/` folder |
| Game speed | `game.js` → `PIPE_SPEED_INIT` / `PIPE_SPEED_MAX` |
| Gap between pipes | `game.js` → `PIPE_GAP` |
| Jump strength | `game.js` → `JUMP_FORCE` |
| Colors / theme | `style.css` → `:root` variables |
| Firebase project | `firebase.js` → `FIREBASE_CONFIG` |

---

## ❓ Troubleshooting

**Game doesn't start / blank page:**
- Open browser DevTools (F12) → Console
- Check for Firebase config errors
- Make sure Firebase Anonymous Auth is enabled

**Scores not saving:**
- Check Firestore rules are deployed correctly
- Check browser console for permission errors

**Images not showing:**
- Verify files are in `/assets/` with exact filenames `idol1.png` through `idol6.png`
- Check image file permissions
- Try the placeholder generator

---

## 📜 License

Built for fanclub use. Customize freely for your community!
