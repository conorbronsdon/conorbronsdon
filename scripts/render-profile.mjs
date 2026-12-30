// Renders data/profile.json into four SVGs (light and dark, desktop and mobile)
// and the project table in README.md.
// No dependencies. Run: node scripts/render-profile.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { conversation, ridges } from './ridges.mjs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root));
const data = JSON.parse(read('data/profile.json'));
// An SVG shown through <img> can't load outside files, so fonts and logos travel inside it.
const embed = (path) => `data:${path.endsWith('.svg') ? 'image/svg+xml' : 'image/png'};base64,${read(path).toString('base64')}`;
const font = `@font-face{font-family:F;font-weight:300 900;src:url(data:font/woff2;base64,${read('assets/profile/fonts/figtree.woff2').toString('base64')}) format("woff2")}`;

// Chain of Thought brand colors on GitHub's own page backgrounds.
const themes = {
	light: { paper: '#ffffff', ink: '#1f0c0f', soft: '#4a3436', faint: '#6b5557', line: '#eadfd8', accent: '#a8202f', up: '#1a7f4b', tile: '#fbf1ea', chip: null },
	dark: { paper: '#0d1117', ink: '#f7ece4', soft: '#d3c8c2', faint: '#a39a96', line: '#2b3038', accent: '#ffd84d', up: '#5fd39a', tile: '#1c2129', chip: '#fbf6ef' },
};
const stage = { ink: '#fff7ee', soft: '#f6dccf', yellow: '#ffd84d' };

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const n = (v) => v.toLocaleString('en-US');
const day = (iso, year) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC', ...(year && { year: 'numeric' }) });
const text = (x, y, s, size, fill, { w = 500, a = 'start', ls = 0 } = {}) =>
	`<text x="${x}" y="${y}" font-size="${size}" font-weight="${w}" fill="${fill}"${a === 'start' ? '' : ` text-anchor="${a}"`}${ls ? ` letter-spacing="${ls}"` : ''}>${esc(s)}</text>`;
const rule = (x1, x2, y, c) => `<path d="M${x1} ${y}H${x2}" stroke="${c.line}"/>`;
const image = (href, x, y, w, h) => `<image href="${href}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;

const icons = {
	pen: '<path d="M4 20l1.200-5L16 4.200a2 2 0 0 1 2.800 0l1 1a2 2 0 0 1 0 2.800L9 18.800ZM14 6.200l3.800 3.800"/>',
	mail: '<path d="M3.500 5.500h17v13h-17ZM3.500 6.500l8.500 7 8.500-7"/>',
	grid: '<path d="M4 4h6.500v6.500H4ZM13.500 4H20v6.500h-6.500ZM4 13.500h6.500V20H4ZM13.500 13.500H20V20h-6.500Z"/>',
	layers: '<path d="M12 3.500l8.500 4.500-8.500 4.500L3.500 8ZM3.500 12l8.500 4.500 8.500-4.500M3.500 16l8.500 4.500 8.500-4.500"/>',
	film: '<path d="M3.500 5h17v14h-17ZM10 9l5 3-5 3Z"/>',
};
const icon = (name, x, y, c) => `<rect x="${x}" y="${y}" width="40" height="40" rx="10" fill="${c.tile}"/><g transform="translate(${x + 8} ${y + 8})" fill="none" stroke="${c.accent}" stroke-width="1.800" stroke-linejoin="round" stroke-linecap="round">${icons[name]}</g>`;

// Points sit at their real dates. `zero` keeps the axis honest on the big chart;
// the small lines scale to their own range and only show shape.
function trace(history, x, y, w, h, zero) {
	const t0 = Date.parse(history[0][0]);
	const span = Date.parse(data.asOf) - t0;
	const values = history.map((p) => p[1]);
	const [lo, hi] = [zero ? 0 : Math.min(...values), Math.max(...values)];
	return history.map(([d, v]) => [x + ((Date.parse(d) - t0) / span) * w, y + h - ((v - lo) / (hi - lo)) * h].map((q) => +q.toFixed(1)));
}
const spark = (history, x, y, w, c) => {
	const pts = trace(history, x, y, w, 22);
	return `<path d="M${pts.join('L')}" fill="none" stroke="${c.accent}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${pts.at(-1)[0]}" cy="${pts.at(-1)[1]}" r="3" fill="${c.accent}"/>`;
};
function chart(x, y, w, h, c) {
	const { history, total } = data.stars;
	const pts = trace(history, x, y, w, h, true);
	const [ex, ey] = pts.at(-1);
	return [0, 0.5].map((t) => `<path d="M${x} ${y + h * t}H${x + w}" stroke="${c.line}" stroke-dasharray="3 5"/>`).join('') + rule(x, x + w, y + h, c)
		+ `<path d="M${pts.join('L')}V${y + h}H${x}Z" fill="url(#area)"/><path d="M${pts.join('L')}" fill="none" stroke="${c.accent}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`
		+ `<circle cx="${ex}" cy="${ey}" r="12" fill="${c.accent}" opacity=".2"/><circle cx="${ex}" cy="${ey}" r="5.500" fill="${c.accent}"/>`
		+ text(x, y + h + 24, `${day(history[0][0])} · ${n(history[0][1])}`, 15, c.faint) + text(x + w, y + h + 24, `${day(data.asOf)} · ${n(total)}`, 15, c.faint, { a: 'end' });
}

