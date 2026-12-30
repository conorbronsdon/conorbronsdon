// Renders data/profile.json into four SVGs: light and dark, desktop and mobile.
// No dependencies. Run: node scripts/render-profile.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const data = JSON.parse(readFileSync(new URL('data/profile.json', root), 'utf8'));
// An SVG shown through <img> can't load outside files, so the font travels inside it.
const figtree = readFileSync(new URL('assets/profile/fonts/figtree.woff2', root)).toString('base64');
const fonts = `@font-face{font-family:F;font-weight:300 900;src:url(data:font/woff2;base64,${figtree}) format("woff2")}`;

// Chain of Thought brand colors, from the show site's stylesheet.
const themes = {
	light: { paper: '#fbf6ef', panel: '#f3e9df', ink: '#1f0c0f', soft: '#4a3436', faint: '#6b5557', line: '#e6d6ca', accent: '#a8202f' },
	dark: { paper: '#160609', panel: '#1f0a0e', ink: '#f7ece4', soft: '#d9c3b9', faint: '#a8918a', line: '#3a1c21', accent: '#ff9a8b' },
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const n = (v) => (v == null ? '–' : v.toLocaleString('en-US'));
const day = (iso, year) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC', ...(year && { year: 'numeric' }) });
const text = (x, y, s, size, fill, { w = 500, a = 'start' } = {}) =>
	`<text x="${x}" y="${y}" font-size="${size}" font-weight="${w}" fill="${fill}" text-anchor="${a}">${esc(s)}</text>`;
const rule = (x1, x2, y, c) => `<path d="M${x1} ${y}H${x2}" stroke="${c.line}"/>`;

// The picture: a voice recording that turns into a chain of linked thoughts.
function wave(x, y, w, h) {
	const count = Math.floor(w * 0.56 / 11);
	let out = '';
	for (let i = 0; i < count; i++) {
		const t = i / (count - 1);
		const size = Math.max(6, h * (0.22 + 0.78 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.61))) * Math.sin(Math.PI * (0.12 + 0.8 * t)));
		out += `<rect x="${(x + i * 11).toFixed(1)}" y="${(y - size / 2).toFixed(1)}" width="5" height="${size.toFixed(1)}" rx="2.5" fill="#ffd84d" opacity="${(0.35 + 0.65 * t).toFixed(2)}"/>`;
	}
	const sx = x + count * 11 + 6;
	const nodes = [[0, 0], [0.24, -0.3], [0.3, 0.27], [0.56, -0.08], [0.8, -0.38], [0.84, 0.2], [1, -0.06]]
		.map(([a, b]) => [sx + a * (x + w - sx), y + b * h]);
	const links = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 5], [4, 6], [5, 6]];
	out += links.map(([a, b]) => `<path d="M${nodes[a].map((v) => v.toFixed(1))}L${nodes[b].map((v) => v.toFixed(1))}" stroke="#fff7ee" stroke-opacity=".55" stroke-width="2"/>`).join('');
	out += nodes.map(([a, b], i) => `<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="${[7, 6, 6, 10, 6, 6, 8][i]}" fill="${i % 3 ? '#fff7ee' : '#ffd84d'}"/>`).join('');
	return out;
}

// Zero-based so the slope isn't exaggerated; x positions follow real dates.
function chart(x, y, w, h, c) {
	const pts = data.stars.history.map(([d, v]) => [Date.parse(d), v]);
	const [t0, t1] = [pts[0][0], pts.at(-1)[0]];
	const max = Math.max(...pts.map((p) => p[1]));
	const xy = pts.map(([t, v]) => [x + ((t - t0) / (t1 - t0)) * w, y + h - (v / max) * h].map((q) => q.toFixed(1)));
	const [ex, ey] = xy.at(-1);
	return `<path d="M${xy.join('L')}L${x + w} ${y + h}L${x} ${y + h}Z" fill="url(#area)"/><path d="M${xy.join('L')}" fill="none" stroke="${c.accent}" stroke-width="3" stroke-linejoin="round"/>
	<path d="M${x} ${y + h}H${x + w}" stroke="${c.line}"/><circle cx="${ex}" cy="${ey}" r="6" fill="${c.accent}" stroke="${c.paper}" stroke-width="3"/>`
		+ text(x, y + h + 24, `${day(data.stars.history[0][0])} · ${n(data.stars.history[0][1])}`, 15, c.faint)
		+ text(x + w, y + h + 24, `${day(data.asOf)} · ${n(data.stars.total)}`, 15, c.faint, { a: 'end' });
}

const prior = data.stars.history.findLast(([d]) => Date.parse(data.asOf) - Date.parse(d) >= 28 * 864e5);
const gain = `+${n(data.stars.total - prior[1])} since ${day(prior[0])}`;

