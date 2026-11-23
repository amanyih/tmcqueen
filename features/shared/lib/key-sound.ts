let context: AudioContext | null = null;

/** A very short, soft tick for each keystroke (wrong keys sound lower). */
export function keyTick(correct = true) {
	try {
		context ??= new AudioContext();
		const osc = context.createOscillator();
		const gain = context.createGain();
		osc.type = "triangle";
		osc.frequency.value = correct ? 1400 : 380;
		const t = context.currentTime;
		gain.gain.setValueAtTime(0.0001, t);
		gain.gain.exponentialRampToValueAtTime(0.05, t + 0.004);
		gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
		osc.connect(gain).connect(context.destination);
		osc.start(t);
		osc.stop(t + 0.05);
	} catch {
		// no audio
	}
}
