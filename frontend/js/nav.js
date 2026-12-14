(() => {
  if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
    const script = document.createElement('script');
    script.type = 'module';
    script.src = 'https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js';
    document.head.append(script);
  }

  const header = document.getElementById('site-header');
  const inner = header?.querySelector('.header-inner');
  const menu = document.getElementById('site-menu');
  if (!header || !inner || !menu) return;

  let lastHeaderWidth = header.getBoundingClientRect().width;
  let isWide = false;

  const syncLayout = () => {
    const wasOpen = !isWide && menu.matches(':popover-open');

    header.classList.add('is-measuring', 'is-wide');
    menu.removeAttribute('popover');

    const fitsInline = inner.scrollWidth <= inner.clientWidth;
    isWide = fitsInline;

    if (!fitsInline) {
      header.classList.remove('is-wide');
      menu.setAttribute('popover', 'auto');
      if (wasOpen && typeof menu.showPopover === 'function') {
        try {
          menu.showPopover();
        } catch {
          // Ignore if popover cannot be reopened during transition
        }
      }
    }

    requestAnimationFrame(() => {
      header.classList.remove('is-measuring');
    });
  };

  syncLayout();

  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === header) {
          const width = entry.contentRect.width;
          if (!isWide && width <= lastHeaderWidth) {
            lastHeaderWidth = width;
            return;
          }
          lastHeaderWidth = width;
        }
      }
      syncLayout();
    });

    observer.observe(header);
    observer.observe(menu);
  } else {
    window.addEventListener('resize', syncLayout);
  }
})();

