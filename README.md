# Review Reply AI

A colorful AI-powered 3-stage customer review response pipeline built with React + Vite, powered by **OpenRouter** (`openrouter/free`).

---

## 🚀 Deploy on Vercel (Recommended)

### Option A — Vercel CLI (fastest)

```bash
# 1. Install Vercel CLI globally
npm install -g vercel

# 2. Go into the project folder
cd review-reply-app

# 3. Install dependencies
npm install

# 4. Deploy!
vercel

# Follow the prompts:
#   Set up and deploy? → Y
#   Which scope? → your account
#   Link to existing project? → N
#   Project name? → review-reply-app (or any name)
#   In which directory is your code? → ./
#   Want to override settings? → N
```

Your app will be live at `https://review-reply-app-xxxx.vercel.app` in ~30 seconds.

To redeploy after changes:
```bash
vercel --prod
```

---

### Option B — GitHub + Vercel Dashboard (no CLI)

1. **Push to GitHub**
   ```bash
   cd review-reply-app
   git init
   git add .
   git commit -m "Initial commit"
   # Create a new repo on github.com, then:
   git remote add origin https://github.com/YOUR_USERNAME/review-reply-app.git
   git push -u origin main
   ```

2. **Import on Vercel**
   - Go to [vercel.com/new](https://vercel.com/new)
   - Click **"Import Git Repository"**
   - Select your `review-reply-app` repo
   - Vercel auto-detects Vite — leave all settings as default
   - Click **"Deploy"**

3. Every `git push` to `main` will auto-redeploy.

---

## 🛠 Local Development

```bash
npm install
npm run dev
# Open http://localhost:5173
```

## 📁 Folder Structure

```
review-reply-app/
├── vercel.json                ← Vercel deploy config (SPA routing)
├── vite.config.js
├── index.html
├── package.json
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── index.css
    └── components/
        ├── ReviewWorkflow.jsx  ← API logic + UI
        └── ReviewWorkflow.css  ← Colorful AI theme
```

## ⚙️ Tech Stack

- **Frontend**: React 18 + Vite
- **AI**: OpenRouter Free Models Router (`openrouter/free`)
- **Styling**: Custom CSS with neon dark theme
- **Deploy**: Vercel
