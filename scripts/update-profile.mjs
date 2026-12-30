// Refreshes data/profile.json from public sources. Run: node scripts/update-profile.mjs
// GitHub must answer, or nothing is written. If npm, the podcast feed or the show
// dashboard is down, its last good numbers stay and the run logs a warning.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const USER = 'conorbronsdon';
const API = 'https://api.github.com';
const FEED = 'https://feeds.transistor.fm/chain-of-thought';
const DASHBOARD = 'https://dashboard.chainofthought.show/data.json';
const DAY = 864e5;
const isoDay = (value) => new Date(value).toISOString().slice(0, 10);

/** Adds today's count, replacing an earlier one from the same day. Older points thin to one a week. */
export function addPoint(history, date, value) {
	const past = history.filter(([d]) => d < date);
	const recent = isoDay(Date.parse(date) - 35 * DAY);
	const kept = past.filter(([d], i) => i === 0 || d >= recent || Math.floor(Date.parse(d) / (7 * DAY)) !== Math.floor(Date.parse(past[i - 1][0]) / (7 * DAY)));
	return [...kept, [date, value]];
}

/** Publish days in the feed, one per episode. */
export function episodeDays(xml) {
	return [...xml.matchAll(/<item[\s>][\s\S]*?<\/item>/g)].flatMap(([item]) => {
		const kind = item.match(/<itunes:episodeType>\s*(\w+)/)?.[1] ?? 'full';
		const date = Date.parse(item.match(/<pubDate>([^<]+)</)?.[1] ?? '');
		return kind === 'full' && Number.isFinite(date) ? [isoDay(date)] : [];
	}).sort();
}

export async function refresh(old, { fetcher = fetch, token = '', today = isoDay(Date.now()), warn = console.warn } = {}) {
	const get = async (url, headers = {}) => {
		const res = await fetcher(url, { headers, signal: AbortSignal.timeout(20_000) });
		if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
		return res;
	};
	const github = async (path) => (await get(API + path, { accept: 'application/vnd.github+json', ...(token && { authorization: `Bearer ${token}` }) })).json();
	const optional = async (name, work) => {
		try { await work(); } catch (error) { warn(`::warning::${name} not refreshed, keeping the last numbers. ${error.message}`); }
	};
	const data = structuredClone(old);

	const repos = [];
	for (let page = 1, batch; page === 1 || batch.length === 100; page++) {
		batch = await github(`/users/${USER}/repos?per_page=100&type=owner&page=${page}`);
		if (!Array.isArray(batch)) throw new Error('GitHub returned an unexpected repository list');
		repos.push(...batch);
	}
	const own = repos.filter((r) => !r.fork); // forks are other people's projects
	const stars = new Map(own.map((r) => [r.name, r.stargazers_count]));
	const total = own.reduce((sum, r) => sum + r.stargazers_count, 0);
	if (!Number.isInteger(total) || total < old.stars.total * 0.9) throw new Error(`Star total looks wrong: ${total} against ${old.stars.total}`);
	const starsOf = (name) => {
		if (!stars.has(name)) throw new Error(`${name} is not among the public repositories. Renamed?`);
		return stars.get(name);
	};

	const merges = [];
	for (let page = 1, found; page === 1 || merges.length < found.total_count; page++) {
		const query = encodeURIComponent(`author:${USER} is:pr is:merged is:public -user:${USER} -user:Chain-of-Thought-Media merged:>=${isoDay(Date.parse(today) - 365 * DAY)}`);
		found = await github(`/search/issues?q=${query}&per_page=100&page=${page}`);
		if (!found.items?.length || found.incomplete_results) throw new Error('GitHub returned an incomplete pull request list');
		merges.push(...found.items.map((pr) => pr.pull_request.merged_at.slice(0, 10)));
	}

	data.asOf = today;
	data.stars = { total, repos: own.length, history: addPoint(old.stars.history, today, total) };
	for (const tool of data.tools) {
		tool.stars = starsOf(tool.name);
		tool.history = addPoint(tool.history, today, tool.stars);
	}
	for (const project of data.projects) project.stars = starsOf(project.name);
	data.projects.sort((a, b) => b.stars - a.stars);
	data.timeline.merges = merges.sort();
	data.timeline.repos = own
		.filter((r) => r.stargazers_count > 0 && !r.archived && !r.name.startsWith('.') && r.name !== USER && !data.hideRepos.includes(r.name))
		.map((r) => ({ name: r.name, created: r.created_at.slice(0, 10), stars: r.stargazers_count }))
		.sort((a, b) => a.created.localeCompare(b.created) || a.name.localeCompare(b.name));

	await Promise.all([
		...data.tools.filter((t) => t.package).map((tool) => optional(`npm ${tool.package}`, async () => {
			const { downloads } = await (await get(`https://api.npmjs.org/downloads/point/last-month/${tool.package}`)).json();
			// npm reports 0 while it recounts.
			if (!Number.isInteger(downloads) || downloads <= 0) throw new Error(`Unexpected count: ${downloads}`);
			tool.npm = downloads;
		})),
		optional('Podcast feed', async () => {
			const days = episodeDays(await (await get(FEED)).text());
			if (days.length < old.show.episodes) throw new Error(`Feed lists ${days.length} episodes, expected at least ${old.show.episodes}`);
			data.timeline.episodes = days;
			data.show.episodes = days.length;
		}),
		optional('Show dashboard', async () => {
			const d = await (await get(DASHBOARD)).json();
			if (![d.youtube_subscribers, d.newsletter_subscribers].every((v) => Number.isInteger(v) && v >= 100)) throw new Error('Unexpected audience numbers');
			data.show.youtube = d.youtube_subscribers.toLocaleString('en-US');
			data.show.newsletter = `${(Math.floor(d.newsletter_subscribers / 100) * 100).toLocaleString('en-US')}+`;
		}),
	]);
	return data;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
	const path = new URL('../data/profile.json', import.meta.url);
	const old = JSON.parse(readFileSync(path, 'utf8'));
	const data = await refresh(old, { token: process.env.GH_TOKEN });
	writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
	console.log(`${data.stars.total} stars across ${data.stars.repos} repositories, ${data.show.episodes} episodes, ${data.timeline.merges.length} merged pull requests`);
}
