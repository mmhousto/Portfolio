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

function startBubble() {
  const lines = [...byId('about-lines').content.children].map((line) => line.textContent);
  let index = 0;
  byId('bubble').addEventListener('click', () => {
    index = (index + 1) % lines.length;
    byId('bubble-text').textContent = lines[index];
  });
}

startGreetings();
startBubble();
