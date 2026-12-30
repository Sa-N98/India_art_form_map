(() => {
  // 24x24 Lucide SVG path dictionary
  const ICONS = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    trash: '<path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    settings: '<path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/>',
    'chevron-right': '<path d="m9 18 6-6-6-6"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    'chevron-up': '<path d="m18 15-6-6-6 6"/>',
    'chevron-left': '<path d="m15 18-6-6 6-6"/>',
    circle: '<circle cx="12" cy="12" r="10"/>',
    ellipsis: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
    'more-horizontal': '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>'
  };

  function createIconSvg(name, extraClass = '') {
    const svgContent = ICONS[name];
    if (!svgContent) return null;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('icon');
    extraClass.split(/\s+/).filter(Boolean).forEach((c) => svg.classList.add(c));
    svg.innerHTML = svgContent;
    return svg;
  }

  function renderIcons(root = document) {
    root.querySelectorAll('[data-icon]').forEach((el) => {
      const name = el.getAttribute('data-icon');
      const svg = createIconSvg(name, el.getAttribute('class') || '');
      if (svg) el.replaceWith(svg);
    });
  }

  function initThemeToggle(root = document) {
    root.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      if (btn._shadcnInit) return;
      btn._shadcnInit = true;
      btn.addEventListener('click', () => {
        document.documentElement.classList.toggle('dark');
      });
    });
  }

  /* ------------------------------------------------------------------------
     RADIO GROUP (ARIA button[role="radio"] mode; native <input> needs no JS)
     ------------------------------------------------------------------------ */
  function initRadioGroups(root = document) {
    root.querySelectorAll('[data-slot="radio-group"]').forEach((group) => {
      if (group._shadcnInit) return;
      const items = () =>
        Array.from(
          group.querySelectorAll(
            'button[data-slot="radio-group-item"]:not(:disabled):not([data-disabled])'
          )
        );
      if (!items().length) return;
      group._shadcnInit = true;

      const setChecked = (target) => {
        const list = items();
        list.forEach((btn) => {
          const isMatch = btn === target;
          btn.setAttribute('aria-checked', String(isMatch));
          btn.setAttribute('data-state', isMatch ? 'checked' : 'unchecked');
          btn.setAttribute('tabindex', isMatch ? '0' : '-1');
        });
        group.dispatchEvent(
          new CustomEvent('radio:change', {
            bubbles: true,
            detail: { value: target.getAttribute('data-value') || target.value }
          })
        );
      };

      const list0 = items();
      const initiallyChecked =
        list0.find((b) => b.getAttribute('aria-checked') === 'true' || b.dataset.state === 'checked') ||
        null;
      list0.forEach((btn, i) => {
        const isChecked = btn === initiallyChecked;
        btn.setAttribute('role', 'radio');
        btn.setAttribute('aria-checked', String(isChecked));
        btn.setAttribute('data-state', isChecked ? 'checked' : 'unchecked');
        btn.setAttribute('tabindex', isChecked || (!initiallyChecked && i === 0) ? '0' : '-1');
      });

      group.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-slot="radio-group-item"]');
        if (!btn || btn.disabled || btn.hasAttribute('data-disabled')) return;
        setChecked(btn);
      });

      group.addEventListener('keydown', (e) => {
        const btn = e.target.closest('button[data-slot="radio-group-item"]');
        if (!btn) return;
        const list = items();
        const idx = list.indexOf(btn);
        let next = -1;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (idx + 1) % list.length;
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = (idx - 1 + list.length) % list.length;
        else if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          setChecked(btn);
          return;
        }
        if (next >= 0) {
          e.preventDefault();
          list[next].focus();
          setChecked(list[next]);
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     SLIDER (single or dual-thumb range, horizontal & vertical, pointer + keys)
     ------------------------------------------------------------------------ */
  function initSliders(root = document) {
    root.querySelectorAll('[data-slot="slider"]').forEach((slider) => {
      if (slider._shadcnInit) return;
      slider._shadcnInit = true;

      const min = Number(slider.dataset.min ?? 0);
      const max = Number(slider.dataset.max ?? 100);
      const step = Number(slider.dataset.step ?? 1);
      const isVertical = slider.dataset.orientation === 'vertical';
      const isDisabled = () => slider.hasAttribute('data-disabled');

      const track = slider.querySelector('[data-slot="slider-track"]');
      const thumbs = Array.from(slider.querySelectorAll('[data-slot="slider-thumb"]'));
      if (!track || !thumbs.length) return;

      const raw = (slider.dataset.value ?? slider.dataset.defaultValue ?? '50')
        .split(',')
        .map((n) => Number(n.trim()))
        .filter((n) => !Number.isNaN(n));

      const values = thumbs.map((_, i) => clamp(raw[i] ?? (i === 0 ? min : max)));

      function clamp(v) {
        const snapped = Math.round((v - min) / step) * step + min;
        return Math.min(max, Math.max(min, Number(snapped.toFixed(6))));
      }

      function pct(v) {
        return max === min ? 0 : ((v - min) / (max - min)) * 100;
      }

      function render() {
        const p0 = values.length === 1 ? 0 : pct(Math.min(...values));
        const p1 = values.length === 1 ? pct(values[0]) : pct(Math.max(...values));
        slider.style.setProperty('--slider-start', `${p0}%`);
        slider.style.setProperty('--slider-end', `${p1}%`);
        slider.dataset.value = values.join(',');

        thumbs.forEach((thumb, i) => {
          const p = pct(values[i]);
          if (isVertical) thumb.style.bottom = `${p}%`;
          else thumb.style.left = `${p}%`;
          thumb.setAttribute('role', 'slider');
          thumb.setAttribute('aria-valuemin', String(min));
          thumb.setAttribute('aria-valuemax', String(max));
          thumb.setAttribute('aria-valuenow', String(values[i]));
          thumb.setAttribute('aria-orientation', isVertical ? 'vertical' : 'horizontal');
          thumb.setAttribute('tabindex', isDisabled() ? '-1' : '0');
        });
      }

      function emit() {
        slider.dispatchEvent(
          new CustomEvent('slider:change', {
            bubbles: true,
            detail: { values: [...values], value: values.length === 1 ? values[0] : [...values] }
          })
        );
      }

      function valueFromPointer(clientX, clientY) {
        const rect = track.getBoundingClientRect();
        const ratio = isVertical
          ? 1 - (clientY - rect.top) / rect.height
          : (clientX - rect.left) / rect.width;
        return clamp(min + Math.min(1, Math.max(0, ratio)) * (max - min));
      }

      function nearestThumbIndex(targetVal) {
        if (values.length === 1) return 0;
        let best = 0;
        let bestDist = Infinity;
        values.forEach((v, i) => {
          const d = Math.abs(v - targetVal);
          if (d < bestDist) {
            bestDist = d;
            best = i;
          }
        });
        return best;
      }

      function setValueAt(idx, nextVal) {
        if (values.length === 2) {
          if (idx === 0) nextVal = Math.min(nextVal, values[1]);
          else nextVal = Math.max(nextVal, values[0]);
        }
        if (values[idx] === nextVal) return;
        values[idx] = nextVal;
        render();
        emit();
      }

      let activeIdx = -1;

      slider.addEventListener('pointerdown', (e) => {
        if (isDisabled()) return;
        e.preventDefault();
        const val = valueFromPointer(e.clientX, e.clientY);
        const thumbHit = thumbs.indexOf(e.target.closest('[data-slot="slider-thumb"]'));
        activeIdx = thumbHit >= 0 ? thumbHit : nearestThumbIndex(val);
        thumbs[activeIdx].focus();
        setValueAt(activeIdx, val);
        slider.setPointerCapture(e.pointerId);
      });

      slider.addEventListener('pointermove', (e) => {
        if (activeIdx < 0 || isDisabled()) return;
        setValueAt(activeIdx, valueFromPointer(e.clientX, e.clientY));
      });

      const endDrag = () => {
        activeIdx = -1;
      };
      slider.addEventListener('pointerup', endDrag);
      slider.addEventListener('pointercancel', endDrag);

      thumbs.forEach((thumb, idx) => {
        thumb.addEventListener('keydown', (e) => {
          if (isDisabled()) return;
          const bigStep = step * 10;
          let next = null;
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = clamp(values[idx] + step);
          else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = clamp(values[idx] - step);
          else if (e.key === 'PageUp') next = clamp(values[idx] + bigStep);
          else if (e.key === 'PageDown') next = clamp(values[idx] - bigStep);
          else if (e.key === 'Home') next = min;
          else if (e.key === 'End') next = max;
          if (next !== null) {
            e.preventDefault();
            setValueAt(idx, next);
          }
        });
      });

      render();
    });
  }

  /* ------------------------------------------------------------------------
     DROPDOWN MENU (click-outside, Escape, keyboard nav, submenus, check/radio)
     ------------------------------------------------------------------------ */
  const openMenus = new Set();

  function positionFloating(content, trigger, options = {}) {
    const { side = 'bottom', align = 'start', sideOffset = 4 } = options;
    const tRect = trigger.getBoundingClientRect();
    content.style.left = '0px';
    content.style.top = '0px';
    const cRect = content.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 8;

    let actualSide = side;
    let top = 0;
    let left = 0;

    if (side === 'right') {
      left = tRect.right + sideOffset;
      top = tRect.top - 4;
      if (left + cRect.width > vw - pad && tRect.left - sideOffset - cRect.width >= pad) {
        left = tRect.left - sideOffset - cRect.width;
        actualSide = 'left';
      }
    } else {
      top = tRect.bottom + sideOffset;
      if (top + cRect.height > vh - pad && tRect.top - sideOffset - cRect.height >= pad) {
        top = tRect.top - sideOffset - cRect.height;
        actualSide = 'top';
      }
      if (align === 'end') left = tRect.right - cRect.width;
      else if (align === 'center') left = tRect.left + tRect.width / 2 - cRect.width / 2;
      else left = tRect.left;
    }

    left = Math.max(pad, Math.min(vw - cRect.width - pad, left));
    top = Math.max(pad, Math.min(vh - cRect.height - pad, top));
    content.dataset.side = actualSide;
    content.style.left = `${Math.round(left)}px`;
    content.style.top = `${Math.round(top)}px`;
  }

  function closeContent(content, trigger) {
    if (!content || content.hidden) return;
    content.dataset.state = 'closed';
    if (trigger) {
      trigger.setAttribute('aria-expanded', 'false');
      trigger.dataset.state = 'closed';
    }
    content.querySelectorAll('[data-slot="dropdown-menu-sub-content"]').forEach((sub) => {
      sub.dataset.state = 'closed';
      sub.hidden = true;
    });
    setTimeout(() => {
      if (content.dataset.state === 'closed') content.hidden = true;
    }, 110);
  }

  function closeAllMenus(except = null) {
    openMenus.forEach((entry) => {
      if (entry.root === except) return;
      closeContent(entry.content, entry.trigger);
      openMenus.delete(entry);
    });
  }

  function initDropdownMenus(root = document) {
    root.querySelectorAll('[data-slot="dropdown-menu"]').forEach((menuRoot) => {
      if (menuRoot._shadcnInit) return;
      const trigger = menuRoot.querySelector('[data-slot="dropdown-menu-trigger"]');
      const content = menuRoot.querySelector('[data-slot="dropdown-menu-content"]');
      if (!trigger || !content) return;
      menuRoot._shadcnInit = true;

      const sideOffset = Number(content.dataset.sideOffset ?? 4);
      const align = content.dataset.align ?? 'start';

      content.hidden = true;
      content.dataset.state = 'closed';
      content.setAttribute('role', 'menu');
      trigger.setAttribute('aria-haspopup', 'menu');
      trigger.setAttribute('aria-expanded', 'false');

      const getItems = (container) =>
        Array.from(
          container.querySelectorAll(
            ':scope > [data-slot="dropdown-menu-item"], :scope > [data-slot="dropdown-menu-checkbox-item"], :scope > [data-slot="dropdown-menu-radio-item"], :scope > [data-slot="dropdown-menu-sub-trigger"], :scope > [data-slot="dropdown-menu-group"] > *, :scope > [data-slot="dropdown-menu-radio-group"] > *, :scope > [data-slot="dropdown-menu-sub"] > [data-slot="dropdown-menu-sub-trigger"]'
          )
        ).filter(
          (el) =>
            (el.dataset.slot === 'dropdown-menu-item' ||
              el.dataset.slot === 'dropdown-menu-checkbox-item' ||
              el.dataset.slot === 'dropdown-menu-radio-item' ||
              el.dataset.slot === 'dropdown-menu-sub-trigger') &&
            !el.hasAttribute('data-disabled') &&
            !el.disabled
        );

      const openMenu = () => {
        closeAllMenus(menuRoot);
        content.hidden = false;
        content.dataset.state = 'open';
        trigger.setAttribute('aria-expanded', 'true');
        trigger.dataset.state = 'open';
        positionFloating(content, trigger, { side: 'bottom', align, sideOffset });
        openMenus.add({ root: menuRoot, trigger, content });
        const items = getItems(content);
        if (items.length) items[0].focus();
      };

      const closeMenu = (restoreFocus = false) => {
        closeContent(content, trigger);
        openMenus.forEach((e) => {
          if (e.root === menuRoot) openMenus.delete(e);
        });
        if (restoreFocus) trigger.focus();
      };

      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        if (content.dataset.state === 'open') closeMenu(true);
        else openMenu();
      });

      trigger.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openMenu();
        }
      });

      content.querySelectorAll('[data-slot="dropdown-menu-sub"]').forEach((sub) => {
        const subTrigger = sub.querySelector('[data-slot="dropdown-menu-sub-trigger"]');
        const subContent = sub.querySelector('[data-slot="dropdown-menu-sub-content"]');
        if (!subTrigger || !subContent) return;
        subContent.hidden = true;
        subContent.dataset.state = 'closed';
        subContent.setAttribute('role', 'menu');

        const openSub = () => {
          subContent.hidden = false;
          subContent.dataset.state = 'open';
          subTrigger.dataset.state = 'open';
          positionFloating(subContent, subTrigger, { side: 'right', sideOffset: 4 });
        };
        const closeSub = () => closeContent(subContent, subTrigger);

        subTrigger.addEventListener('mouseenter', openSub);
        sub.addEventListener('mouseleave', closeSub);
        subTrigger.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowRight' || e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
            openSub();
            const first = getItems(subContent)[0];
            if (first) first.focus();
          }
        });
        subContent.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            e.stopPropagation();
            closeSub();
            subTrigger.focus();
          }
        });
      });

      content.addEventListener('click', (e) => {
        const item = e.target.closest(
          '[data-slot="dropdown-menu-item"], [data-slot="dropdown-menu-checkbox-item"], [data-slot="dropdown-menu-radio-item"]'
        );
        if (!item || item.hasAttribute('data-disabled') || item.disabled) return;

        if (item.dataset.slot === 'dropdown-menu-checkbox-item') {
          const next = item.getAttribute('aria-checked') !== 'true';
          item.setAttribute('aria-checked', String(next));
          item.dataset.state = next ? 'checked' : 'unchecked';
          menuRoot.dispatchEvent(
            new CustomEvent('menu:select', {
              bubbles: true,
              detail: { type: 'checkbox', value: item.dataset.value || item.textContent.trim(), checked: next }
            })
          );
          return;
        }

        if (item.dataset.slot === 'dropdown-menu-radio-item') {
          const radioGroup = item.closest('[data-slot="dropdown-menu-radio-group"]');
          if (radioGroup) {
            radioGroup.querySelectorAll('[data-slot="dropdown-menu-radio-item"]').forEach((ri) => {
              const active = ri === item;
              ri.setAttribute('aria-checked', String(active));
              ri.dataset.state = active ? 'checked' : 'unchecked';
            });
          }
          menuRoot.dispatchEvent(
            new CustomEvent('menu:select', {
              bubbles: true,
              detail: { type: 'radio', value: item.dataset.value || item.textContent.trim() }
            })
          );
          return;
        }

        menuRoot.dispatchEvent(
          new CustomEvent('menu:select', {
            bubbles: true,
            detail: { type: 'item', value: item.dataset.value || item.textContent.trim() }
          })
        );
        closeMenu(true);
      });

      content.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          closeMenu(true);
          return;
        }
        const activeMenu = e.target.closest(
          '[data-slot="dropdown-menu-sub-content"], [data-slot="dropdown-menu-content"]'
        );
        if (!activeMenu) return;
        const items = getItems(activeMenu);
        if (!items.length) return;
        const idx = items.indexOf(document.activeElement);
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          items[(idx + 1) % items.length].focus();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          items[(idx - 1 + items.length) % items.length].focus();
        } else if (e.key === 'Home') {
          e.preventDefault();
          items[0].focus();
        } else if (e.key === 'End') {
          e.preventDefault();
          items[items.length - 1].focus();
        }
      });
    });
  }

  document.addEventListener('click', (e) => {
    openMenus.forEach((entry) => {
      if (!entry.root.contains(e.target)) {
        closeContent(entry.content, entry.trigger);
        openMenus.delete(entry);
      }
    });
  });

  window.addEventListener('resize', () => closeAllMenus());

  function mount(root = document) {
    renderIcons(root);
    initThemeToggle(root);
    initRadioGroups(root);
    initSliders(root);
    initDropdownMenus(root);
  }

  window.ShadcnLite = {
    mount,
    renderIcons,
    toggleTheme: () => document.documentElement.classList.toggle('dark'),
    addIcon: (name, paths) => {
      ICONS[name] = paths;
    },
    closeAllMenus
  };

  document.addEventListener('DOMContentLoaded', () => mount(document));
})();
