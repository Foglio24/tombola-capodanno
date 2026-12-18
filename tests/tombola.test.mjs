// Test senza dipendenze: node --test tests/tombola.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const script = html.match(/<script>\n\{([\s\S]*)\}\n<\/script>/)[1];

// Estrae le funzioni pure dalla pagina e le valuta in isolamento.
function extract(name) {
  const start = script.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, `${name} non trovata`);
  let depth = 0;
  for (let i = script.indexOf('{', start); i < script.length; i++) {
    if (script[i] === '{') depth++;
    if (script[i] === '}' && --depth === 0) return script.slice(start, i + 1);
  }
  throw new Error(`${name} non chiusa`);
}
const { genCard, level, sanitizeState, normalize } = new Function(
  `${extract('shuffle')}\n${extract('genCard')}\n${extract('level')}\n${extract('sanitizeState')}\n${extract('normalize')}\nreturn {genCard, level, sanitizeState, normalize};`
)();

test('le cartelle sono valide: 15 numeri, 5 per riga, decine giuste', () => {
  for (let i = 0; i < 5000; i++) {
    const c = genCard();
    assert.equal(c.length, 27);
    assert.equal(c.filter(Boolean).length, 15);
    assert.equal(new Set(c.filter(Boolean)).size, 15);
    for (let r = 0; r < 3; r++) assert.equal(c.slice(r * 9, r * 9 + 9).filter(Boolean).length, 5);
    for (let col = 0; col < 9; col++) {
      const vals = [0, 1, 2].map(r => c[r * 9 + col]).filter(Boolean);
      const lo = col ? col * 10 : 1, hi = col === 8 ? 90 : col * 10 + 9;
      assert.ok(vals.every(n => n >= lo && n <= hi));
      assert.deepEqual(vals, [...vals].sort((a, b) => a - b));
    }
  }
});

test('level riconosce ambo, cinquina e tombola', () => {
  const c = genCard();
  const row = c.slice(0, 9).filter(Boolean);
  assert.equal(level(c, new Set(row.slice(0, 2))), 0);
  assert.equal(level(c, new Set(row)), 3);
  assert.equal(level(c, new Set(c.filter(Boolean))), 4);
  assert.equal(level(c, new Set()), -1);
});

test('la risposta della sfida non arriva ai telefoni prima di essere mostrata', () => {
  const g = { ch: { lv: 0, q: 'Domanda?', a: 'Segreta', show: false } };
  assert.equal(sanitizeState(g).ch.a, '');
  assert.equal(g.ch.a, 'Segreta'); // lo stato del presentatore resta intatto
  g.ch.show = true;
  assert.equal(sanitizeState(g).ch.a, 'Segreta');
});

test('normalize scarta numeri estratti non validi e sfide rotte', () => {
  const g = normalize({ drawn: [5, 5, 0, 91, '7', 'x'], ch: { lv: 9 }, pen: 'boh' });
  assert.deepEqual(g.drawn, [5, 7]);
  assert.equal(g.ch, null);
  assert.equal(g.pen, 'sorsi');
});