function desktop(c) {
	const s = data.show;
	const rows = data.tools.map((t, i) => {
		const y = 638 + i * 62;
		return rule(44, 700, y - 34, c) + text(44, y - 4, t.name, 19, c.ink, { w: 700 }) + text(44, y + 18, t.does, 15, c.faint)
			+ text(570, y + 6, n(t.stars), 19, c.ink, { w: 700, a: 'end' }) + text(700, y + 6, n(t.npm), 19, c.ink, { w: 700, a: 'end' });
	}).join('');
	const facts = [[n(s.guests), 'Guests'], [n(s.companies), 'Companies'], [s.youtube, 'YouTube subscribers'], [s.newsletter, 'Newsletter subscribers']];
	return [1120, 942, `<rect width="1120" height="250" fill="url(#stage)"/>`
		+ text(44, 104, data.name, 60, '#fff7ee', { w: 900 }) + data.tagline.map((l, i) => text(44, 152 + i * 32, l, 24, '#f6dccf')).join('')
		+ wave(600, 126, 470, 150)
		+ text(44, 304, `GitHub stars across ${data.stars.repos} repositories`, 19, c.soft) + text(44, 372, n(data.stars.total), 66, c.ink, { w: 900 })
		+ text(238, 370, gain, 19, c.accent, { w: 700 }) + chart(44, 396, 656, 100, c)
		+ text(44, 582, 'Tools people use', 26, c.ink, { w: 900 }) + text(570, 582, 'Stars', 15, c.faint, { a: 'end' }) + text(700, 582, 'npm, 30 days', 15, c.faint, { a: 'end' }) + rows
		+ `<rect x="748" y="284" width="328" height="622" rx="14" fill="${c.panel}"/>`
		+ text(776, 326, 'Chain of Thought', 22, c.ink, { w: 900 }) + text(776, 396, n(s.episodes), 66, c.accent, { w: 900 }) + text(864, 394, 'episodes', 19, c.soft)
		+ facts.map(([v, l], i) => rule(776, 1048, 424 + i * 46, c) + text(776, 454 + i * 46, l, 16, c.soft) + text(1048, 454 + i * 46, v, 19, c.ink, { w: 700, a: 'end' })).join('')
		+ text(776, 660, 'Code merged into', 22, c.ink, { w: 900 })
		+ data.mergedInto.map((m, i) => text(776, 694 + i * 30, m, 17, c.soft)).join('')
		+ text(776, 882, `As of ${day(data.asOf, true)}`, 14, c.faint)];
}

function mobile(c) {
	const s = data.show;
	const rows = data.tools.map((t, i) => {
		const y = 548 + i * 82;
		const meta = [t.stars ? `${n(t.stars)} stars` : '', t.npm ? `${n(t.npm)} npm downloads` : ''].filter(Boolean).join(' · ');
		return rule(20, 400, y - 28, c) + text(20, y, t.name, 18, c.ink, { w: 700 }) + text(20, y + 21, t.does, 15, c.faint) + text(20, y + 42, meta, 15, c.accent, { w: 700 });
	}).join('');
	const facts = [[n(s.episodes), 'episodes'], [n(s.guests), 'guests'], [n(s.companies), 'companies']];
	return [420, 1266, `<rect width="420" height="240" fill="url(#stage)"/>`
		+ text(20, 58, data.name, 42, '#fff7ee', { w: 900 }) + data.tagline.map((l, i) => text(20, 92 + i * 25, l, 19, '#f6dccf')).join('') + wave(20, 184, 372, 76)
		+ text(20, 278, `GitHub stars across ${data.stars.repos} repositories`, 16, c.soft) + text(20, 330, n(data.stars.total), 52, c.ink, { w: 900 })
		+ text(174, 328, gain, 17, c.accent, { w: 700 }) + chart(20, 350, 372, 74, c)
		+ text(20, 498, 'Tools people use', 23, c.ink, { w: 900 }) + rows
		+ `<rect x="12" y="936" width="396" height="152" rx="14" fill="${c.panel}"/>` + text(28, 972, 'Chain of Thought', 20, c.ink, { w: 900 })
		+ facts.map(([v, l], i) => text(28 + i * 126, 1018, v, 34, c.accent, { w: 900 }) + text(28 + i * 126, 1040, l, 15, c.soft)).join('')
		+ text(28, 1070, `${s.youtube} on YouTube · ${s.newsletter} newsletter`, 15, c.soft)
		+ text(20, 1130, 'Code merged into', 20, c.ink, { w: 900 })
		+ data.mergedInto.map((m, i) => text(20 + (i % 2) * 190, 1160 + Math.floor(i / 2) * 27, m, 16, c.soft)).join('')
		+ text(20, 1248, `As of ${day(data.asOf, true)}`, 14, c.faint)];
}

for (const [theme, c] of Object.entries(themes)) for (const [size, draw] of Object.entries({ desktop, mobile })) {
	const [w, h, body] = draw(c);
	writeFileSync(new URL(`assets/profile/${size}-${theme}.svg`, root), `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="t" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<title id="t">${esc(data.name)}: open-source tools and the Chain of Thought podcast, as of ${day(data.asOf, true)}</title>
<style>${fonts}text{font-family:F,system-ui,sans-serif;font-variant-numeric:tabular-nums}</style>
<defs><radialGradient id="stage" cx=".3" cy=".3" r=".9"><stop stop-color="#a8202f"/><stop offset=".52" stop-color="#5e0f1d"/><stop offset="1" stop-color="#2a0612"/></radialGradient>
<linearGradient id="area" x2="0" y2="1"><stop stop-color="${c.accent}" stop-opacity=".28"/><stop offset="1" stop-color="${c.accent}" stop-opacity=".03"/></linearGradient>
<clipPath id="card"><rect width="${w}" height="${h}" rx="16"/></clipPath></defs>
<g clip-path="url(#card)"><rect width="${w}" height="${h}" fill="${c.paper}"/>${body}</g></svg>\n`);
}
