// Main calls to action remain visual placeholders. Cases and documents have viewers.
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

document.querySelectorAll('.case-dialog, .document-dialog').forEach(dialog => {
  dialog.querySelector('[data-case-close], [data-document-close]').addEventListener('click', () => dialog.close());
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

if (documentViewer && documentButtons.length) {
  const image = documentViewer.querySelector('.document-dialog__image');
  const stage = documentViewer.querySelector('.document-dialog__stage');
  const status = documentViewer.querySelector('.document-dialog__status');
  const originalLink = status.querySelector('a');
  const zoomButton = documentViewer.querySelector('[data-document-zoom]');
  let documentIndex = 0;

  function setZoom(zoomed) {
    const fitScale = zoomed ? Math.min(image.clientWidth / image.naturalWidth, image.clientHeight / image.naturalHeight) : 1;
    const zoomWidth = image.naturalWidth * fitScale * 2;
    documentViewer.classList.toggle('is-zoomed', zoomed);
    image.style.width = zoomed ? `${zoomWidth}px` : '';
    zoomButton.setAttribute('aria-pressed', String(zoomed));
    zoomButton.querySelector('span').textContent = zoomed ? 'Уменьшить' : 'Увеличить';
    zoomButton.querySelector('path').setAttribute('d', zoomed ? 'm15 15 5 5M7 10h6' : 'm15 15 5 5M7 10h6m-3-3v6');
    stage.scrollTop = zoomed ? Math.max(0, (stage.scrollHeight - stage.clientHeight) / 2) : 0;
    stage.scrollLeft = zoomed ? Math.max(0, (stage.scrollWidth - stage.clientWidth) / 2) : 0;
    if (zoomed) stage.focus({ preventScroll: true });
  }

  function imageReady() {
    image.hidden = false;
    status.hidden = true;
    zoomButton.disabled = false;
    stage.setAttribute('aria-busy', 'false');
  }

  function showDocument(index) {
    documentIndex = (index + documentButtons.length) % documentButtons.length;
    const thumbnail = documentButtons[documentIndex].querySelector('img');
    setZoom(false);
    document.getElementById('document-viewer-title').textContent = `Документ ${documentIndex + 1} из ${documentButtons.length}`;
    image.hidden = true;
    zoomButton.disabled = true;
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
    zoomButton.disabled = true;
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
  zoomButton.addEventListener('click', () => setZoom(!documentViewer.classList.contains('is-zoomed')));
  image.addEventListener('click', () => zoomButton.click());
  documentViewer.addEventListener('keydown', event => {
    if (event.key === 'Tab' && !event.altKey && !event.ctrlKey && !event.metaKey) {
      const controls = [...documentViewer.querySelectorAll('button:not(:disabled), a[href], [tabindex="0"]')]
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
    if (event.altKey || event.ctrlKey || event.metaKey || documentViewer.classList.contains('is-zoomed')) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      showDocument(documentIndex + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
}
