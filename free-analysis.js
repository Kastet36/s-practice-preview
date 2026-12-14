// Static utm_content values are shared across ad campaigns.
const heroHeadlines = new Map([
  ['advokat_nedvizhimost', 'Консультация адвоката по недвижимости'],
  ['zhilishchnye_spory', 'Юрист по жилищным спорам'],
  ['vyselenie', 'Помощь юриста при выселении через суд'],
  ['vypiska', 'Консультация юриста по выписке из квартиры через суд'],
  ['rosreestr', 'Юрист по спорам с Росреестром'],
  ['razdel_nedvizhimosti', 'Помощь юриста при разделе квартиры, дома или участка'],
  ['imushchestvennye_spory', 'Консультация юриста по имущественным спорам'],
]);
const utmContent = new URLSearchParams(window.location.search).get('utm_content');
const heroHeadline = heroHeadlines.get(utmContent);
if (heroHeadline) {
  document.getElementById('hero-title').textContent = heroHeadline;
}

// Main calls to action remain visual placeholders. Cases, documents and reviews have viewers.
let dialogOpener = null;
let savedPageOverflow = '';
let savedPageScroll = 0;

function openPreview(dialog, opener) {
  if (!dialog || document.querySelector('dialog[open]')) return;
  dialogOpener = opener;
  savedPageOverflow = document.documentElement.style.overflow;
  savedPageScroll = window.scrollY;
  dialog.showModal();
  dialog.scrollTop = 0;
  document.documentElement.style.overflow = 'hidden';
}

document.querySelectorAll('[data-case-open]').forEach(button => {
  button.addEventListener('click', () => {
    openPreview(document.getElementById(button.dataset.caseOpen), button);
  });
});

const reviewDialog = document.getElementById('review-full-text');
if (reviewDialog) {
  const reviewExcerpts = [...document.querySelectorAll('.sp-review__excerpt')];
  function updateReviewExcerpts() {
    reviewExcerpts.forEach(excerpt => {
      excerpt.classList.toggle('is-truncated', excerpt.scrollHeight > excerpt.clientHeight + 1);
    });
  }
  const reviewResizeObserver = new ResizeObserver(updateReviewExcerpts);
  reviewExcerpts.forEach(excerpt => {
    reviewResizeObserver.observe(excerpt);
    reviewResizeObserver.observe(excerpt.querySelector('.sp-review__text'));
  });
  updateReviewExcerpts();
  document.querySelectorAll('[data-review-open]').forEach(button => {
    button.addEventListener('click', () => {
      const card = button.closest('.sp-review');
      reviewDialog.querySelector('#review-full-title').textContent = card.querySelector('.sp-review__name').textContent;
      reviewDialog.querySelector('.review-dialog__text').textContent = card.querySelector('.sp-review__text').textContent;
      openPreview(reviewDialog, button);
    });
  });
}

document.querySelectorAll('.case-dialog, .document-dialog').forEach(dialog => {
  dialog.querySelector('[data-case-close], [data-document-close], [data-review-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    const bounds = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.documentElement.style.overflow = savedPageOverflow;
    const previousBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = 'auto';
    window.scrollTo(window.scrollX, savedPageScroll);
    document.documentElement.style.scrollBehavior = previousBehavior;
    dialogOpener?.focus({ preventScroll: true });
    dialogOpener = null;
  });
});

const documentButtons = [...document.querySelectorAll('[data-document-open]')];
const documentViewer = document.getElementById('document-viewer');

