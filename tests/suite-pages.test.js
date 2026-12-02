const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const pages = ['light.html', 'ugi-resag.html', 'feet-inches.html'];
test('one light-themed entry per calculator, with a common stylesheet and return link', () => {
  const home = read('index.html');
  for (const page of pages) {
    assert.match(home, new RegExp('href="' + page + '"'));
    assert.match(read(page), /href="suite\.css\?v=20261125-2"/);
    assert.match(read(page), /href="index\.html"/);
    assert.match(read(page), /<body class="tool /);
  }
  assert.match(home, /href="mon-power-tools\.html"/);
  const monHome = read('mon-power-tools.html');
  assert.match(monHome, /href="index\.html"/);
  for (const page of ['mon-power-midspan.html', 'mon-power-retension.html']) {
    assert.doesNotMatch(home, new RegExp('href="' + page + '"'));
    assert.match(monHome, new RegExp('href="' + page + '"'));
    assert.match(read(page), /href="mon-power-tools\.html"/);
    assert.match(read(page), /href="suite\.css\?v=20261125-2"/);
    assert.match(read(page), /<body class="tool mon"/);
  }
  assert.equal((home.match(/class="swatch"/g) || []).length, 4);
  assert.doesNotMatch(home, /href="(?:blue|grey)\.html"/);
  for (const legacy of ['blue.html', 'grey.html']) assert.match(read(legacy), /url=light\.html/);
});

test('every calculator loads the shared number picker and numeric entries opt in', () => {
  const monPages = ['mon-power-midspan.html', 'mon-power-retension.html'];
  for (const page of [...pages, ...monPages]) {
    assert.match(read(page), /href="number-picker\.css\?v=\d+"/);
    assert.match(read(page), /src="number-picker\.js\?v=\d+(?:-\d+)?"/);
  }
  for (const file of [...pages, ...monPages, 'feet-inches-app.js', 'mon-power-midspan-app.js']) {
    for (const [input] of read(file).matchAll(/<(?:input|textarea)\b[^>]*>/g)) {
      if (/inputmode=|type="number"|id="rsInput"/.test(input)) {
        assert.match(input, /data-number-picker=/, `Missing picker in ${file}: ${input}`);
      }
    }
  }
  assert.match(read('mon-power-retension-app.js'), /input\.dataset\.numberPicker = unit === "feet" \? "height" : "whole-inches"/);
});
