/** How loud a voice has to be before we say that we hear it. A muted microphone gives 0. */
export const QUIET = 0.008;

/** Measures how loud the microphone is, ten times a second. It only looks: nothing is kept. */
export function watchLevel(stream: MediaStream, onLevel: (loudness: number) => void) {
  try {
    const context = new AudioContext();
    const meter = context.createAnalyser();
    context.createMediaStreamSource(stream).connect(meter);
    const wave = new Float32Array(meter.fftSize);
    const timer = setInterval(() => {
      if (context.state !== "running") return void context.resume();
      meter.getFloatTimeDomainData(wave);
      onLevel(Math.sqrt(wave.reduce((sum, x) => sum + x * x, 0) / wave.length));
    }, 100);
    return () => {
      clearInterval(timer);
      void context.close();
    };
  } catch {
    return () => {}; // no meter in this browser: the recording works without it
  }
}