const documentGallery = document.querySelector('.certificates');
if (documentGallery) {
  let drag = null;
  let suppressClick = false;
  documentGallery.addEventListener('dragstart', event => event.preventDefault());
  documentGallery.addEventListener('pointerdown', event => {
    suppressClick = false;
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, scroll: documentGallery.scrollLeft, moved: false };
  });
  documentGallery.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(event.clientY - drag.y)) {
      drag.moved = true;
      documentGallery.setPointerCapture(event.pointerId);
      documentGallery.classList.add('is-dragging');
    }
    if (drag.moved) {
      event.preventDefault();
      documentGallery.scrollLeft = drag.scroll - dx;
    }
  });
  function finishGalleryDrag(event) {
    if (!drag || event.pointerId !== drag.id) return;
    suppressClick = drag.moved;
    if (documentGallery.hasPointerCapture(event.pointerId)) documentGallery.releasePointerCapture(event.pointerId);
    documentGallery.classList.remove('is-dragging');
    drag = null;
  }
  documentGallery.addEventListener('pointerup', finishGalleryDrag);
  documentGallery.addEventListener('pointercancel', finishGalleryDrag);
  documentGallery.addEventListener('keydown', () => { suppressClick = false; });
  documentGallery.addEventListener('click', event => {
    if (!suppressClick) return;
    suppressClick = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
}

if (documentViewer && documentButtons.length) {
  const image = documentViewer.querySelector('.document-dialog__image');
  const stage = documentViewer.querySelector('.document-dialog__stage');
  const status = documentViewer.querySelector('.document-dialog__status');
  const originalLink = status.querySelector('a');
  let documentIndex = 0;
  let viewerDrag = null;
  let suppressStageClick = false;

  function imageReady() {
    image.hidden = false;
    status.hidden = true;
    stage.setAttribute('aria-busy', 'false');
  }

  function showDocument(index) {
    documentIndex = (index + documentButtons.length) % documentButtons.length;
    const thumbnail = documentButtons[documentIndex].querySelector('img');
    document.getElementById('document-viewer-title').textContent = `Документ ${documentIndex + 1} из ${documentButtons.length}`;
    image.hidden = true;
    status.hidden = false;
    status.querySelector('p').textContent = 'Загружаем документ…';
    originalLink.hidden = true;
    originalLink.href = thumbnail.src;
    stage.setAttribute('aria-busy', 'true');
    image.alt = thumbnail.alt;
    image.src = thumbnail.src;
    if (image.complete && image.naturalWidth) imageReady();
  }

  image.addEventListener('load', imageReady);
  image.addEventListener('error', () => {
    image.hidden = true;
    status.hidden = false;
    status.querySelector('p').textContent = 'Не удалось загрузить документ.';
    originalLink.hidden = false;
    stage.setAttribute('aria-busy', 'false');
  });
  documentButtons.forEach((button, index) => {
    button.addEventListener('click', () => {
      showDocument(index);
      openPreview(documentViewer, button);
    });
  });
  documentViewer.querySelector('[data-document-previous]').addEventListener('click', () => showDocument(documentIndex - 1));
  documentViewer.querySelector('[data-document-next]').addEventListener('click', () => showDocument(documentIndex + 1));
  function clearViewerDrag() {
    if (viewerDrag && stage.hasPointerCapture(viewerDrag.id)) stage.releasePointerCapture(viewerDrag.id);
    viewerDrag = null;
    stage.classList.remove('is-dragging');
  }
  stage.addEventListener('pointerdown', event => {
    suppressStageClick = false;
    if (!event.isPrimary) { clearViewerDrag(); return; }
    if (event.button !== 0 || event.target.closest('a')) return;
    viewerDrag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
  });
  stage.addEventListener('pointermove', event => {
    if (!viewerDrag || event.pointerId !== viewerDrag.id) return;
    const dx = event.clientX - viewerDrag.x;
    if (!viewerDrag.moved && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(event.clientY - viewerDrag.y)) {
      viewerDrag.moved = true;
      stage.setPointerCapture(event.pointerId);
      stage.classList.add('is-dragging');
    }
    if (viewerDrag.moved) event.preventDefault();
  });
  stage.addEventListener('pointerup', event => {
    if (!viewerDrag || event.pointerId !== viewerDrag.id) return;
    const dx = event.clientX - viewerDrag.x;
    const dy = event.clientY - viewerDrag.y;
    suppressStageClick = viewerDrag.moved;
    clearViewerDrag();
    if (Math.abs(dx) >= Math.min(80, stage.clientWidth * .15) && Math.abs(dx) > Math.abs(dy)) {
      showDocument(documentIndex + (dx < 0 ? 1 : -1));
    }
  });
  stage.addEventListener('pointercancel', clearViewerDrag);
  documentViewer.addEventListener('close', clearViewerDrag);
  stage.addEventListener('click', event => {
    if (suppressStageClick) { suppressStageClick = false; return; }
    if (event.target === stage) documentViewer.close();
  });
  documentViewer.addEventListener('keydown', event => {
    if (event.key === 'Tab' && !event.altKey && !event.ctrlKey && !event.metaKey) {
      const controls = [...documentViewer.querySelectorAll('button, a[href]')]
        .filter(control => control.getClientRects().length > 0);
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      showDocument(documentIndex + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
}

const reviewsTrack = document.getElementById('reviews-track');
if (reviewsTrack) {
  const previous = document.querySelector('[data-reviews-prev]');
  const next = document.querySelector('[data-reviews-next]');
  function updateReviewArrows() {
    previous.setAttribute('aria-disabled', String(reviewsTrack.scrollLeft <= 1));
    next.setAttribute('aria-disabled', String(reviewsTrack.scrollLeft >= reviewsTrack.scrollWidth - reviewsTrack.clientWidth - 1));
  }
  function moveReview(direction) {
    const card = reviewsTrack.querySelector('.sp-review');
    const step = card.getBoundingClientRect().width + parseFloat(getComputedStyle(reviewsTrack).columnGap);
    reviewsTrack.scrollBy({ left: direction * step, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }
  previous.addEventListener('click', () => { if (previous.getAttribute('aria-disabled') !== 'true') moveReview(-1); });
  next.addEventListener('click', () => { if (next.getAttribute('aria-disabled') !== 'true') moveReview(1); });
  reviewsTrack.addEventListener('scroll', updateReviewArrows, { passive: true });
  new ResizeObserver(updateReviewArrows).observe(reviewsTrack);
  updateReviewArrows();
}
