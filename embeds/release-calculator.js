// Local estimates only. No data leaves this calculator.
(() => {
  const root = document.getElementById('rcalc');
  const get = id => root.querySelector('#' + id);
  const money = value => '$' + value.toFixed(3);

  // Only runner minutes have a ceiling. Token totals span multiple requests.
  function num(id) {
    const field = get(id);
    const value = Number(field.value);
    if (!Number.isFinite(value) || value < 0) return 0;
    return field.max === '' ? value : Math.min(value, Number(field.max));
  }

  function draw() {
    const hosted = Math.floor(num('ca')) * .006;
    const retained = Math.floor(num('cb')) * .006;
    const api = (num('ci') * .1 + num('co') * .5) / 1e6;
    const total = retained + api;
    // Divide first so even large finite totals produce finite bar widths.
    const scale = Math.max(hosted, total, 1e-12);
    get('ba').style.width = (hosted / scale * 100) + '%';
    get('bb').style.width = (total / scale * 100) + '%';
    get('coa').textContent = money(hosted);
    get('cob').textContent = money(total);
    get('cbreak').textContent = money(retained) + ' hosted + ' + money(api) + ' API.';
  }

  root.querySelectorAll('input').forEach(field => field.addEventListener('input', draw));
  get('cz').addEventListener('click', () => {
    get('ca').value = 0;
    get('cb').value = 0;
    draw();
  });
  get('cr').addEventListener('click', () => {
    ['ca', 'cb', 'ci', 'co'].forEach((id, i) => { get(id).value = [20, 5, 40000, 4000][i]; });
    draw();
  });
  draw();
})();
