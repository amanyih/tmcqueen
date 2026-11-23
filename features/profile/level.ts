/** Level n needs n × 250 XP on top of the previous level. */
export function levelFromXp(xp: number) {
	let level = 1;
	let floor = 0;
	while (xp >= floor + level * 250) {
		floor += level * 250;
		level++;
	}
	const span = level * 250;
	return { level, into: xp - floor, span };
}