const prior = data.stars.history.findLast(([d]) => Date.parse(data.asOf) - Date.parse(d) >= 28 * 864e5);
// Episodes in each of the last nine quarters, oldest first.
const quarter = (iso) => +iso.slice(0, 4) * 4 + Math.floor((+iso.slice(5, 7) - 1) / 3);
const quarters = Array.from({ length: 9 }, (_, i) => data.show.published.filter((d) => quarter(d) === quarter(data.asOf) - 8 + i).length);
const gain = `+${n(data.stars.total - prior[1])}`;

// The scene: a low yellow moon, host and guest talking in front of it, waveform mountains around them.
function scene(w, h, c, { cx, cy, r, scale, floor, top, peaks, lines, veil }) {
	const at = cx / w;
	const rows = ridges({ width: w, top, bottom: h - 6, lines, peaks, stage: [at, (r * 1.15) / w], far: '#e2574f', near: stage.yellow, sky: '#7d1524', ground: '#1f040d' });
	const split = rows.findIndex((_, i) => top + (h - 6 - top) * (i / (rows.length - 1)) ** 1.15 >= floor);
	const edge = ridges({ width: w, top: h - 5, bottom: h - 4, lines: 2, peaks: [], far: stage.yellow, near: stage.yellow, sky: c.paper, ground: c.paper })[0].replace(/<path[^>]*fill="none"[^>]*>/, '');
	return `<rect width="${w}" height="${h + 20}" fill="url(#stage)"/>`
		+ `<circle cx="${cx}" cy="${cy}" r="${r * 2.1}" fill="url(#glow)"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#moon)"/>`
		+ rows.slice(0, split).join('') + `<g transform="translate(${cx} ${floor + 2}) scale(${scale})">${conversation({ ink: '#2a0612', hostChair: '#c8481d', guestChair: '#fff7ee' })}</g>` + rows.slice(split).join('') + (veil ? `<rect width="${w * 0.56}" height="${h}" fill="url(#veil)"/>` : '') + edge;
}
const stack = (x, y, size, step) => data.stack.map(([file, name], i) => image(embed(`assets/profile/stack/${file}`), x + i * step, y, size, size) + text(x + i * step + size / 2, y + size + 19, name, size > 40 ? 15 : 13, stage.soft, { a: 'middle' })).join('');

