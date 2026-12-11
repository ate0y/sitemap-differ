import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { diffSitemaps, extractLocUrls, parseSitemap } from '../src/sitemap.ts';
import { formatText, parseArgs } from '../src/smdiff.ts';

test('extractLocUrls decodes entities and drops duplicates', () => {
  const xml = `<urlset><url><loc>https://rpc-a.test/v1?a=1&amp;b=2</loc></url><url><loc> https://rpc-a.test/v1?a=1&amp;b=2 </loc></url><url><loc>https://rpc-b.test&#x2F;health</loc></url></urlset>`;
  assert.deepEqual(extractLocUrls(xml), [
    'https://rpc-a.test/v1?a=1&b=2',
    'https://rpc-b.test/health',
  ]);
});

test('diffSitemaps reports added, removed, and unchanged urls', () => {
  const oldXml = `<urlset><url><loc>https://rpc-a.test/v1</loc></url><url><loc>https://rpc-c.test/health</loc></url></urlset>`;
  const newXml = `<urlset><url><loc>https://rpc-b.test/v1</loc></url><url><loc>https://rpc-c.test/health</loc></url></urlset>`;
  assert.deepEqual(diffSitemaps(oldXml, newXml), {
    added: ['https://rpc-b.test/v1'],
    removed: ['https://rpc-a.test/v1'],
    unchanged: ['https://rpc-c.test/health'],
  });
});

test('diffSitemaps accepts sitemapindex documents', () => {
  const oldXml = `<sitemapindex><sitemap><loc>https://rpc-a.test/one.xml</loc></sitemap></sitemapindex>`;
  const newXml = `<sitemapindex><sitemap><loc>https://rpc-a.test/one.xml</loc></sitemap><sitemap><loc>https://rpc-a.test/two.xml</loc></sitemap></sitemapindex>`;
  assert.deepEqual(diffSitemaps(oldXml, newXml).added, ['https://rpc-a.test/two.xml']);
});

test('parseSitemap rejects non sitemap xml', () => {
  assert.throws(() => parseSitemap('<html></html>', 'old.xml'), /old\.xml does not look like a sitemap/);
});

test('parseArgs collects positional paths and flags', () => {
  assert.deepEqual(parseArgs(['--json', 'old.xml', '--fail-on-change', 'new.xml']), {
    oldPath: 'old.xml',
    newPath: 'new.xml',
    json: true,
    failOnChange: true,
    help: false,
  });
});

test('parseArgs rejects unknown flags', () => {
  assert.throws(() => parseArgs(['--nope']), /unknown option: --nope/);
});

test('formatText lists added and removed urls', () => {
  const text = formatText('old.xml', 'new.xml', {
    added: ['https://rpc-b.test/v1'],
    removed: ['https://rpc-a.test/v1'],
    unchanged: ['https://rpc-c.test/health'],
  });
  assert.match(text, /Added: 1/);
  assert.ok(text.includes('+ https://rpc-b.test/v1'));
  assert.ok(text.includes('- https://rpc-a.test/v1'));
  assert.match(text, /Unchanged: 1/);
});
