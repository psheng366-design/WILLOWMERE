class ShadeRoomGallery extends HTMLElement {
  connectedCallback() {
    const controls = this.querySelector('.shade-room-gallery__controls');
    if (!controls.hidden) return;

    const buttons = [...controls.querySelectorAll('[data-room]')];
    const photos = [...this.querySelectorAll('[data-room-photo]')];
    const panels = [...this.querySelectorAll('[data-room-copy]')];
    controls.addEventListener('click', (event) => {
      const selected = event.target.closest('[data-room]');
      if (!selected || selected.getAttribute('aria-pressed') === 'true') return;

      buttons.forEach((button) => button.setAttribute('aria-pressed', String(button === selected)));
      photos.forEach((photo) => { photo.hidden = photo.dataset.roomPhoto !== selected.dataset.room; });
      panels.forEach((panel) => { panel.hidden = panel.dataset.roomCopy !== selected.dataset.room; });
    });
    controls.hidden = false;
  }
}

customElements.define('shade-room-gallery', ShadeRoomGallery);
