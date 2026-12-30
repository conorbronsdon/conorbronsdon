import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { addPoint, episodeDays, refresh } from './update-profile.mjs';

const old = JSON.parse(readFileSync(new URL('../data/profile.json', import.meta.url), 'utf8'));
const today = '2099-01-02';
const named = [...new Set([...old.tools, ...old.projects].map((t) => t.name))];
const repos = named.map((name, i) => ({ name, stargazers_count: i ? 5 : old.stars.total, created_at: '2026-03-06T00:00:00Z', archived: false, fork: false }));
const fork = { name: 'someone-elses-project', stargazers_count: 900, created_at: '2026-03-06T00:00:00Z', archived: false, fork: true };
const item = (type, date) => `<item><pubDate>${date}</pubDate><itunes:episodeType>${type}</itunes:episodeType></item>`;
const feed = item('trailer', 'Tue, 01 Oct 2024 00:00:00 +0000') + item('full', 'Wed, 16 Dec 2026 10:15:36 -0800').repeat(old.show.episodes + 1);
const answer = (overrides = {}) => async (url) => {
	const body = Object.entries({
		'/repos?': [...repos, fork],
		'/search/': { total_count: 1, incomplete_results: false, items: [{ pull_request: { merged_at: '2098-12-31T09:00:00Z' } }] },
		'npmjs': { downloads: 1234 },
		'transistor': feed,
		'dashboard': { youtube_subscribers: 4210, newsletter_subscribers: 1599 },
		...overrides,
	}).find(([part]) => url.includes(part))[1];
	return body === null ? { ok: false, status: 503 } : { ok: true, json: async () => body, text: async () => body };
};

test('reads every source', async () => {
	const data = await refresh(old, { fetcher: answer(), today });
	assert.equal(data.asOf, today);
	assert.equal(data.stars.total, old.stars.total + 5 * (repos.length - 1));
	assert.equal(data.stars.repos, repos.length, 'forks are not counted');
	assert.ok(!data.timeline.repos.some((r) => r.name === fork.name));
	assert.deepEqual(data.stars.history.at(-1), [today, data.stars.total]);
	assert.equal(data.tools.find((t) => t.package).npm, 1234);
	assert.equal(data.show.episodes, old.show.episodes + 1);
	assert.equal(data.show.newsletter, '1,500+');
	assert.deepEqual(data.timeline.merges, ['2098-12-31']);
});

test('keeps the last numbers when an optional source is down, and says so', async () => {
	const warnings = [];
	const data = await refresh(old, { fetcher: answer({ npmjs: null, transistor: null, dashboard: { youtube_subscribers: 0 } }), today, warn: (w) => warnings.push(w) });
	assert.deepEqual(data.show, old.show);
	assert.deepEqual(data.tools.map((t) => t.npm), old.tools.map((t) => t.npm));
	assert.equal(warnings.length, 2 + old.tools.filter((t) => t.package).length);
});

test('stops when GitHub fails, drops stars or loses a listed project', async () => {
	await assert.rejects(refresh(old, { fetcher: answer({ '/repos?': null }), today }));
	await assert.rejects(refresh(old, { fetcher: answer({ '/repos?': [{ ...repos[0], stargazers_count: 3 }] }), today }), /looks wrong/);
	await assert.rejects(refresh(old, { fetcher: answer({ '/repos?': repos.slice(0, -1) }), today }), /Renamed/);
});

test('history has one point a day and thins with age', () => {
	assert.deepEqual(addPoint([['2026-01-01', 1], ['2026-01-02', 2]], '2026-01-02', 3), [['2026-01-01', 1], ['2026-01-02', 3]]);
	let history = [];
	for (let i = 0; i < 365; i++) history = addPoint(history, new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), i);
	assert.ok(history.length < 90 && history.length > 70, String(history.length));
	assert.deepEqual(history[0], ['2026-01-01', 0]);
});

test('counts full episodes only', () => assert.equal(episodeDays(feed).length, old.show.episodes + 1));
