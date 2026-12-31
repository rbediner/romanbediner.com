/**
 * Purpose:
 * - Reveal read-only handoff classifications for illustrative scenarios.
 * Architectural role:
 * - Progressively enhances the static answer guide in the Empty Chat Test article.
 * Dependencies:
 * - Native buttons and the DOM; no external services.
 * Security/CSP considerations:
 * - No execution of project code, network calls, storage or inline handlers.
 * Migration considerations:
 * - Without JavaScript, the static scenario answers stay visible.
 */
(() => {
  document.querySelectorAll('[data-handoff-drill]').forEach(drill => {
    const options = drill.querySelector('[data-drill-options]');
    const reference = drill.querySelector('[data-drill-reference]');
    const result = drill.querySelector('[data-drill-result]');
    const choices = Array.from(drill.querySelectorAll('[data-drill-choice]'));
    const answers = new Map(Array.from(drill.querySelectorAll('[data-drill-answer]'), answer => [answer.dataset.drillAnswer, answer.textContent]));
    if (!options || !reference || !result || !choices.length || choices.some(choice => !answers.has(choice.dataset.drillChoice))) return;
    options.hidden = false;
    reference.hidden = true;
    result.hidden = false;
    result.textContent = 'Choose a scenario to see the verdict and next action.';
    choices.forEach(choice => {
      choice.addEventListener('click', () => {
        choices.forEach(other => other.setAttribute('aria-pressed', String(other === choice)));
        result.textContent = answers.get(choice.dataset.drillChoice);
      });
    });
  });
})();
