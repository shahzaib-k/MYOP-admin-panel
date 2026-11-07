// A short three-tone chime synthesized with the Web Audio API, so no audio
// asset has to ship. Browsers keep audio locked until the page has had a user
// gesture, so `unlockNotificationSound` is called on the admin's first
// click/keypress; after that the chime also plays while the tab is in the
// background. Before unlocking, this silently does nothing.
let audioContext: AudioContext | null = null;

const getAudioContext = (): AudioContext | null => {
  if (typeof window === "undefined") return null;
  if (audioContext) return audioContext;

  const AudioCtx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  audioContext = new AudioCtx();
  return audioContext;
};

export const unlockNotificationSound = (): void => {
  try {
    const ctx = getAudioContext();
    if (ctx?.state === "suspended") void ctx.resume();
  } catch {
    // audio unavailable
  }
};

export const playNotificationSound = (): void => {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === "suspended") void ctx.resume();

    const tones: Array<[frequency: number, offset: number]> = [
      [784, 0],
      [1046.5, 0.16],
      [1318.5, 0.32],
    ];

    tones.forEach(([frequency, offset]) => {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + offset;

      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.35, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.4);

      oscillator.connect(gain).connect(ctx.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.42);
    });
  } catch {
    // audio unavailable — the popup is the primary signal
  }
};
