// All six projects and direct film links work without scripting.
const filters = document.querySelector('.filters');
const controls = [...filters.querySelectorAll('[data-filter]')];
const projects = [...document.querySelectorAll('[data-category]')];
const statusText = document.querySelector('#filter-result');

function selectCategory(name) {
  for (const button of controls) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === name));
  }
  let count = 0;
  for (const project of projects) {
    project.hidden = name !== 'all' && !project.dataset.category.split(' ').includes(name);
    if (!project.hidden) count++;
  }
  document.querySelector('.projects').classList.toggle('single', count === 1);
  statusText.textContent = count + (count === 1 ? ' project shown' : ' projects shown');
}

for (const button of controls) {
  button.addEventListener('click', () => selectCategory(button.dataset.filter));
}
filters.hidden = false;

// A bookmarked project can be hidden by an active category filter.
function revealTarget() {
  const target = document.getElementById(location.hash.slice(1));
  if (!target?.matches('[data-category]')) return;
  if (target.hidden) selectCategory('all');
  target.scrollIntoView();
}
window.addEventListener('hashchange', revealTarget);
revealTarget();

const dialog = document.querySelector('#film');
const video = dialog.querySelector('video');
if (typeof dialog.showModal === 'function') {
  for (const link of document.querySelectorAll('[data-watch]')) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      dialog.showModal();
      // Leave the native controls available if the device blocks playback.
      video.play().catch(() => {});
    });
  }
  dialog.addEventListener('close', () => video.pause());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
}
