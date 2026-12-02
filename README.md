# ZIDAN HABIT TRACKER ⚡

A dark, 3D habit tracker — no frameworks, pure HTML/CSS/JS.

## Features
- Add / edit / delete habits
- Daily check-off with 3D card tilt effect
- Weekly dot streak visualization
- Monthly calendar view (tap days to toggle)
- Stats panel (streak count, total days logged)
- Neon glow UI, mobile-first
- LocalStorage persistence

## Deploy on Render (Static Site)

1. Push this folder to a GitHub repo
2. Go to [render.com](https://render.com) → New → Static Site
3. Connect your GitHub repo
4. Settings:
   - **Build Command:** *(leave empty)*
   - **Publish Directory:** `.`
5. Click **Create Static Site**
6. Your link is live ✅

## File Structure

```
zidan-habit-tracker/
├── index.html   ← markup & layout
├── style.css    ← 3D design system
├── app.js       ← all logic & state
└── README.md
```

## Local Dev

Just open `index.html` in a browser — no build step needed.
