class ShadeRoomGallery extends HTMLElement {
  connectedCallback() {
    const video = this.querySelector('video');
    const button = this.querySelector('[data-tour-play]');
    if (!video || !button || !button.hidden) return;

    const stops = ['arrival', 'living', 'dining', 'bedroom'];
    const labels = ['Enter the living room →', 'Continue to the dining room →', 'Continue to the bedroom →', 'Back to the entrance ↺'];
    const sources = ['', video.dataset.livingSrc, video.dataset.diningSrc, video.dataset.bedroomSrc];
    if (sources.slice(1).some((source) => !source)) return;

    const stills = [...this.querySelectorAll('[data-tour-still]')];
    const panels = [...this.querySelectorAll('[data-room-copy]')];
    let current = 0;
    let target = 0;

    const showStill = (stop, blend = false) => {
      stills.forEach((still) => {
        const visible = still.dataset.tourStill === stop;
        if (visible && still.hidden) still.classList.toggle('shade-room-gallery__still--blend', blend);
        if (!visible) still.classList.remove('shade-room-gallery__still--blend');
        still.hidden = !visible;
      });
    };

    const showStop = () => {
      showStill(stops[current]);
      panels.forEach((panel) => { panel.hidden = panel.dataset.roomCopy !== stops[current]; });
      button.textContent = labels[current];
      button.disabled = false;
    };

    const finish = () => {
      if (!target) return;
      current = target;
      target = 0;
      showStop();
    };

    video.addEventListener('playing', () => showStill());
    video.addEventListener('ended', finish);
    video.addEventListener('error', finish);
    this.updateFrame = () => {
      if (!target || video.paused) return;
      if (video.duration - video.currentTime <= video.playbackRate * .26) showStill(stops[target], true);
      this.frame = window.requestAnimationFrame(this.updateFrame);
    };
    video.addEventListener('playing', () => {
      window.cancelAnimationFrame(this.frame);
      this.frame = window.requestAnimationFrame(this.updateFrame);
    });

    button.addEventListener('click', async () => {
      if (target) return;
      if (current === stops.length - 1) {
        current = 0;
        showStop();
        return;
      }

      target = current + 1;
      button.disabled = true;
      const source = new URL(sources[target], document.baseURI).href;
      if (video.src !== source) video.src = source;
      else if (video.ended) video.currentTime = 0;

      video.defaultPlaybackRate = 2.5;
      video.playbackRate = video.defaultPlaybackRate;
      try {
        await video.play();
      } catch {
        finish();
      }
    });

    showStop();
    stills.slice(1).forEach((still) => { void still.decode().catch(() => {}); });
    button.hidden = false;
  }

  disconnectedCallback() {
    window.cancelAnimationFrame(this.frame);
  }
}

customElements.define('shade-room-gallery', ShadeRoomGallery);
