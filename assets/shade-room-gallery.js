class ShadeRoomGallery extends HTMLElement {
  connectedCallback() {
    const video = this.querySelector('video');
    const play = this.querySelector('[data-tour-play]');
    const controls = this.querySelector('.shade-room-gallery__controls');
    if (!video || !play || !controls || !controls.hidden) return;

    const chapters = [...controls.querySelectorAll('[data-time]')];
    const panels = [...this.querySelectorAll('[data-room-copy]')];
    const stills = [...this.querySelectorAll('[data-tour-still]')];
    let active;
    let requestedChapter;

    const showChapter = (chapter) => {
      if (!chapter || chapter === active) return;
      active = chapter;
      chapters.forEach((button) => button.setAttribute('aria-pressed', String(button === chapter)));
      panels.forEach((panel) => { panel.hidden = panel.dataset.roomCopy !== chapter.dataset.room; });
    };

    const showStill = (chapter) => {
      stills.forEach((still) => { still.hidden = still.dataset.tourStill !== chapter?.dataset.room; });
    };

    const nearestChapter = () => chapters.reduce((nearest, chapter) =>
      Math.abs(Number(chapter.dataset.time) - video.currentTime) <
      Math.abs(Number(nearest.dataset.time) - video.currentTime) ? chapter : nearest
    , chapters[0]);

    const seek = (chapter) => {
      requestedChapter = chapter;
      video.pause();
      showChapter(chapter);
      showStill(chapter);
      if (video.readyState >= 1) {
        video.currentTime = Math.min(Number(chapter.dataset.time), video.duration);
      }
    };

    controls.addEventListener('click', (event) => {
      const chapter = event.target.closest('[data-time]');
      if (chapter) seek(chapter);
    });
    video.addEventListener('loadedmetadata', () => {
      if (requestedChapter) seek(requestedChapter);
    });
    video.addEventListener('timeupdate', () => {
      if (requestedChapter) return;
      const chapter = chapters.findLast((button) => Number(button.dataset.time) <= video.currentTime);
      showChapter(chapter);
    });
    const updatePlay = () => {
      play.textContent = video.ended ? 'Replay the tour' : video.paused ? 'Play the tour' : 'Pause';
    };
    video.addEventListener('playing', () => showStill());
    video.addEventListener('pause', () => {
      const chapter = requestedChapter ?? nearestChapter();
      showChapter(chapter);
      showStill(chapter);
      updatePlay();
    });
    video.addEventListener('ended', () => {
      const chapter = chapters.at(-1);
      showChapter(chapter);
      showStill(chapter);
      updatePlay();
    });
    video.addEventListener('play', updatePlay);
    play.addEventListener('click', async () => {
      if (!video.paused) {
        video.pause();
        return;
      }
      requestedChapter = undefined;
      if (video.ended || video.currentTime >= video.duration - .65) video.currentTime = 0;
      try {
        await video.play();
      } catch {
        showStill();
        video.controls = true;
      }
    });
    video.addEventListener('error', () => {
      video.controls = true;
      play.hidden = true;
      controls.hidden = true;
    }, { capture: true });
    showChapter(chapters[0]);
    showStill(chapters[0]);
    video.playbackRate = 1.5;
    stills.slice(1).forEach((still) => { void still.decode().catch(() => {}); });
    video.controls = false;
    controls.hidden = false;
    play.hidden = false;
  }
}

customElements.define('shade-room-gallery', ShadeRoomGallery);
