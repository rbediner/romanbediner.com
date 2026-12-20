/**
 * Purpose:
 * - Copy the displayed CI/CD audit prompt verbatim, including its final newline.
 * Architectural role:
 * - Enhance only the native disclosure in Who Checked Your Code?
 * Dependencies:
 * - Browser Clipboard API and the article's preformatted code block.
 * Security/CSP considerations:
 * - Write plain text only on a user click. No network calls or inline handlers.
 * Migration considerations:
 * - Preserve the code element's whitespace and manual selection without JS.
 */
(() => {
  const disclosure = document.getElementById('cicd-audit');
  if (!disclosure || !navigator.clipboard?.writeText) return;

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
      status.textContent = 'Select the prompt below and copy it manually.';
    }
  });
})();
