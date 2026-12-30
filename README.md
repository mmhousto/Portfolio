# Morgan Houston's Portfolio

Live at [mmhousto.github.io/Portfolio](https://mmhousto.github.io/Portfolio/). Plain HTML, CSS and JavaScript, with the projects and "About Me" lines kept in SQL.

| Path | What it is |
| --- | --- |
| `site/` | The website: `index.html`, `style.css`, `main.js`, images and fonts |
| `db/content.sql` | Projects and "About Me" lines |
| `db/schema.sql` | The table definitions |
| `build.js` | Runs the SQL and writes the finished site to `dist/` |

## Update the site

- **Projects and About lines:** edit `db/content.sql`. Put a new project's screenshot (16:9) in `site/images/`.
- **Everything else:** edit the files in `site/`.

Push to `master`. The Publish workflow builds the site and commits it to `gh-pages`, which GitHub Pages serves. Don't edit `gh-pages` by hand, because the next publish replaces it.

## Preview it on your computer

You need Node.js 22.13 or newer. There is nothing to install.

1. Run `node build.js`
2. Open `dist/index.html`

## The arcade

`site/arcade/` is a 3D room where visitors walk up to a game and play it. The `games` table in `db/content.sql` says what is in each booth.

- A game with a `play_url` opens its browser build from mms-gaming.com in a sandboxed frame. The page's Content-Security-Policy allows frames from that site only.
- A game without one runs the demo in `site/arcade/demos/<slug>.js`. To swap in the real game later, export it from Unity for the web, host it on mms-gaming.com, and set `play_url`, `offer` and `controls`.
- Booth scenery is in `site/arcade/world.js`, in `THEMES`.
- `site/arcade/vendor/three.js` is [three.js](https://threejs.org) 0.188.0 (MIT licence), bundled with esbuild from only the classes listed in its `export`. If you use another three.js class, bundle it again.
