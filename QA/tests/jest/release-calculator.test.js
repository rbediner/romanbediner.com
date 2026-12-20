/**
 * Invariant: The lower tier applies per request, not to the sum of a run.
 * Why this exists: Capping either total understates the independent route cost.
 * What breaks if it fails: Readers comparing multiple requests see a false saving.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

// Read the real field defaults and limits, then exercise the embed's event handlers.
const read = ext => fs.readFileSync(path.resolve(__dirname, '../../../embeds/release-calculator.' + ext), 'utf8');
const fields = {};
for (const [tag, id] of read('html').matchAll(/<[^>]+\bid="(\w+)"[^>]*>/g)) {
  fields[id] = {
    style: {}, value: tag.match(/value="([^"]+)"/)?.[1] ?? '',
    max: tag.match(/max="([^"]+)"/)?.[1] ?? '',
    addEventListener(type, fn) { this[type] = fn; }
  };
}
fields.rcalc.querySelector = selector => fields[selector.slice(1)];
fields.rcalc.querySelectorAll = () => ['ca', 'cb', 'ci', 'co'].map(id => fields[id]);
vm.runInNewContext(read('js'), { document: { getElementById: id => fields[id] } });

function checkCost(input, output, total, api) {
  fields.ci.value = input;
  fields.co.value = output;
  fields.co.input();
  expect(fields.cob.textContent).toBe(total);
  expect(fields.cbreak.textContent).toBe('$0.030 hosted + ' + api + ' API.');
}

beforeEach(() => fields.cr.click());
test.each([
  ['40000', '4000', '$0.036', '$0.006'],
  ['100000', '8000', '$0.044', '$0.014'],
  ['160000', '8000', '$0.050', '$0.020'],
  ['160000', '1200000', '$0.646', '$0.616'],
  ['-1', '', '$0.030', '$0.000'],
  ['', '8000', '$0.034', '$0.004'],
  ['Infinity', 'NaN', '$0.030', '$0.000']
])('input %s and output %s', checkCost);

test('runner limits, zero billable minutes and reset preserve the model', () => {
  fields.ca.value = fields.cb.value = '200000';
  fields.ca.input();
  expect(fields.coa.textContent).toBe('$600.000');
  expect(fields.cob.textContent).toBe('$600.006');
  fields.ci.value = '160000';
  fields.co.value = '8000';
  fields.cz.click();
  expect(fields.coa.textContent).toBe('$0.000');
  expect(fields.cob.textContent).toBe('$0.020');
  fields.cr.click();
  expect(fields.coa.textContent).toBe('$0.120');
  expect(fields.cob.textContent).toBe('$0.036');
  expect(fields.cbreak.textContent).toBe('$0.030 hosted + $0.006 API.');
});
