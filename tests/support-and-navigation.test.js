'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const navigationPages = [
  'admin-login.html', 'blog.html', 'companies.html', 'contact.html',
  'donate.html', 'join.html', 'members.html', 'refer.html', 'sponsorships.html'
];

function read(filename) {
  return fs.readFileSync(path.join(root, filename), 'utf8');
}

test('home is a static page with the original mark, founder links and all eight actions', () => {
  const html = read('index.html');
  assert.doesNotMatch(html, /<script\b|wood-|skip-intro|data-logo-mosaic|href="\/about"/i);
  assert.match(html, /<img src="\/assets\/silicon-hills-mark\.svg"/);
  assert.match(html, /<img src="\/assets\/founders\.webp"/);
  assert.equal((html.match(/href="https:\/\/www\.linkedin\.com\/in\//g) || []).length, 3);
  const links = [...html.matchAll(/<nav\b[^>]*>([\s\S]*?)<\/nav>/g)]
    .flatMap(nav => [...nav[1].matchAll(/href="([^"]+)"/g)].map(match => match[1]));
  assert.deepEqual(links.sort(), [
    '/blog', '/donate', '/sponsorships', 'mailto:contact@siliconhillsproject.com',
    'https://forms.gle/cpnMY6kZ5T8prHWN9', '/refer', '/members', '/companies'
  ].sort());
});

test('legacy entry points lead directly to the home page', () => {
  const { redirects } = JSON.parse(read('vercel.json'));
  for (const path of ['/about', '/mission', '/get-involved']) {
    for (const source of [path, path + '.html']) {
      const rule = redirects.find(entry => entry.source === source);
      assert.equal(rule?.destination, '/', source);
    }
  }
});

test('supporting pages link straight home and keep the shared navigation order', () => {
  const expected = [
    'Donate', 'Sponsor', 'Contact', 'Blog',
    'Apply', 'Refer a Member', 'Member Directory', 'Company Directory'
  ];

  for (const filename of navigationPages) {
    assert.match(read(filename), /<a [^>]*href="\/"/, filename);
    const navigation = read(filename).match(/<nav class="action-nav"[\s\S]*?<\/nav>/)?.[0];
    assert.ok(navigation, `${filename} should contain the shared action navigation`);
    const labels = [...navigation.matchAll(/<a[^>]*>([^<]+)/g)].map(match => match[1].trim());
    assert.deepEqual(labels, expected, `${filename} should use the shared action order`);
  }
});

test('donate page exposes both Support the House options as direct cards', () => {
  const html = read('donate.html');
  const amazon = 'https://www.amazon.com/hz/wishlist/ls/GEQI6NKXU2G/ref=hz_ls_biz_ex';
  const mealTrain = 'https://www.mealtrain.com/trains/427358';

  assert.match(html, /<h2 class="simple-title" id="house-support-title">Support the House<\/h2>/);
  for (const url of [amazon, mealTrain]) {
    assert.equal(html.split(`href="${url}"`).length - 1, 1, `${url} should have a direct link`);
  }
  assert.doesNotMatch(html, /<iframe/);
  assert.equal((html.match(/class="house-support__card"/g) || []).length, 2);
});
