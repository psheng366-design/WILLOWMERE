class ShadeRoomGallery extends HTMLElement {
  connectedCallback() {
    const video = this.querySelector('video');
    const play = this.querySelector('[data-tour-play]');
    const controls = this.querySelector('.shade-room-gallery__controls');
    if (!video || !play || !controls || !controls.hidden) return;

    const chapters = [...controls.querySelectorAll('[data-time]')];
    const panels = [...this.querySelectorAll('[data-room-copy]')];
    const stills = [...this.querySelectorAll('[data-tour-still]')];
    const first = chapters[0];
    const last = chapters.at(-1);
    const chapterTime = (chapter) => Number(chapter.dataset.time);
    let active;
    let requestedChapter;
    let passedTime = 0;
    let holdTimer;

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
      Math.abs(chapterTime(chapter) - video.currentTime) <
      Math.abs(chapterTime(nearest) - video.currentTime) ? chapter : nearest
    , first);

    const clearHold = () => {
      window.clearTimeout(holdTimer);
      holdTimer = undefined;
    };

    const updatePlay = () => {
      if (holdTimer !== undefined) {
        play.textContent = 'Continue now';
      } else if (video.ended || requestedChapter === last) {
        play.textContent = 'Replay the tour';
      } else {
        play.textContent = video.paused ? 'Play the tour' : 'Pause';
      }
    };

    const start = async () => {
      clearHold();
      if (video.ended || requestedChapter === last) video.currentTime = 0;
      requestedChapter = undefined;
      passedTime = video.currentTime;
      video.playbackRate = video.defaultPlaybackRate;
      try {
        await video.play();
      } catch {
        showStill();
        video.controls = true;
        updatePlay();
      }
    };

    const seek = (chapter) => {
      clearHold();
      requestedChapter = chapter;
      video.pause();
      showChapter(chapter);
      showStill(chapter);
      if (video.readyState >= 1) {
        video.currentTime = Math.min(chapterTime(chapter), video.duration);
      }
      updatePlay();
    };

    controls.addEventListener('click', (event) => {
      const chapter = event.target.closest('[data-time]');
      if (chapter) seek(chapter);
    });
    video.addEventListener('loadedmetadata', () => {
      if (requestedChapter) seek(requestedChapter);
    });
    video.addEventListener('timeupdate', () => {
      if (video.paused || requestedChapter || holdTimer !== undefined) return;
      const chapter = chapters.find((button) =>
        chapterTime(button) > passedTime && chapterTime(button) <= video.currentTime
      );
      if (!chapter) return;

      seek(chapter);
      if (chapter !== last) {
        holdTimer = window.setTimeout(start, 2500);
        updatePlay();
      }
    });
    video.addEventListener('playing', () => showStill());
    video.addEventListener('pause', () => {
      const chapter = requestedChapter ?? nearestChapter();
      showChapter(chapter);
      showStill(chapter);
      updatePlay();
    });
    video.addEventListener('ended', () => {
      clearHold();
      showChapter(last);
      showStill(last);
      updatePlay();
    });
    video.addEventListener('play', updatePlay);
    play.addEventListener('click', () => {
      if (video.paused) {
        void start();
      } else {
        video.pause();
      }
    });
    video.addEventListener('error', () => {
      clearHold();
      video.controls = true;
      play.hidden = true;
      controls.hidden = true;
    }, { capture: true });
    this.clearHold = clearHold;
    showChapter(first);
    showStill(first);
    video.defaultPlaybackRate = 2.5;
    video.playbackRate = video.defaultPlaybackRate;
    stills.slice(1).forEach((still) => { void still.decode().catch(() => {}); });
    video.controls = false;
    controls.hidden = false;
    play.hidden = false;
  }

  disconnectedCallback() {
    this.clearHold?.();
  }
}

customElements.define('shade-room-gallery', ShadeRoomGallery);
