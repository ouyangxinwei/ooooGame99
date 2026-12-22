/**
 * @module app/sound-player
 * Responsibility: play the sounds of data/sounds for the rule events of a step (0142).
 * Owns state: the audio context, decoded files and whether sound is off (never GameState).
 * Public API: findSounds(events, cues) -> string[], createSoundPlayer({ data, createContext, loadFile, logger, muted? }) ->
 *   { unlock(), handleEvents(events), setMuted(muted), isMuted() }
 * Depends on: none
 *
 * Sound is decoration: any failure is logged once and the game goes on silently.
 */

/** The sounds of one step, each once, in cue order of the events. */
export function findSounds(events, cues) {
  const ids = new Set();
  for (const { type, context } of events) {
    const cue = cues.find(({ event, when = {} }) => event === type && Object.entries(when).every(([key, value]) => context[key] === value));
    if (cue) ids.add(cue.sound);
  }
  return [...ids];
}

/**
 * @param {{ data: object, createContext: () => AudioContext, loadFile: (file: string) => Promise<ArrayBuffer>,
 *   logger: object, muted?: boolean }} options
 */
export function createSoundPlayer({ data, createContext, loadFile, logger, muted = false, volume = 1 }) {
  let audio = null;
  let broken = false;
  const buffers = new Map();
  // Every sound runs through this one, for the volume setting.
  let output = null;

  function guard(run) {
    if (broken) return;
    try {
      run();
    } catch (error) {
      giveUp(error);
    }
  }

  function giveUp(error) {
    if (!broken) logger.warn("sound.failed", { message: String(error?.message ?? error) });
    broken = true;
  }

  /** Browsers allow sound only after the player clicked or pressed something: call it from such a handler. */
  function unlock() {
    guard(() => {
      if (!audio) {
        audio = createContext();
        output = audio.createGain();
        output.gain.value = volume;
        output.connect(audio.destination);
      }
      if (audio.state === "suspended") audio.resume()?.catch?.(() => {});
    });
  }

  function handleEvents(events) {
    if (muted || !audio) return;
    guard(() => {
      for (const id of findSounds(events, data.soundCues)) play(data.sounds[id]);
    });
  }

  function play(sound) {
    if (sound.file) playFile(sound);
    else playTones(sound.tones);
  }

  function playTones(tones) {
    let start = audio.currentTime;
    for (const { from, to, seconds, wave, volume } of tones) {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = wave;
      oscillator.frequency.setValueAtTime(from, start);
      oscillator.frequency.exponentialRampToValueAtTime(to, start + seconds);
      // Fades out, so the end does not click.
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
      oscillator.connect(gain).connect(output);
      oscillator.start(start);
      oscillator.stop(start + seconds);
      start += seconds;
    }
  }

  /** Loaded at its first use, so the first time may be silent for a moment. */
  function playFile({ file, volume }) {
    if (!buffers.has(file)) buffers.set(file, loadFile(file).then((bytes) => audio.decodeAudioData(bytes)));
    buffers.get(file).then((buffer) => {
      const source = audio.createBufferSource();
      const gain = audio.createGain();
      source.buffer = buffer;
      gain.gain.value = volume;
      source.connect(gain).connect(output);
      source.start();
    }).catch(giveUp);
  }

  /** @param {number} value 0 to 1. */
  function setVolume(value) {
    volume = value;
    if (output) output.gain.value = value;
  }

  return Object.freeze({ unlock, handleEvents, setMuted: (value) => { muted = value; }, isMuted: () => muted, setVolume });
}
