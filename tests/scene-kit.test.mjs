import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';
import {DomUtils, parseDocument} from 'htmlparser2';

test('The Scene Kit uses only the dedicated one-time checkout and ships no private download', async () => {
  const folder = new URL('../scenes/', import.meta.url);
  const page = parseDocument(await readFile(new URL('index.html', folder), 'utf8'));
  const forms = DomUtils.findAll(node => node.name === 'form', page.children);
  assert.equal(forms.length, 2);
  for (const form of forms) {
    assert.equal(form.attribs.method, 'post');
    assert.equal(form.attribs.action, 'https://three-mountaintops-engine.onrender.com/api/understudy/scene-kit/checkout');
    assert.match(DomUtils.textContent(form), /[$]25/);
    assert.equal(DomUtils.findAll(n => n.attribs?.name, form.children).length, 0);
  }
  for (const f of await readdir(folder)) assert.ok(f === 'index.html' || f.endsWith('.webp'));
});
