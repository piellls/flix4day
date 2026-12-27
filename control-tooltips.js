(() => {
  'use strict';

  const controls = ':is(button, a[href], summary, [role="button"])';
  const tooltip = document.createElement('span');
  tooltip.className = 'control-tooltip';
  tooltip.setAttribute('aria-hidden', 'true');
  tooltip.hidden = true;
  const supportsPopover = typeof tooltip.showPopover === 'function';
  if (supportsPopover) tooltip.setAttribute('popover', 'manual');
  document.body.append(tooltip);

  let active = null;
  let delay = 0;
  let nativeTitle = null;
  const labelObserver = new MutationObserver(update);

  function findControl(target) {
    const control = target instanceof Element ? target.closest(controls) : null;
    if (!control || control.matches(':disabled,[aria-disabled="true"]')) return null;
    if (control.dataset.controlTooltip) return control;
    const hasIcon = control.querySelector(':scope > :is(i, svg)');
    const iconButton = control.matches('button') && (!control.textContent.trim() || control.classList.contains('icon-button'));
    return control.getAttribute('aria-label') && (hasIcon || iconButton) ? control : null;
  }

  function dismiss() {
    clearTimeout(delay);
    labelObserver.disconnect();
    if (active?.getAttribute('title') === '' && nativeTitle !== null) active.setAttribute('title', nativeTitle);
    active = null;
    nativeTitle = null;
    if (supportsPopover && !tooltip.hidden) tooltip.hidePopover();
    tooltip.hidden = true;
  }

  function update() {
    if (tooltip.hidden || !active) return;
    const anchor = active.getBoundingClientRect();
    const {clientWidth: width, clientHeight: height} = document.documentElement;
    const customLabel = active.dataset.controlTooltip;
    const label = customLabel
      ? window.olloflixLanguage?.translate(customLabel) || customLabel
      : active.getAttribute('aria-label')?.trim();
    if (!label || !anchor.width || !anchor.height || anchor.bottom <= 0 || anchor.top >= height
      || anchor.right <= 0 || anchor.left >= width || active.matches(':disabled,[aria-disabled="true"]')) {
      dismiss();
      return;
    }

    tooltip.textContent = label;
    const gap = 8;
    const tooltipWidth = tooltip.offsetWidth;
    const tooltipHeight = tooltip.offsetHeight;
    const left = anchor.left + (anchor.width - tooltipWidth) / 2;
    const top = anchor.top - tooltipHeight - gap;
    tooltip.style.left = `${Math.max(gap, Math.min(left, width - tooltipWidth - gap))}px`;
    tooltip.style.top = `${Math.max(gap, Math.min(top < gap ? anchor.bottom + gap : top, height - tooltipHeight - gap))}px`;
  }

  function schedule(control, wait) {
    if (control === active) return;
    dismiss();
    if (!control) return;
    active = control;
    nativeTitle = control.getAttribute('title');
    if (nativeTitle) control.setAttribute('title', '');
    delay = setTimeout(() => {
      tooltip.hidden = false;
      if (supportsPopover) tooltip.showPopover();
      labelObserver.observe(control, {attributes:true, attributeFilter:['aria-label', 'aria-disabled', 'disabled', 'hidden']});
      update();
    }, wait);
  }

  document.addEventListener('pointerover', event => {
    if (event.pointerType !== 'touch') schedule(findControl(event.target), 240);
  });
  document.addEventListener('pointerout', event => {
    if (active?.contains(event.target) && !active.contains(event.relatedTarget) && !active.matches(':focus-visible')) dismiss();
  });
  document.addEventListener('focusin', event => {
    if (event.target.matches(':focus-visible')) schedule(findControl(event.target), 0);
  });
  document.addEventListener('focusout', event => {
    if (event.target === active) dismiss();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') dismiss();
  });
  document.addEventListener('pointerdown', dismiss);
  document.addEventListener('scroll', update, {capture:true, passive:true});
  document.addEventListener('fullscreenchange', dismiss);
  document.addEventListener('olloflix:language-change', update);
  window.addEventListener('resize', update);
  window.addEventListener('blur', dismiss);
})();
