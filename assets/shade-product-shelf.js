class ShadeProductShelf extends HTMLElement {
  connectedCallback() {
    if (this.hasAttribute('data-ready')) return;

    const items = [...this.querySelectorAll('.shade-product-grid > li')];
    if (!items.length) return;

    const controls = this.querySelector('.shade-product-shelf__controls');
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
        item.querySelector('a').tabIndex = item.hidden ? -1 : 0;
      });
      const body = items[selected].querySelector('.shade-product-card__body');
      name.textContent = body.querySelector(':scope > span').textContent;
      const status = [...body.querySelectorAll('small')].map((label) => label.textContent.trim());
      details.textContent = [...status, (selected + 1) + ' / ' + items.length].join(' · ');
    };

    this.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const index = items.indexOf(event.target.closest('.shade-product-grid > li'));
      if (index !== -1) {
        if (index === selected) return;
        event.preventDefault();
        selected = index;
        update();
        return;
      }
      const step = event.target.closest('[data-shelf-step]');
      if (!step) return;
      selected = (selected + Number(step.dataset.shelfStep) + items.length) % items.length;
      update();
    }, { signal: listeners.signal });

    this.addEventListener('keydown', (event) => {
      if (items.length < 2 || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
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
