// Keep the first two screens visually identical; their existing buttons lead
// to the same contact section in this separate preview version.
document.querySelectorAll('.hero__actions .button, .header .button, .footer-brand .button').forEach(button => {
  button.addEventListener('click', () => {
    const menuToggle = document.querySelector('.menu-toggle');
    if (menuToggle.getAttribute('aria-expanded') === 'true') menuToggle.click();
    document.getElementById('contact').scrollIntoView();
    document.querySelector('#contact textarea').focus({ preventScroll: true });
  });
});
