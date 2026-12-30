# Morgan Houston's Portfolio

The site at [morganhouston.com](https://morganhouston.com). Plain HTML, CSS and JavaScript, with projects and "About Me" lines stored in MySQL.

| Path | What it is |
| --- | --- |
| `public/` | The website: `index.html`, `style.css`, `main.js`, images and fonts |
| `db/schema.sql` | The database tables |
| `db/seed.sql` | The starting content |
| `db/index.js` | Connects to MySQL and creates the tables on first run |
| `app.js`, `server.js` | A small Express server: serves `public/` and `/api/portfolio` |

## Change the content

Edit the `projects` and `about_lines` tables in phpMyAdmin (hPanel → Databases). Changes show up within a couple of minutes. To add a project, put its screenshot in `public/images/` and add a row with that file name in `image`.

`db/seed.sql` only runs when the `projects` table is empty, so editing it does not change a site that is already running.

Other text, such as the introduction and contact details, is in `public/index.html`.

## Run it locally

You need Node.js 20 or newer and a MySQL or MariaDB database.

1. `npm install`
2. Copy `.env.example` to `.env` and fill in the database details.
3. `npm run dev`, then open http://localhost:3000

`npm test` runs the tests. The database test is skipped unless the `DB_*` variables are set.

## Hosting

The site runs as a Node.js app on Hostinger. The database settings (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`) are environment variables there. Never put them in this repository.
