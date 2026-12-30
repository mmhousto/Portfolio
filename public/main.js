'use strict';

const byId = (id) => document.getElementById(id);

function startGreetings() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const greetings = ['Hello,', 'Hola,', 'Bonjour,', 'Konnichiwa,', 'Guten Tag,', 'Nǐn hǎo,', 'Namaste,', 'Shalom,', 'God dag,'];
  const element = byId('greeting');
  let index = 0;

  setInterval(() => {
    element.classList.add('is-changing');
    setTimeout(() => {
      index = (index + 1) % greetings.length;
      element.textContent = greetings[index];
      element.classList.remove('is-changing');
    }, 300);
  }, 2200);
}

// Only allow web links, so a bad database row can't inject a javascript: URL.
function setLink(link, url) {
  if (url && /^https?:\/\//i.test(url)) link.href = url;
  else link.hidden = true;
}

function renderProject(project) {
  const card = byId('project-template').content.cloneNode(true);
  const find = (name) => card.querySelector(`.project-${name}`);

  // Images are plain file names inside /images.
  find('image').src = `/images/${encodeURIComponent(project.image)}`;
  find('image').alt = `Screenshot of ${project.title}`;
  find('title').textContent = project.title;
  find('description').textContent = project.description;
  find('tech').textContent = `Created with ${project.builtWith}`;
  setLink(find('visit'), project.url);
  setLink(find('repo'), project.repoUrl);
  find('visit').setAttribute('aria-label', `Visit ${project.title}`);
  find('repo').setAttribute('aria-label', `Code for ${project.title}`);
  return card;
}

function startBubble(lines) {
  if (lines.length < 2) {
    byId('click-me').hidden = true;
    return;
  }
  let index = 0;
  byId('bubble-text').textContent = lines[0];
  byId('bubble').addEventListener('click', () => {
    index = (index + 1) % lines.length;
    byId('bubble-text').textContent = lines[index];
  });
}

async function loadPortfolio() {
  const status = byId('projects-status');
  try {
    const response = await fetch('/api/portfolio');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const { projects, aboutLines } = await response.json();
    byId('project-list').replaceChildren(...projects.map(renderProject));
    status.hidden = true;
    startBubble(aboutLines);
  } catch (error) {
    console.error('Could not load portfolio data:', error);
    const link = document.createElement('a');
    link.href = 'https://github.com/mmhousto';
    link.textContent = 'my GitHub';
    status.replaceChildren('Projects could not be loaded right now. You can see them on ', link, '.');
    startBubble([]);
  }
}

startGreetings();
loadPortfolio();
