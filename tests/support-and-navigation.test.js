'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const navigationPages = [
  'admin-login.html', 'blog.html', 'companies.html', 'contact.html',
  'donate.html', 'join.html', 'members.html', 'refer.html', 'sponsorships.html',
  'letter.html', 'member-access-agreement/v3.2.html', 'notes/_template.html', 'notes/index.html'
];

function read(filename) {
  return fs.readFileSync(path.join(root, filename), 'utf8');
}

function navigation(html) {
  return [...html.matchAll(/<nav\b[^>]*>([\s\S]*?)<\/nav>/g)]
    .flatMap(nav => [...nav[1].matchAll(/href="([^"]+)"[^>]*>([^<]+)/g)]
      .map(match => [match[1], match[2].trim()]));
}

test('home is a static page with the copper mark, founder links and all eight actions', () => {
  const html = read('index.html');
  assert.doesNotMatch(html, /<script\b|wood-|skip-intro|data-logo-mosaic|href="\/about"/i);
  assert.doesNotMatch(html, /Google sign-in required/i);
  assert.match(html, /<img class="mark" src="\/assets\/sh-copper\.webp"/);
  assert.match(html, /<p class="closing">We are where the best in Texas collide to change the world\.<\/p>/);
  assert.doesNotMatch(html, /noindex/);
  assert.equal((html.match(/href="https:\/\/www\.linkedin\.com\/in\//g) || []).length, 3);
  const links = navigation(html).map(([href]) => href);
  assert.deepEqual(links.sort(), [
    '/blog', '/donate', '/sponsorships', 'mailto:contact@siliconhillsproject.com',
    'https://forms.gle/qGSskbXnfz6WxEwF8', '/refer', '/members', '/companies'
  ].sort());
});

test('both sponsorship calls to action open the 2027 Sponsor & Mentor form', () => {
  const html = read('sponsorships.html');
  const form = 'https://forms.gle/e3weCrAYXySxHbzZ9';
  for (const label of ['Get in touch', 'Partner with Summit House']) {
    assert.ok(html.includes(`href="${form}">${label}`), label);
  }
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

test('supporting pages link straight home and share navigation, styles and destinations', () => {
  const expected = navigation(read('index.html'));
  for (const filename of navigationPages) {
    const page = read(filename);
    assert.match(page, /<a class="brand" href="\/"/, filename);
    assert.doesNotMatch(page, /Google sign-in required/i, filename);
    assert.match(page, /href="\/styles\.css/, filename);
    assert.doesNotMatch(page, /fonts\.googleapis|page-transitions|wood-loader/, filename);
    assert.deepEqual(navigation(page), expected, filename);
  }
});

test('the v3.2 agreement matches the signup form and the original rendered text', () => {
  const { createHash } = require('node:crypto');
  const join = read('join.html');
  const agreement = read('member-access-agreement/v3.2.html');
  assert.match(join, /href="\/member-access-agreement\/v3\.2"/);
  const digest = join.match(/data-agreement-sha256="([a-f0-9]{64})"/)[1];
  assert.ok(agreement.includes(digest));
  const body = agreement.match(/<article id="agreement">([\s\S]*?)<\/article>/)[1];
  assert.equal(createHash('sha256').update(body).digest('hex'),
    'af8ec7163eced20c621e59c6abb818ab92fb3a335064b299333eb5d1e73c94cc');
});

test('donate page exposes both Support the House options as direct cards', () => {
  const html = read('donate.html');
  const amazon = 'https://www.amazon.com/hz/wishlist/ls/GEQI6NKXU2G';
  const mealTrain = 'https://www.mealtrain.com/trains/427358';

  assert.match(html, /<h2 class="simple-title" id="house-support-title">Support the House<\/h2>/);
  for (const url of [amazon, mealTrain]) {
    assert.equal(html.split(`href="${url}"`).length - 1, 1, `${url} should have a direct link`);
  }
  assert.doesNotMatch(html, /<iframe/);
  assert.equal((html.match(/class="house-support__card"/g) || []).length, 2);
});
