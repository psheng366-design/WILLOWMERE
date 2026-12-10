class ShadeProductShelf extends HTMLElement {
  connectedCallback() {
    if (this.hasAttribute('data-ready')) return;

    const items = [...this.querySelectorAll('.shade-product-grid > li')];
    if (!items.length) return;

    const controls = this.querySelector('.shade-product-shelf__controls');
    const dialog = this.querySelector('.shade-product-quick');
    const position = controls.querySelector('.shade-product-shelf__position');
    const name = position.querySelector('.shade-product-shelf__name');
    const details = position.querySelector('.shade-product-shelf__details');
    const compact = window.matchMedia('(max-width: 749px)');
    const wide = window.matchMedia('(min-width: 1200px)');
    const listeners = new AbortController();
    this.listeners = listeners;
    let selected = Math.floor(items.length / 2);

    const update = () => {
      const limit = wide.matches ? 3 : compact.matches ? 1 : 2;
      items.forEach((item, index) => {
        let offset = index - selected;
        if (offset > items.length / 2) offset -= items.length;
        if (offset < -items.length / 2) offset += items.length;
        const distance = Math.abs(offset);
        item.style.setProperty('--shelf-offset', offset);
        item.style.setProperty('--shelf-depth', distance);
        item.style.setProperty('--shelf-side', Math.sign(offset));
        item.style.zIndex = items.length - distance;
        item.hidden = distance > limit;
        item.toggleAttribute('data-selected', offset === 0);
        item.querySelector('a').tabIndex = offset === 0 ? 0 : -1;
      });
      const body = items[selected].querySelector('.shade-product-card__body');
      name.textContent = body.querySelector(':scope > span').textContent;
      const status = [...body.querySelectorAll('small')].map((label) => label.textContent.trim());
      details.textContent = [...status, (selected + 1) + ' / ' + items.length].join(' · ');
    };

    this.addEventListener('click', (event) => {
      const step = event.target.closest('[data-shelf-step]');
      if (step) {
        selected = (selected + Number(step.dataset.shelfStep) + items.length) % items.length;
        update();
        return;
      }

      const link = event.target.closest('.shade-product-card');
      if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const index = items.indexOf(link.parentElement);
      if (index === selected) {
        if (!dialog || typeof dialog.showModal !== 'function') return;

        event.preventDefault();
        const copy = dialog.querySelector('[data-quick-copy]');
        const media = dialog.querySelector('[data-quick-media]');
        const description = items[index].querySelector('[data-quick-description]');
        const image = link.querySelector('.shade-product-card__media > :first-child');
        dialog.querySelector('[data-quick-title]').textContent = name.textContent;
        dialog.querySelector('[data-quick-price]').textContent = [...link.querySelectorAll('.shade-product-card__body small')]
          .map((label) => label.textContent.trim()).join(' · ');
        copy.textContent = description?.content.textContent.trim() ?? '';
        copy.hidden = !copy.textContent;
        dialog.querySelector('[data-quick-link]').href = link.href;
        media.replaceChildren();
        if (image) {
          const enlarged = image.cloneNode(true);
          if (enlarged instanceof HTMLImageElement) {
            enlarged.alt = name.textContent;
            enlarged.sizes = '(max-width: 749px) 90vw, 55vw';
            enlarged.loading = 'eager';
          }
          media.append(enlarged);
        }
        dialog.showModal();
        return;
      }

      event.preventDefault();
      selected = index;
      update();
      link.focus({ preventScroll: true });
    }, { signal: listeners.signal });

    this.addEventListener('keydown', (event) => {
      if (dialog?.open || items.length < 2 || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
      event.preventDefault();
      const moveFocus = event.target.matches('.shade-product-card');
      const step = event.key === 'ArrowRight' ? 1 : -1;
      selected = (selected + step + items.length) % items.length;
      update();
      if (moveFocus) items[selected].querySelector('a').focus({ preventScroll: true });
    }, { signal: listeners.signal });

    const resize = new ResizeObserver(update);
    resize.observe(this);
    this.resizeObserver = resize;
    this.setAttribute('data-ready', '');
    controls.hidden = false;
    controls.querySelectorAll('button').forEach((button) => { button.hidden = items.length < 2; });
    update();
  }

  disconnectedCallback() {
    this.resizeObserver?.disconnect();
    this.listeners?.abort();
    this.removeAttribute('data-ready');
  }
}

customElements.define('shade-product-shelf', ShadeProductShelf);
