// Main calls to action remain visual placeholders. Only case studies open dialogs.
let caseOpener = null;
let savedPageOverflow = '';
let savedPageScroll = 0;

document.querySelectorAll('[data-case-open]').forEach(button => {
  button.addEventListener('click', () => {
    const dialog = document.getElementById(button.dataset.caseOpen);
    if (!dialog || dialog.open) return;
    caseOpener = button;
    savedPageOverflow = document.documentElement.style.overflow;
    savedPageScroll = window.scrollY;
    dialog.showModal();
    dialog.scrollTop = 0;
    document.documentElement.style.overflow = 'hidden';
  });
});

document.querySelectorAll('.case-dialog').forEach(dialog => {
  dialog.querySelector('[data-case-close]').addEventListener('click', () => dialog.close());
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
    caseOpener?.focus({ preventScroll: true });
    caseOpener = null;
  });
});
