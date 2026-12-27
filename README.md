# Aravinthsamy — Fullstack Developer Portfolio (HTML/CSS/JS)

Pure static version of the portfolio. No frameworks, no build step.

## Run
Serve the portfolio locally (required for its ES modules):
```bash
npx serve .
# or
python3 -m http.server 8000
```
Then open the local URL shown by the server.

## Files
- `index.html` — markup
- `styles.css` — design tokens, dark/light theme, responsive layout
- `script.js` — theme toggle, smooth scroll, typewriter, animated skill rings, scroll reveal, project cards, contact form
- `particle-portrait.js` and `aravinth-particle-portrait/` — particle portrait animation in the hero
- `assets/` — profile + project images

## Features
- Dark/light theme with localStorage persistence
- Sticky glass navbar with animated underline + active section highlight
- Responsive title-card intro fades away while the portfolio and hero particle portrait start together
- Animated circular skill bars (fill on scroll)
- Project cards with hover scale, shadow, and reveal buttons
- Smooth scroll + fade/slide reveal animations
- Fully responsive
