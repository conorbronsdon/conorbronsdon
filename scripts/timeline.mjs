// Public work drawn as a video-editing timeline: podcast episodes, repositories
// and merged pull requests, an optional star curve, and the playhead on the latest date.
// Pure function, no dependencies. Every mark sits at its real date.
const DAY = 864e5;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/**
 * @param {{ width: number, height: number, left: number, right: number, days: number, asOf: string, size?: number, lanes?: number,
 *   stars?: [date: string, total: number][], episodes: string[], repos: { name: string, created: string, stars: number }[], merges: string[],
 *   colors: { panel: string, row: string, line: string, text: string, faint: string, playhead: string, stars?: string, onPlayhead: string,
 *     episodes: [string, string], repos: string[], onRepo: string, merges: string } }} o
 *   `left` and `right` bound the time axis; `right` is the playhead. Everything after it is empty track.
 */
export function timeline({ width, height, left, right, days, asOf, size = 15, lanes = 3, stars, episodes, repos, merges, colors: c }) {
	const now = Date.parse(asOf);
	const from = now - days * DAY;
	const at = (date) => left + ((Date.parse(date) - from) / (days * DAY)) * (right - left);
	const f = (v) => +v.toFixed(1);
	const label = (x, y, s, fill, extra = '') => `<text x="${f(x)}" y="${f(y)}" font-size="${size}" fill="${fill}"${extra}>${esc(s)}</text>`;
	const shown = (date) => Date.parse(date) >= from && Date.parse(date) <= now;

	const ruler = size * 2;
	const gap = 6;
	const space = height - ruler - gap * 4;
	const share = { ...(stars && { stars: 0.27 }), episodes: 0.19, repos: 0.37, merges: 0.17 };
	const total = Object.values(share).reduce((a, b) => a + b);
	const rows = Object.fromEntries(Object.entries(share).map(([key, part]) => [key, (space * part) / total]));
	const tops = {};
	let y = ruler;
	for (const [key, h] of Object.entries(rows)) { tops[key] = y; y += h + gap; }

	let out = `<rect width="${width}" height="${height}" fill="${c.panel}"/>`;
	for (const key of Object.keys(rows)) out += `<rect y="${f(tops[key])}" width="${width}" height="${f(rows[key])}" fill="${c.row}"/>`;

	// Months, in UTC so the picture does not depend on where it is drawn.
	const month = new Date(from);
	month.setUTCDate(1);
	for (month.setUTCMonth(month.getUTCMonth() + 1); month.getTime() < now; month.setUTCMonth(month.getUTCMonth() + 1)) {
		const x = at(month.toISOString().slice(0, 10));
		out += `<path d="M${f(x)} ${f(ruler * 0.35)}V${height}" stroke="${c.line}"/>`;
		if (right - x > size * 6) out += label(x + 7, ruler * 0.68, month.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }), c.faint);
	}

	// Stars, from zero. The value where the window opens is interpolated.
	if (stars) {
		const points = stars.filter(([d]) => shown(d));
		const before = stars.filter(([d]) => Date.parse(d) < from).at(-1);
		if (before && points.length) {
			const [d0, v0] = before, [d1, v1] = points[0];
			points.unshift([new Date(from).toISOString().slice(0, 10), v0 + (v1 - v0) * ((from - Date.parse(d0)) / (Date.parse(d1) - Date.parse(d0)))]);
		}
		const top = Math.max(...points.map((p) => p[1]));
		const base = tops.stars + rows.stars;
		const curve = points.map(([d, v]) => `${f(at(d))} ${f(base - (v / top) * (rows.stars - 8))}`).join('L');
		out += `<path d="M${curve}V${f(base)}H${f(at(points[0][0]))}Z" fill="${c.stars}" opacity=".24"/><path d="M${curve}" fill="none" stroke="${c.stars}" stroke-width="3" stroke-linejoin="round"/>`;
	}

	// One clip per episode, running until the next one was published.
	const dates = episodes.filter((d) => Date.parse(d) <= now).sort();
	dates.forEach((d, i) => {
		const end = i + 1 < dates.length ? at(dates[i + 1]) : right;
		const x = Math.max(at(d), left);
		if (end <= left + 3) return;
		const w = Math.max(end - x - 2.5, 1.5), mid = tops.episodes + rows.episodes / 2;
		out += `<rect x="${f(x)}" y="${f(tops.episodes + 3)}" width="${f(w)}" height="${f(rows.episodes - 6)}" rx="3" fill="${c.episodes[i % 2]}"/>`;
		let wave = '';
		for (let px = x + 4; px < x + w - 3; px += 4) {
			const loud = Math.abs(Math.sin(px * 0.37) * Math.sin(px * 0.083 + 1)) * 0.75 + 0.15;
			wave += `M${f(px)} ${f(mid - loud * rows.episodes * 0.32)}V${f(mid + loud * rows.episodes * 0.32)}`;
		}
		if (wave) out += `<path d="${wave}" stroke="${c.text}" stroke-opacity=".5" stroke-width="1.6"/>`;
	});

	// Repositories start on the day they were created. Most-starred ones claim a
	// track first; a name that would not fit before the next clip is left out.
	const lane = rows.repos / lanes;
	const placed = Array.from({ length: lanes }, () => []);
	const wide = (name) => name.length * size * 0.56 + 18;
	for (const repo of repos.filter((r) => shown(r.created)).sort((a, b) => b.stars - a.stars || a.created.localeCompare(b.created) || a.name.localeCompare(b.name))) {
		const x = at(repo.created), end = x + wide(repo.name);
		if (end > right) continue;
		const track = placed.find((clips) => clips.every((clip) => end < clip.x || x > clip.x + wide(clip.name)));
		track?.push({ x, name: repo.name });
	}
	placed.forEach((clips, row) => clips.sort((a, b) => a.x - b.x).forEach((clip, i) => {
		const w = (clips[i + 1]?.x ?? right) - clip.x - 3, ty = tops.repos + row * lane;
		out += `<rect x="${f(clip.x)}" y="${f(ty + 2)}" width="${f(w)}" height="${f(lane - 4)}" rx="4" fill="${c.repos[(i + row) % c.repos.length]}"/>` + label(clip.x + 9, ty + lane / 2 + size * 0.35, clip.name, c.onRepo, ' font-weight="700"');
	}));

	// Merged pull requests, one cut mark each; same-day merges stack.
	const perDay = {};
	for (const d of merges.filter(shown)) perDay[d] = (perDay[d] ?? 0) + 1;
	const most = Math.max(1, ...Object.values(perDay));
	const floor = tops.merges + rows.merges;
	out += `<path d="${Object.entries(perDay).map(([d, count]) => `M${f(at(d))} ${f(floor)}v${f(-(rows.merges - 4) * (0.35 + 0.65 * (count / most)))}`).join('')}" stroke="${c.merges}" stroke-width="${f(size * 0.27)}"/>`;

	// Track names in the gutter, then the playhead over everything.
	const roomy = left > size * 8;
	if (left) {
		out += `<rect width="${left - 4}" height="${height}" fill="${c.panel}"/>`;
		const names = { stars: 'Stars', episodes: 'Episodes', repos: 'Repos', merges: roomy ? 'Merged PRs' : 'Merges' };
		for (const key of Object.keys(rows)) {
			out += `<rect y="${f(tops[key])}" width="${left - 4}" height="${f(rows[key])}" fill="${c.row}"/>` + label(left - (roomy ? 18 : 12), tops[key] + rows[key] / 2 + size * 0.35, names[key], c.text, ' text-anchor="end" font-weight="500"');
		}
	}
	const day = new Date(now).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
	const flag = size * 4.2;
	return `${out}<path d="M${right} 0V${height}" stroke="${c.playhead}" stroke-width="3"/><path d="M${f(right - flag / 2)} 0h${f(flag)}v${f(size * 1.35)}l${f(-flag / 2)} ${f(size * 0.6)}l${f(-flag / 2)} ${f(-size * 0.6)}Z" fill="${c.playhead}"/>` + label(right, size * 1.12, day, c.onPlayhead, ' text-anchor="middle" font-weight="700"');
}
