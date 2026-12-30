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
const { shuffle, genCard, level, sanitizeState, normalize } = new Function(
  `${extract('shuffle')}\n${extract('genCard')}\n${extract('level')}\n${extract('sanitizeState')}\n${extract('normalize')}\nreturn {shuffle, genCard, level, sanitizeState, normalize};`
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

test('i numeri escono sulle cartelle con la stessa frequenza', () => {
  const count = {};
  const tot = 20000;
  for (let i = 0; i < tot; i++) for (const n of genCard()) if (n) count[n] = (count[n] || 0) + 1;
  for (let col = 0; col < 9; col++) {
    const lo = col ? col * 10 : 1, hi = col === 8 ? 90 : col * 10 + 9;
    const vals = [];
    for (let n = lo; n <= hi; n++) vals.push(count[n]);
    const avg = vals.reduce((a, b) => a + b) / vals.length;
    assert.ok(vals.every(v => Math.abs(v - avg) < avg * 0.12), `colonna ${col}: ${vals}`);
  }
});

// Sfide: dalla banca dati fino a makeChallenge
const { makeChallenge, chKey, SB, TPL, gruppoDi, GRUPPI, daSpareggio } = new Function(
  script.slice(script.indexOf('const S=['), script.indexOf('const P=[["ambo"')) + '\nreturn {makeChallenge, chKey, SB, TPL, gruppoDi, GRUPPI, daSpareggio};'
)();

test('300 sfide per livello senza ripetizioni e senza testi rotti', () => {
  for (let lv = 0; lv < 5; lv++) for (let g = 0; g < 10; g++) {
    const used = [];
    for (let i = 0; i < 300; i++) {
      const c = makeChallenge(lv, used);
      assert.ok(c.t && c.q);
      assert.doesNotMatch(`${c.t} ${c.q} ${c.a}`, /undefined|NaN|\[object|\$\{/);
      assert.ok(c.q.length <= 260, c.q);
      assert.ok(!used.includes(chKey(c)), `livello ${lv}, ripetuta: ${c.q}`);
      used.push(chKey(c));
    }
  }
});

// Le sfide devono seguire la data del giorno in cui si gioca, non quella in cui sono state scritte
test('date, anno e periodo vengono dall\'orologio', () => {
  const src = script.slice(script.indexOf('const S=['), script.indexOf('const P=[["ambo"')) + '\nreturn makeChallenge;';
  const gg = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
  const mm = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  for (const [y, m, d, h] of [[2026, 11, 18, 11], [2026, 11, 31, 23], [2027, 0, 1, 1], [2027, 6, 15, 21], [2027, 11, 31, 22], [2028, 1, 29, 20]]) {
    const now = new Date(y, m, d, h);
    class Finta extends Date { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return +now; } }
    const make = new Function('Date', src)(Finta), anno = m === 11 ? y + 1 : y;
    let oggi = 0, cal = 0;
    for (let i = 0; i < 12000; i++) {
      const c = make(i % 5, []);
      assert.doesNotMatch(c.q, /[{}]|stasera|stanotte|undefined|NaN/);
      let x = /^Oggi è (\S+) (\S+) (\S+): che giorno della settimana (sarà tra)?\D*(\d+) giorni/.exec(c.q);
      if (x) {
        oggi++;
        assert.equal(`${x[1]} ${parseInt(x[2])} ${x[3]}`, `${gg[now.getDay()]} ${d} ${mm[m]}`);
        assert.equal(c.a, gg[new Date(y, m, d + (x[4] ? 1 : -1) * x[5], 12).getDay()], c.q);
      } else assert.doesNotMatch(c.q, /^Oggi/);
      if (c.t !== 'Calendario') continue;
      for (const a of c.q.match(/\b20\d\d\b/g) || []) { cal++; assert.equal(+a, anno); }
      const giorno = /(?:il |l')(\d+)°? (\S+) \d{4}/.exec(c.q);
      if (/^Nel calendario/.test(c.q)) assert.equal(c.a, gg[new Date(anno, mm.indexOf(giorno[2]), +giorno[1], 12).getDay()], c.q);
      if (/^Che numero ha/.test(c.q)) assert.equal(+c.a, Math.round((Date.UTC(anno, mm.indexOf(giorno[2]), +giorno[1]) - Date.UTC(anno, 0, 0)) / 864e5), c.q);
      x = /^Quanti giorni ha (\S+) /.exec(c.q);
      if (x) assert.equal(+c.a, new Date(anno, mm.indexOf(x[1]) + 1, 0).getDate());
    }
    assert.ok(oggi && cal);
  }
});

test('con pochi giocatori o senza telefono niente sfide impossibili', () => {
  for (let i = 0; i < 8000; i++) {
    const c = makeChallenge(i % 5, [], { n: 2, tel: false });
    assert.doesNotMatch(c.q, /Telefono senza fili|Mimo a catena|Tre persone del tavolo|segno zodiacale di 3|due vicini|Simone dice/);
    assert.doesNotMatch(c.q, /leggi solo tu|leggi solo|lo leggi/);
  }
});

test('gruppi spenti, spareggi e banca senza doppioni', () => {
  const tipi = new Set(SB.flat().map(b => b[0]));
  for (let i = 0; i < 4000; i++) TPL.forEach(t => i < 60 && tipi.add(t(i % 5)[0]));
  for (const t of tipi) assert.ok(gruppoDi(t), `tipo senza gruppo: ${t}`);
  const G = Object.keys(GRUPPI);
  for (const solo of G) for (let i = 0; i < 100; i++)
    assert.equal(gruppoDi(makeChallenge(i % 5, [], { off: G.filter(g => g !== solo) }).t), solo);
  for (let i = 0; i < 3000; i++) { const c = makeChallenge(i % 5, [], { duel: true }); assert.ok(daSpareggio(c) && c.a, c.q); }
  assert.equal(makeChallenge(0, [], { duel: true, off: G.filter(g => g !== 'Mimi') }).t, 'Spareggio');
  const viste = new Set();
  for (const b of SB.flat()) { assert.ok(!viste.has(b[1]), `doppione: ${b[1]}`); viste.add(b[1]); }
});

test('gli id dei telefoni non escono dal presentatore', () => {
  const out = JSON.stringify(sanitizeState({ tab: { segreto1: { name: 'Anna', p: 1, s: 1 } }, ch: { lv: 0, pid: 'segreto2', duel: [{ name: 'A', pid: 'segreto3' }, { name: 'B', pid: 'segreto4' }] } }));
  assert.doesNotMatch(out, /segreto/);
});

test('i messaggi si aprono solo con lo stesso codice, sullo stesso canale', async () => {
  const { chiavi, sigilla, apri } = new Function(
    script.slice(script.indexOf('async function chiavi('), script.indexOf('// Canale di un destinatario')) + '\nreturn {chiavi, sigilla, apri};'
  )();
  const a = await chiavi('ABCDEF'), b = await chiavi('ABCDEF'), altra = await chiavi('ABCDEG');
  assert.equal(a.root, b.root);
  assert.notEqual(a.root, altra.root);
  const chiuso = await sigilla(a.key, 'canale', 'Nonna Pina è qui');
  assert.equal(await apri(b.key, 'canale', chiuso), 'Nonna Pina è qui');
  assert.ok(!Buffer.from(chiuso).includes('Nonna'));
  await assert.rejects(apri(altra.key, 'canale', chiuso));
  await assert.rejects(apri(b.key, 'altro canale', chiuso));
});

test('le parole da leggere allo sfidato vanno a un altro telefono, mai al suo', () => {
  const players = { a: { pid: 'a', name: 'Anna' }, b: { pid: 'b', name: 'Bea' } };
  const lettore = new Function('players', `${extract('lettore')}\nreturn lettore`)(players);
  const ch = { t: 'Memoria', q: 'Memoria: il presentatore legge tre parole', a: 'Da leggere: x', pid: 'a' };
  for (let i = 0; i < 20; i++) assert.equal(lettore(ch).pid, 'b');
  assert.equal(lettore({ ...ch, t: 'Cultura', q: 'Capitale?' }), null);
  delete players.b; assert.equal(lettore({ ...ch }), null);
  assert.ok(!('let' in sanitizeState({ ch: { ...ch, let: 'b' }, tab: {} }).ch));
});

test('tombola normale: il tipo resta, valori strani tornano alle sfide, gli id dei vincitori non escono', () => {
  assert.equal(normalize({ mod: 'normale' }).mod, 'normale');
  assert.equal(normalize({ mod: 'boh' }).mod, 'sfide');
  assert.equal(normalize({}).mod, 'sfide');
  assert.equal(normalize({ vin: { lv: 9, names: [] } }).vin, null);
  const g = { ch: null, vin: { lv: 1, names: ['Anna'], pids: ['segreto'], n: 7 } };
  assert.deepEqual(sanitizeState(g).vin, { lv: 1, names: ['Anna'], n: 7 });
  assert.deepEqual(g.vin.pids, ['segreto']);
});
