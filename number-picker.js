(function () {
  'use strict';

  const ranges = {
    span: [1, 1000, 1, 100],
    'ugi-span': [100, 290, 1, 130],
    height: [0, 200, 1, 20],
    inches: [0, 11.75, 0.25, 0],
    'whole-inches': [0, 11, 1, 0],
    'decimal-feet': [-200, 200, 0.25, 0],
    'decimal-inches': [-24, 24, 0.25, 0],
    factor: [-20, 20, 0.1, 1],
  };
  const selector = '[data-number-picker]';
  const picker = document.createElement('div');
  if (!picker.showPopover) return;
  picker.id = 'number-picker';
  picker.setAttribute('popover', 'auto');
  const options = document.createElement('select');
  options.id = 'number-picker-options';
  options.size = 8;
  picker.append(options);
  document.body.append(picker);

  let field;
  let trigger;

  function choose() {
    if (!field || field.disabled || !options.value) return;
    const existing = field.value.trimEnd();
    field.value = field.tagName === 'TEXTAREA' && existing
      ? existing + (existing.endsWith(',') ? ' ' : ', ') + options.value
      : options.value;
    picker.hidePopover();
    trigger.focus({ preventScroll: true });
    field.dispatchEvent(new Event('input', { bubbles: true }));
  }

  options.addEventListener('click', event => {
    if (event.target.tagName === 'OPTION') choose();
  });
  options.addEventListener('keydown', event => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    choose();
  });
  picker.addEventListener('toggle', () => {
    if (trigger && !picker.matches(':popover-open')) trigger.setAttribute('aria-expanded', 'false');
  });

  function position() {
    if (!picker.matches(':popover-open')) return;
    const bounds = trigger.getBoundingClientRect();
    const viewportHeight = document.documentElement.clientHeight;
    if (!bounds.height || bounds.bottom < 0 || bounds.top > viewportHeight) {
      picker.hidePopover();
      return;
    }
    picker.style.left = Math.max(8, bounds.right - picker.offsetWidth) + 'px';
    const below = bounds.bottom + 4;
    picker.style.top = (below + picker.offsetHeight <= viewportHeight
      ? below
      : Math.max(4, bounds.top - picker.offsetHeight - 4)) + 'px';
  }

  function open(input, button, title) {
    if (picker.matches(':popover-open')) {
      picker.hidePopover();
      trigger.setAttribute('aria-expanded', 'false');
      if (trigger === button) return;
    }
    field = input;
    trigger = button;
    const [min, max, step, fallback] = ranges[input.dataset.numberPicker];
    const values = Array.from({ length: Math.round((max - min) / step) + 1 }, (_, index) => {
      const value = String(Number((min + index * step).toFixed(2)));
      return new Option(value, value);
    });
    const text = input.value.trim();
    const current = input.tagName === 'TEXTAREA' ? text.split(/[\s,]+/).at(-1) : text;
    const value = current && Number.isFinite(Number(current)) ? Number(current) : fallback;
    const selected = Math.max(0, Math.min(values.length - 1, Math.round((value - min) / step)));
    options.replaceChildren(...values);
    options.selectedIndex = selected;
    options.setAttribute('aria-label', title);
    picker.showPopover({ source: button });
    position();
    button.setAttribute('aria-expanded', 'true');
    options.focus({ preventScroll: true });
    values[selected].scrollIntoView({ block: 'center', inline: 'nearest' });
  }

  function enhance(input) {
    if (input.parentElement?.classList.contains('number-field')) return;
    const label = input.getAttribute('aria-label') || input.labels[0]?.textContent.trim() || 'Number';
    const title = input.tagName === 'TEXTAREA' ? 'Add a span length' : 'Choose ' + label;
    const group = document.createElement('div');
    group.className = 'number-field';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'number-trigger';
    button.setAttribute('aria-label', title);
    button.setAttribute('aria-haspopup', 'listbox');
    button.setAttribute('aria-controls', options.id);
    button.setAttribute('aria-expanded', 'false');
    button.title = title;
    button.disabled = input.disabled;
    button.addEventListener('click', () => open(input, button, title));
    input.before(group);
    group.append(input, button);
  }

  document.querySelectorAll(selector).forEach(enhance);
  new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'attributes') {
        const input = record.target;
        if (!input.matches(selector)) continue;
        enhance(input);
        input.nextElementSibling.disabled = input.disabled;
        if (input === field && input.disabled && picker.matches(':popover-open')) picker.hidePopover();
        continue;
      }
      for (const node of record.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        if (node.matches(selector)) enhance(node);
        else node.querySelectorAll(selector).forEach(enhance);
      }
    }
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['disabled'] });

  window.addEventListener('scroll', position, { passive: true });
  window.addEventListener('resize', position);
})();
