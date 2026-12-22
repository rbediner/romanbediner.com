/**
 * Purpose:
 * - Copy the exact text of each prompt shown in an article disclosure.
 * Architectural role:
 * - Enhances every native details[data-copy-prompt] block; reusable by any article.
 * Dependencies:
 * - Browser Clipboard API and one preformatted code block per disclosure.
 * Security/CSP considerations:
 * - Writes plain text only on a user click. No network calls or inline handlers.
 * Migration considerations:
 * - Without JavaScript the button stays hidden and the text can be selected by hand.
 */
(() => {
  if (!navigator.clipboard?.writeText) return;
  document.querySelectorAll('details[data-copy-prompt]').forEach(disclosure => {
    const button = disclosure.querySelector('button');
    const status = disclosure.querySelector('[role="status"]');
    const code = disclosure.querySelector('pre code');
    button.hidden = false;
    disclosure.addEventListener('toggle', () => { status.textContent = ''; });
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(code.textContent);
        status.textContent = 'Copied!';
      } catch {
        status.textContent = 'Select the text below and copy it manually.';
      }
    });
  });
})();
