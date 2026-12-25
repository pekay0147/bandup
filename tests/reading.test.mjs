import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const text = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const bank = JSON.parse(text('reading-214.json'));

test('214 unique reading questions, usable excerpts, answers and highlights', () => {
  const ids = new Set();
  const books = new Set();
  const answers = new Set();
  for (const pack of bank) {
    books.add(pack.book);
    assert.ok(pack.questionPage && pack.keyPage && pack.title);
    for (const q of pack.questions) {
      const id = [pack.book, pack.test, pack.part, q.no].join('.');
      assert.ok(!ids.has(id), 'duplicate ' + id);
      ids.add(id);
      assert.ok(q.claim.trim() && q.why.trim() && q.pages.length && q.evidence.length, id);
      answers.add(q.answer);
      for (const phrase of q.evidence) {
        assert.ok(phrase.trim() && q.passage.some(line => line.includes(phrase)), id);
      }
    }
  }
  assert.equal(ids.size, 214);
  assert.deepEqual(books, new Set([13,14,15,16,17,18,19,20]));
  assert.deepEqual(answers, new Set(['True', 'False', 'Not Given']));
});

for (const [entry, script] of [
  ['u/eunsu-c7g3/index.html', 'lesson-app.js'],
  ['u/eunsu-c7g3/beta/index.html', 'beta/eunsu-app.js']
]) {
  test(entry + ' uses the shared reading bank and progress keys', () => {
    assert.ok(text(entry).includes('src="' + script + '?v='));
    const js = text(script);
    assert.match(js, /const READING_COUNT\s*=\s*214\b/);
    assert.match(js, /fetch\(["']reading-214\.json[?"']/);
    assert.match(js, /readingPractice\s*=\s*createReadingPractice\(\{\s*el,\s*store,\s*slug,/);
    assert.doesNotMatch(js, /bandup-reading-device|reading-free\.json|리딩 코드/);
    assert.ok(JSON.parse(text('data/students/eunsu-c7g3.json')).reading);
  });
}

test('the deployed app is built from the current source files', () => {
  const parts = readdirSync(new URL('../src/app/', import.meta.url))
    .filter(name => name.endsWith('.js')).sort();
  const source = parts.map(name => text('src/app/' + name)).join('');
  assert.ok(source === text('app.js'), 'Run python3 build_app.py');
});
