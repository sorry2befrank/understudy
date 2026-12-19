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
    if (!project.hidden && project.matches('article')) count++;
  }
  document.querySelector('.projects').classList.toggle('single', count === 1);
  statusText.textContent = count + (count === 1 ? ' project shown' : ' projects shown');
}

for (const button of controls) {
  button.addEventListener('click', () => selectCategory(button.dataset.filter));
}
filters.hidden = false;

// Keep old gallery and catalog bookmarks usable even when a panel starts closed.
function revealTarget() {
  const target = document.getElementById(location.hash.slice(1));
  if (!target) return;
  if (target.closest('[data-category][hidden]')) selectCategory('all');
  const panel = target.closest('details');
  if (panel) panel.open = true;
  if (panel || target.matches('[data-category]')) target.scrollIntoView();
}
window.addEventListener('hashchange', revealTarget);
document.querySelector('a[href="#screens"]').addEventListener('click', () => {
  document.getElementById('screens').open = true;
});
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
