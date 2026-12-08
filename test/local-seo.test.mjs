import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('public pages use the current Michigan phone and location', async () => {
  const pages = await Promise.all([
    read('index.html'),
    read('service-area/index.html'),
    read('seo-ai-search/index.html'),
  ]);
  const publicCopy = pages.join('\n');

  assert.match(publicCopy, /Clinton Township/);
  assert.match(publicCopy, /\+1-586-400-2943|\+15864002943/);
  assert.doesNotMatch(publicCopy, /423[- )]208[- ]9982/);
  assert.doesNotMatch(publicCopy, /Ringgold|Chattanooga/i);
});

test('retired Georgia campaign URLs permanently redirect to current pages', async () => {
  const redirects = await read('_redirects');

  assert.match(redirects, /^\/ai-lead-capture\/\* \/customer-management-admin-automation\/ 301!$/m);
  assert.match(redirects, /^\/ai-search-visibility\/\* \/seo-ai-search\/ 301!$/m);
  assert.doesNotMatch(redirects, /^\/about\/\* \/ 301!$/m);
  assert.match(await read('about/index.html'), /About SnapFlow Solutions/);
  assert.match(redirects, /^\/chattanooga\/\* \/service-area\/ 301!$/m);
  assert.match(redirects, /^\/ringgold\/\* \/service-area\/ 301!$/m);
});

test('national service scope preserves the real Michigan business location', async () => {
  const home = await read('index.html');
  const serviceArea = await read('service-area/index.html');

  assert.match(home, /"@id": "https:\/\/snapflowsolutions\.com\/#business"/);
  assert.match(home, /"addressLocality": "Clinton Township"/);
  assert.match(home, /"@type": "Country", "name": "United States"/);
  assert.match(serviceArea, /Better systems for service businesses nationwide/);
  assert.doesNotMatch(serviceArea, /Growth systems for Metro Detroit|across Macomb and Oakland/);
  assert.doesNotMatch(home, /where we&rsquo;re most useful/);
});

test('current SEO and service-area pages retain distinct routes and positioning', async () => {
  const seo = await read('seo-ai-search/index.html');
  const area = await read('service-area/index.html');
  assert.match(seo, /Local SEO &amp; AI Search/);
  assert.match(seo, /rel="canonical" href="https:\/\/snapflowsolutions\.com\/seo-ai-search\/"/);
  assert.match(area, /Better systems for service businesses nationwide/);
  assert.match(area, /rel="canonical" href="https:\/\/snapflowsolutions\.com\/service-area\/"/);
});
