/**
 * @module app/sound-player
 * Responsibility: play the sounds of data/sounds for the events of a step (0142) and keep the sound of near
 *   water, the wind and what else is always heard at their level (0173, 0179, 0210).
 * Owns state: the audio context, decoded files, running loops, volumes and whether sound is off (never GameState).
 * Public API: findSounds(events, cues) -> string[], createSoundPlayer({ data, createContext, loadFile, logger, muted?, volumes? }) ->
 *   { unlock(), handleEvents(events), setLevels(levels), setMuted(muted), isMuted(), setVolumes(volumes) }
 * Depends on: core/sound-event
 *
 * Sound is decoration: any failure is logged once and the game goes on silently.
 */
import { SOUND_GROUP } from "../core/sound-event.js";

const LOOP_FADE_SECONDS = 0.3;
const NOISE_SECONDS = 2;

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
 *   logger: object, muted?: boolean, volumes?: object, preview?: boolean }} options volumes: master and one per SOUND_GROUP,
 *   0 to 1; preview: play the recordings that are still being made, where there is one.
 */
export function createSoundPlayer({ data, createContext, loadFile, logger, muted = false, volumes = {}, preview = false }) {
  let audio = null;
  let broken = false;
  let refused = false;
  const buffers = new Map();
  // Recordings still to be made, already named in the log.
  const missing = new Set();
  // Every sound runs through the gain of its group and then the master, for the volume settings.
  let master = null;
  const groups = {};
  let noise = null;
  // Loop id -> { gain, level }.
  const loops = new Map();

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
    // Whatever still runs, such as the water, must not play on without control.
    try {
      master?.disconnect();
    } catch (failure) {
      // Then nothing was connected.
      logger.debug("sound.disconnect.failed", { message: String(failure?.message ?? failure) });
    }
  }

  /** Tried again at every press, so it is logged only once. */
  function noteRefused(error) {
    if (!refused) logger.warn("sound.resume.refused", { message: String(error?.message ?? error) });
    refused = true;
  }

  /** Browsers allow sound only after the player clicked or pressed something: call it from such a handler. */
  function unlock() {
    guard(() => {
      if (!audio) {
        audio = createContext();
        master = audio.createGain();
        master.connect(audio.destination);
        for (const group of Object.values(SOUND_GROUP)) {
          groups[group] = audio.createGain();
          groups[group].connect(master);
        }
        applyVolumes();
      }
      if (audio.state === "suspended") audio.resume()?.catch?.(noteRefused);
    });
  }

  function handleEvents(events) {
    // A sleeping context would keep every sound and play them together once it wakes.
    if (muted || !audio || audio.state !== "running") return;
    guard(() => {
      for (const id of findSounds(events, data.soundCues)) play(data.sounds[id]);
    });
  }

  function play(sound) {
    if (preview && sound.recording) playRecording(sound);
    else if (sound.file) playFile(sound);
    else playTones(sound.tones);
  }

  function playTones(tones) {
    const now = audio.currentTime;
    let start = now;
    for (const { from, to, seconds, wave, volume, at } of tones) {
      if (at !== undefined) start = now + at;
      const { source, frequency, output } = wave === "noise" ? createNoise() : createTone(wave);
      const gain = audio.createGain();
      frequency.setValueAtTime(from, start);
      frequency.exponentialRampToValueAtTime(to, start + seconds);
      // Fades out, so the end does not click.
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
      output.connect(gain).connect(groups[SOUND_GROUP.EFFECTS]);
      source.start(start);
      source.stop(start + seconds);
      start += seconds;
    }
  }

  function createTone(wave) {
    const source = audio.createOscillator();
    source.type = wave;
    return { source, frequency: source.frequency, output: source };
  }

  /** Air or water: a fixed rush of random values, narrowed to the wanted pitch. */
  function createNoise() {
    if (!noise) {
      noise = audio.createBuffer(1, audio.sampleRate * NOISE_SECONDS, audio.sampleRate);
      const values = noise.getChannelData(0);
      let seed = 1;
      for (let i = 0; i < values.length; i += 1) {
        seed = (seed * 16807) % 2147483647;
        values[i] = (seed / 2147483647) * 2 - 1;
      }
    }
    const source = audio.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = audio.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 0.8;
    source.connect(filter);
    return { source, frequency: filter.frequency, output: filter };
  }

  function load(file) {
    if (!buffers.has(file)) buffers.set(file, loadFile(file).then((bytes) => audio.decodeAudioData(bytes)));
    return buffers.get(file);
  }

  /** @param {object} levels Loop id -> 0 (silent) to 1. Call it whenever they may have changed. */
  function setLevels(levels) {
    if (!audio) return;
    guard(() => {
      for (const [id, wanted] of Object.entries(levels)) {
        const level = muted ? 0 : wanted;
        const loop = loops.get(id);
        if (!loop && level === 0) continue;
        const running = loop ?? startLoop(data.soundLoops[id]);
        // Small changes are not heard; silence always is.
        if (Math.abs(level - running.level) < 0.02 && (level > 0 || running.level === 0)) continue;
        running.level = level;
        running.gain.gain.setTargetAtTime(level * data.soundLoops[id].volume, audio.currentTime, LOOP_FADE_SECONDS);
      }
    });
  }

  function startLoop(sound) {
    const gain = audio.createGain();
    gain.gain.value = 0;
    gain.connect(groups[SOUND_GROUP.AMBIENCE]);
    const loop = { gain, level: 0 };
    loops.set(sound.id, loop);
    if (sound.file) {
      load(sound.file).then((buffer) => {
        const source = audio.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(gain);
        source.start();
      }).catch(giveUp);
    } else if (sound.chirps) {
      for (const chirp of sound.chirps) startChirps(chirp, gain);
    } else {
      const { source, frequency, output } = createNoise();
      frequency.value = sound.pitch;
      output.connect(sound.swell ? createSwell(sound.swell, gain) : gain);
      source.start();
    }
    return loop;
  }

  /** @returns {GainNode} What goes through it rises and falls on its way to the output. */
  function createSwell({ seconds, depth }, output) {
    const swell = audio.createGain();
    const amount = audio.createGain();
    const wave = audio.createOscillator();
    wave.frequency.value = 1 / seconds;
    amount.gain.value = depth;
    wave.connect(amount).connect(swell.gain);
    wave.start();
    swell.connect(output);
    return swell;
  }

  /** One insect, or a drop and its echo: a few short notes, then nothing until it starts again. */
  function startChirps({ pitch, rate, count, every, fade = 1 }, output) {
    const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * every), audio.sampleRate);
    const values = buffer.getChannelData(0);
    const sounding = Math.min(values.length, Math.floor((audio.sampleRate * count) / rate));
    for (let i = 0; i < sounding; i += 1) {
      const time = i / audio.sampleRate;
      values[i] = Math.sin(2 * Math.PI * pitch * time) * Math.sin(Math.PI * rate * time) ** 2 * fade ** Math.floor(rate * time);
    }
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(output);
    source.start();
  }

  /** While there is no recording yet, the tones go on standing in for it. */
  function playRecording({ id, recording, tones }) {
    startFile(recording).catch((error) => {
      if (!missing.has(id)) logger.warn("sound.recording.missing", { soundId: id, file: recording.file, message: String(error?.message ?? error) });
      missing.add(id);
      guard(() => playTones(tones));
    });
  }

  function playFile(sound) {
    startFile(sound).catch(giveUp);
  }

  /** Loaded at its first use, so the first time may be silent for a moment. */
  function startFile({ file, volume }) {
    return load(file).then((buffer) => {
      const source = audio.createBufferSource();
      const gain = audio.createGain();
      source.buffer = buffer;
      gain.gain.value = volume;
      source.connect(gain).connect(groups[SOUND_GROUP.EFFECTS]);
      source.start();
    });
  }

  /** @param {object} value master and one per SOUND_GROUP, 0 to 1. */
  function setVolumes(value) {
    volumes = value;
    if (audio && !broken) applyVolumes();
  }

  function applyVolumes() {
    master.gain.value = volumes.master ?? 1;
    for (const [group, gain] of Object.entries(groups)) gain.gain.value = volumes[group] ?? 1;
  }

  return Object.freeze({ unlock, handleEvents, setLevels, setMuted: (value) => { muted = value; }, isMuted: () => muted, setVolumes });
}
