// Mountain ridgelines drawn as stacked audio waveforms: the show's sound turned
// into the Cascades. Pure function, no dependencies, same output every run.
const bump = (x, center, width) => Math.exp(-(((x - center) / width) ** 2));
const mix = (a, b, t) => `#${[1, 3, 5].map((i) => {
	const [p, q] = [a, b].map((c) => parseInt(c.slice(i, i + 2), 16));
	return Math.round(p + (q - p) * t).toString(16).padStart(2, '0');
}).join('')}`;

/**
 * @param {{ width: number, top: number, bottom: number, lines?: number, step?: number,
 *   peaks: [center: number, width: number, height: number][], stage?: [center: number, width: number],
 *   far: string, near: string, sky: string, ground: string }} o
 *   Peak and stage positions are fractions of the width. `stage` is kept flat.
 * @returns {string[]} one <path> per ridge, back to front
 */
export function ridges({ width, top, bottom, lines = 22, step = 7, peaks, stage, far, near, sky, ground }) {
	return Array.from({ length: lines }, (_, i) => {
		const depth = i / (lines - 1);
		const base = top + (bottom - top) * depth ** 1.15;
		const points = [];
		for (let px = 0; px <= width + step; px += step) {
			const x = px / width;
			const lift = peaks.reduce((sum, [c, w, h]) => sum + h * bump(x, c + (depth - 0.5) * 0.05, w * (0.75 + depth * 0.6)), 0) * (1 - depth) ** 0.9;
			// Speech-like texture, loudest on the slopes.
			const voice = Math.sin(x * 61 + i * 1.9) * 0.5 + Math.sin(x * 137 + i * 0.83) * 0.32 + Math.sin(x * 263 - i * 1.31) * 0.18;
			const swell = Math.sin(x * 9 + i * 0.42) * 5;
			const calm = stage ? 1 - 0.96 * bump(x, stage[0], stage[1]) ** 0.6 : 1;
			points.push(`${px} ${(base - (lift + voice * (2.5 + lift * 0.16) + swell) * calm).toFixed(1)}`);
		}
		const line = points.join('L');
		return `<path d="M${line}V${bottom + 60}H0Z" fill="${mix(sky, ground, depth)}"/><path d="M${line}" fill="none" stroke="${mix(far, near, depth)}" stroke-width="${(0.9 + depth * 0.9).toFixed(2)}" stroke-opacity="${(0.55 + depth * 0.4).toFixed(2)}"/>`;
	});
}

const person = (ink, arm) => `<g fill="none" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round"><path d="M-46 -45L-49 -26" stroke-width="13"/><path d="M-48 -23L-27 -24L-25 -4" stroke-width="7.5"/><path d="M-46 -23L-31 -21L-33 -4" stroke-width="7"/><path d="M-34 -2.5H-29M-25 -2.5H-20" stroke-width="4.5"/><path d="${arm}" stroke-width="4.6"/></g><path d="M-51.5 -61a8 8.6 0 1 1 15 4q-1 5-6 6h-5q-4-4-4-10Z" fill="${ink}"/>`;
const chair = (color) => `<path d="M-63 -40q-1-7 6-7q5 0 6 6l3 21h19q6 0 6 6v3q0 4-4 4h-29q-5 0-6-6ZM-54 -8l-3 8h3l4-8ZM-30 -8l2 8h3l-1-8Z" fill="${color}"/>`;

/** Host and guest in conversation, feet at (0, 0). The host's chair is the show's orange one. */
export function conversation({ ink, hostChair, guestChair }) {
	const mic = `<path d="M-8 0V-38L-25 -50" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/><path d="M-14 0H-2" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/><path d="M-24.5 -50L-30 -53.5" stroke="${ink}" stroke-width="5.5" stroke-linecap="round"/>`;
	return `${chair(hostChair)}${person(ink, 'M-44 -44L-35 -34L-26 -40')}${mic}<g transform="scale(-1 1)">${chair(guestChair)}${person(ink, 'M-44 -44L-39 -31L-29 -28')}${mic}</g>`;
}

/** One person building at a laptop, feet at (0, 0). */
export function builder({ ink, seat, screen }) {
	return `${chair(seat)}${person(ink, 'M-44 -44L-37 -33L-20 -34')}<path d="M-24 -29H16M-14 -29V0M10 -29V0" stroke="${ink}" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M-20 -31H-2L6 -48" fill="none" stroke="${screen}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
}
