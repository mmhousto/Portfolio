'use strict';

// Builds the static site: runs the SQL files in an in-memory database, then
// writes site/ plus the project cards to dist/. Run with: node build.js

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const from = (...parts) => path.join(__dirname, ...parts);

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (text) => text.replace(/[&<>"']/g, (char) => ESCAPES[char]);

function loadContent() {
  const db = new DatabaseSync(':memory:');
  db.exec(fs.readFileSync(from('db/schema.sql'), 'utf8'));
  db.exec(fs.readFileSync(from('db/content.sql'), 'utf8'));
  const projects = db.prepare('SELECT * FROM projects ORDER BY sort_order').all();
  const lines = db.prepare('SELECT body FROM about_lines ORDER BY sort_order').all().map((row) => row.body);
  const games = db.prepare(`
    SELECT title, description, image, slug, booth, play_url AS playUrl, offer, controls,
           store_label AS storeLabel, store_url AS storeUrl, url AS pageUrl
    FROM games JOIN projects ON title = project_title ORDER BY booth`).all();
  db.close();
  return { projects, lines, games };
}

function renderLink(url, label, title, className, icon = '') {
  if (!url) return '';
  return `
            <a class="${className}" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" aria-label="${label}: ${escapeHtml(title)}">${icon}${label}</a>`;
}

function renderProject({ title, description, built_with: builtWith, image, url, repo_url: repoUrl }) {
  if (!fs.existsSync(from('site/images', image))) throw new Error(`${title}: site/images/${image} does not exist`);
  const githubIcon = '<svg aria-hidden="true"><use href="#icon-github"></use></svg>';
  const links = renderLink(url, 'Visit', title, 'button') + renderLink(repoUrl, 'Code', title, 'button button-outline', githubIcon);
  return `        <article class="project">
          <img class="project-image" src="images/${escapeHtml(image)}" alt="" width="960" height="540" loading="lazy">
          <div class="project-body">
            <h3 class="project-title">${escapeHtml(title)}</h3>
            <p class="project-description">${escapeHtml(description)}</p>${builtWith ? `
            <p class="project-tech">Created with ${escapeHtml(builtWith)}</p>` : ''}${links ? `
            <p class="project-links">${links}
            </p>` : ''}
          </div>
        </article>`;
}

function fill(html, marker, content) {
  const pattern = new RegExp(`<!-- ${marker}\\b.*?-->`);
  if (!pattern.test(html)) throw new Error(`The page has no ${marker} marker`);
  return html.replace(pattern, () => content);
}

const { projects, lines, games } = loadContent();
if (!projects.length || !lines.length) throw new Error('db/content.sql needs at least one project and one About line');

let html = fs.readFileSync(from('site/index.html'), 'utf8');
html = fill(html, 'PROJECTS', projects.map(renderProject).join('\n'));
html = fill(html, 'ABOUT_LINES', lines.map((line) => `        <p>${escapeHtml(line)}</p>`).join('\n'));
html = fill(html, 'FIRST_LINE', escapeHtml(lines[0]));

fs.rmSync(from('dist'), { recursive: true, force: true });
fs.cpSync(from('site'), from('dist'), { recursive: true });
fs.writeFileSync(from('dist/index.html'), html);

// The arcade reads its games from a JSON block; escaping "<" keeps text from closing it early.
const arcade = fs.readFileSync(from('site/arcade/index.html'), 'utf8');
fs.writeFileSync(from('dist/arcade/index.html'), fill(arcade, 'GAMES', JSON.stringify(games).replace(/</g, '\\u003c')));
fs.writeFileSync(from('dist/.nojekyll'), ''); // tells GitHub Pages to serve the files as they are
console.log(`Built dist/ with ${projects.length} projects, ${games.length} arcade games and ${lines.length} About lines`);
