'use strict';
(() => {
  const modal = document.getElementById('nb-dialog');
  let current;
  function restore() {
    if (!current) return;
    const {view, host, expand, scroll} = current;
    const position = scroll.scrollTop;
    host.append(view);
    expand.textContent = 'Expand';
    expand.setAttribute('aria-haspopup','dialog');
    scroll.scrollTop = position;
    document.documentElement.classList.remove('nb-modal-open');
    if (view.closest('details').open) expand.focus({preventScroll:true});
    current = null;
  }
  modal.addEventListener('close',restore);
  modal.addEventListener('click', e => {
    if (e.target === modal) modal.close();
  });
  for (const view of document.querySelectorAll('.nb-view')) {
    const host = view.parentElement;
    const disclosure = host.closest('details');
    const summary = disclosure.querySelector('summary');
    const scroll = view.querySelector('.nb-scroll');
    const expand = view.querySelector('[data-expand]');
    const code = view.querySelector('[data-code]');
    expand.addEventListener('click', () => {
      if (modal.open) {
        modal.close();
        return;
      }
      const position = scroll.scrollTop;
      current = {view,host,expand,scroll};
      modal.setAttribute('aria-label',view.querySelector('.nb-name').textContent+' notebook');
      document.documentElement.classList.add('nb-modal-open');
      modal.append(view);
      expand.textContent = 'Exit expanded view';
      expand.removeAttribute('aria-haspopup');
      modal.showModal();
      scroll.scrollTop = position;
      expand.focus({preventScroll:true});
    });
    code.addEventListener('click', () => {
      const top = scroll.getBoundingClientRect().top;
      const anchor = [...scroll.querySelectorAll('.nb-prose,.nb-result')].find(n => n.getBoundingClientRect().bottom > top);
      const before = anchor?.getBoundingClientRect().top;
      const hidden = view.classList.toggle('nb-hide');
      code.textContent = hidden ? 'Show code' : 'Hide code';
      if (anchor && scroll.scrollTop > 0) scroll.scrollTop += anchor.getBoundingClientRect().top-before;
    });
    view.querySelector('[data-top]').addEventListener('click', () => {
      scroll.scrollTop = 0;
      scroll.focus({preventScroll:true});
    });
    view.querySelector('[data-close]').addEventListener('click', () => {
      if (modal.open) {modal.close();return;}
      disclosure.open = false;
      summary.focus({preventScroll:true});
      summary.closest('.cards').scrollIntoView({block:'start'});
    });
    disclosure.addEventListener('toggle', () => {
      if(!disclosure.open) {
        if (current?.view===view) modal.close();
        if (location.hash==='#'+view.dataset.project) history.replaceState(null,'','#projects');
      }
    });
  }
})();
