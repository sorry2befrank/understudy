// Keep native playback available if scripting is disabled.
for (const film of document.querySelectorAll('.scene-film')) {
  const video = film.querySelector('video');
  const cover = film.querySelector('.film-cover');
  video.controls = false;
  cover.hidden = false;
  cover.addEventListener('click', async () => {
    cover.hidden = true;
    video.controls = true;
    video.focus({ preventScroll: true });
    try {
      await video.play();
    } catch {
      // Native controls allow a retry if autoplay policies interrupt the first tap.
    }
  }, { once: true });
}