function logoCell(name, x, y, w, h, c) {
	const href = embed(`assets/profile/guests/${name}.svg`);
	const size = { databricks: 42, cisco: 34, mongodb: 32, deepmind: 24 }[name] ?? 26; // stacked and light marks need more height
	const pad = c.chip ? 10 : 4;
	return (c.chip ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="${c.chip}"/>` : '') + image(href, x + pad, y + (h - size) / 2, w - pad * 2, size);
}
const mark = ([file, name], x, y, c) => (c.chip ? `<rect x="${x - 26}" y="${y}" width="52" height="52" rx="13" fill="${c.chip}"/>` : '') + image(embed(`assets/profile/projects/${file}`), x - 19, y + 7, 38, 38) + text(x, y + 74, name, 15, c.soft, { a: 'middle' });

function showCard(x, y, w, h) {
	const s = data.show;
	const g = (h - 450) / 5; // spare height, shared between the card's sections
	const peak = Math.max(...quarters);
	const bw = (w - 56 - 8 * 6) / 9;
	const facts = [[n(s.guests), 'guests'], [n(s.companies), 'companies'], [s.youtube, 'on YouTube'], [s.newsletter, 'newsletter']];
	return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="url(#card)"/>` + image(embed('assets/profile/cot-logo.svg'), x + 28, y + 30, w - 56, (w - 56) * 0.1515)
		+ text(x + 26, y + 158 + g, n(s.episodes), 84, stage.yellow, { w: 900, ls: -2 }) + text(x + 136, y + 134 + g, 'episodes', 19, stage.ink, { w: 700 }) + text(x + 136, y + 156 + g, 'since Nov 2024', 15, stage.soft)
		+ quarters.map((v, i) => { const bh = (v / peak) * (58 + g * 1.4); return `<rect x="${(x + 28 + i * (bw + 6)).toFixed(1)}" y="${(y + 246 + g * 3 - bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="3" fill="${stage.yellow}" opacity="${i === 8 ? 1 : 0.5}"/>`; }).join('')
		+ text(x + 28, y + 272 + g * 3, 'Episodes each quarter', 14, stage.soft) + text(x + w - 28, y + 272 + g * 3, `${quarters.at(-1)} this quarter`, 14, stage.ink, { a: 'end', w: 700 })
		+ facts.map(([v, l], i) => { const [fx, fy] = [x + 28 + (i % 2) * (w / 2 - 14), y + 334 + g * 4 + Math.floor(i / 2) * (72 + g * 0.4)]; return text(fx, fy, v, 32, stage.ink, { w: 900, ls: -0.5 }) + text(fx, fy + 22, l, 15, stage.soft); }).join('');
}
const title = (x, y, size) => text(x, y, 'Conor', size, stage.ink, { w: 900, ls: -size / 40 }) + text(x, y + size * 0.96, 'Bronsdon', size, stage.ink, { w: 900, ls: -size / 40 });

function desktop(c) {
	const rows = data.tools.map((t, i) => {
		const y = 656 + i * 66;
		return rule(44, 700, y - 12, c) + icon(t.icon, 44, y, c) + text(100, y + 17, t.name, 19, c.ink, { w: 700 }) + text(100, y + 38, t.does, 15, c.faint)
			+ spark(t.history, 424, y + 10, 84, c) + text(596, y + 27, n(t.stars), 20, c.ink, { w: 700, a: 'end' }) + (t.npm ? text(700, y + 27, n(t.npm), 20, c.ink, { w: 700, a: 'end' }) : '');
	}).join('');
	return [1120, 1376, scene(1120, 418, c, { cx: 800, cy: 172, r: 112, scale: 1.3, floor: 236, top: 184, veil: true, lines: 27, peaks: [[0.51, 0.07, 96], [0.95, 0.09, 128]] })
		+ title(44, 98, 72) + data.tagline.map((l, i) => text(46, 208 + i * 30, l, 23, stage.soft)).join('') + stack(58, 272, 44, 80)
		+ '<g transform="translate(0 46)">' + text(44, 424, `GitHub stars across ${data.stars.repos} repositories`, 18, c.soft) + text(41, 494, n(data.stars.total), 78, c.ink, { w: 900, ls: -2 })
		+ text(262, 470, gain, 22, c.up, { w: 700 }) + text(262, 493, `since ${day(prior[0])}`, 16, c.faint) + chart(404, 418, 290, 80, c)
		+ text(44, 610, 'Tools people use', 28, c.ink, { w: 900, ls: -0.4 }) + text(596, 610, 'Stars', 15, c.faint, { a: 'end' }) + text(700, 610, 'npm, 30 days', 15, c.faint, { a: 'end' }) + rows
		+ showCard(748, 404, 328, 566) + rule(44, 1076, 1016, c)
		+ text(44, 1064, 'Guests from', 24, c.ink, { w: 900, ls: -0.3 }) + text(520, 1064, `and ${data.show.companies - data.guests.length} more`, 15, c.faint, { a: 'end' })
		+ data.guests.map((g, i) => logoCell(g, 44 + (i % 3) * 163, 1088 + Math.floor(i / 3) * 60, 150, 46, c)).join('')
		+ `<path d="M560 1044V1262" stroke="${c.line}"/>` + text(600, 1064, 'Code merged into', 24, c.ink, { w: 900, ls: -0.3 })
		+ data.mergedInto.map((m, i) => mark(m, 648 + (i % 4) * 126, 1084 + Math.floor(i / 4) * 94, c)).join('')
		+ text(44, 1306, data.handle, 16, c.accent, { w: 700 }) + text(1076, 1306, `As of ${day(data.asOf, true)}`, 15, c.faint, { a: 'end' }) + '</g>'];
}

function mobile(c) {
	const rows = data.tools.map((t, i) => {
		const y = 716 + i * 84;
		const meta = `${n(t.stars)} stars${t.npm ? ` · ${n(t.npm)} npm` : ''}`;
		return rule(20, 400, y - 12, c) + icon(t.icon, 20, y + 6, c) + text(74, y + 15, t.name, 18, c.ink, { w: 700 }) + text(74, y + 36, t.does, 15, c.faint) + text(74, y + 58, meta, 15, c.ink, { w: 700 }) + spark(t.history, 322, y + 42, 72, c);
	}).join('');
	return [420, 2284, scene(420, 520, c, { cx: 252, cy: 368, r: 82, scale: 0.9, floor: 408, top: 366, lines: 20, peaks: [[0.13, 0.13, 74], [0.96, 0.12, 96]] })
		+ title(20, 72, 62) + data.tagline.map((l, i) => text(21, 166 + i * 26, l, 20, stage.soft)).join('') + stack(28, 212, 34, 66)
		+ '<g transform="translate(0 80)">' + text(20, 486, `GitHub stars across ${data.stars.repos} repositories`, 17, c.soft) + text(18, 545, n(data.stars.total), 64, c.ink, { w: 900, ls: -1.5 }) + text(202, 524, gain, 19, c.up, { w: 700 }) + text(202, 545, `since ${day(prior[0])}`, 15, c.faint)
		+ chart(20, 566, 374, 58, c) + text(20, 688, 'Tools people use', 25, c.ink, { w: 900 }) + rows + showCard(16, 1148, 388, 450)
		+ text(20, 1640, 'Guests from', 24, c.ink, { w: 900 }) + text(400, 1640, `and ${data.show.companies - data.guests.length} more`, 15, c.faint, { a: 'end' })
		+ data.guests.map((g, i) => logoCell(g, 16 + (i % 3) * 131, 1662 + Math.floor(i / 3) * 58, 122, 46, c)).join('')
		+ rule(20, 400, 1858, c) + text(20, 1902, 'Code merged into', 24, c.ink, { w: 900 }) + data.mergedInto.map((m, i) => mark(m, 62 + (i % 4) * 99, 1926 + Math.floor(i / 4) * 100, c)).join('')
		+ text(20, 2176, data.handle, 16, c.accent, { w: 700 }) + text(400, 2176, `As of ${day(data.asOf, true)}`, 15, c.faint, { a: 'end' }) + '</g>'];
}

// The clickable list under the image. Stars come from the same data as the picture.
const table = ['| Project | What it does | Stars |', '| --- | --- | ---: |', ...data.projects.map((p) => `| [${p.name}](https://github.com/conorbronsdon/${p.name}) | ${p.does} | ${n(p.stars)} |`)].join('\n');
const readme = read('README.md').toString();
const markers = /(<!-- projects:start -->)[\s\S]*?(<!-- projects:end -->)/;
if (!markers.test(readme)) throw new Error('README.md is missing the projects markers');
writeFileSync(new URL('README.md', root), readme.replace(markers, (_, open, close) => `${open}\n${table}\n${close}`));

for (const [theme, c] of Object.entries(themes)) for (const [size, draw] of Object.entries({ desktop, mobile })) {
	const [w, h, body] = draw(c);
	writeFileSync(new URL(`assets/profile/${size}-${theme}.svg`, root), `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="t" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<title id="t">${esc(data.name)}: open-source tools and the Chain of Thought podcast, as of ${day(data.asOf, true)}</title>
<style>${font}text{font-family:F,system-ui,sans-serif;font-variant-numeric:tabular-nums}</style>
<defs><linearGradient id="stage" x2="0" y2="1"><stop stop-color="#2a0612"/><stop offset=".6" stop-color="#7d1524"/><stop offset="1" stop-color="#b52a35"/></linearGradient>
<linearGradient id="veil"><stop offset=".7" stop-color="#430917" stop-opacity=".9"/><stop offset="1" stop-color="#430917" stop-opacity="0"/></linearGradient>
<linearGradient id="card" x2=".6" y2="1"><stop stop-color="#8f1a29"/><stop offset=".55" stop-color="#5e0f1d"/><stop offset="1" stop-color="#2a0612"/></linearGradient>
<linearGradient id="moon" x2="0" y2="1"><stop stop-color="#ffe88f"/><stop offset=".6" stop-color="#ffd84d"/><stop offset="1" stop-color="#f59a3c"/></linearGradient>
<radialGradient id="glow"><stop offset=".4" stop-color="#ffb347" stop-opacity=".42"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
<linearGradient id="area" x2="0" y2="1"><stop stop-color="${c.accent}" stop-opacity=".3"/><stop offset="1" stop-color="${c.accent}" stop-opacity=".02"/></linearGradient>
<clipPath id="page"><rect width="${w}" height="${h}" rx="16"/></clipPath></defs>
<g clip-path="url(#page)"><rect width="${w}" height="${h}" fill="${c.paper}"/>${body}</g></svg>\n`);
}
