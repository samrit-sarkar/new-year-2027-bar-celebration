import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import CelebrationCanvas from "./components/CelebrationCanvas";
import { GyroscopeController } from "./engine/gyroscope";

function BarButton({
  bars,
  label,
  active,
  onClick,
}: {
  bars: number;
  label: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`bar-button ${active ? "active" : ""}`}
      aria-label={label}
      onClick={onClick}
    >
      {Array.from({ length: bars }, (_, index) => (
        <motion.span
          key={index}
          initial={{ height: 8, opacity: 0.35 }}
          animate={{ height: 10 + (index % 3) * 4, opacity: active ? 1 : 0.72 }}
          whileHover={{ height: 28, opacity: 1 }}
          whileTap={{ height: 36, scaleX: 1.8 }}
          transition={{ duration: 0.24, delay: index * 0.015 }}
        >
          |
        </motion.span>
      ))}
    </button>
  );
}

export default function App() {
  const gyro = useMemo(() => new GyroscopeController(), []);
  const [scene, setScene] = useState(0);
  const [sound, setSound] = useState(false);
  const [gyroEnabled, setGyroEnabled] = useState(false);
  const trackRef = useRef<HTMLAudioElement | null>(null);
  const countdownStartedRef = useRef(performance.now());
  const fadeFrameRef = useRef<number | null>(null);
  const beatRef = useRef(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const beatFrameRef = useRef<number | null>(null);
  const mediaSourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const beatDataRef = useRef<Uint8Array<ArrayBuffer> | null>(null);

  const updateBeat = () => {
    const analyser = analyserRef.current;
    if (!analyser) return;
    if (!beatDataRef.current) {
      beatDataRef.current = new Uint8Array(analyser.frequencyBinCount);
    }
    const data = beatDataRef.current;
    analyser.getByteFrequencyData(data);
    let bass = 0;
    const bands = Math.min(12, data.length);
    for (let i = 0; i < bands; i += 1) bass += data[i];
    bass /= bands * 255;
    beatRef.current += ((bass - 0.22) * 1.8 - beatRef.current) * 0.18;
    beatRef.current = Math.max(0, Math.min(1, beatRef.current));
    beatFrameRef.current = requestAnimationFrame(updateBeat);
  };

  const connectAnalyser = () => {
    const track = trackRef.current;
    if (!track || mediaSourceRef.current) return;
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.72;
    const source = context.createMediaElementSource(track);
    source.connect(analyser);
    analyser.connect(context.destination);
    audioContextRef.current = context;
    analyserRef.current = analyser;
    beatDataRef.current = new Uint8Array(analyser.frequencyBinCount);
    void context.resume();
    if (beatFrameRef.current !== null) cancelAnimationFrame(beatFrameRef.current);
    beatFrameRef.current = requestAnimationFrame(updateBeat);
    mediaSourceRef.current = source;
  };

  const startTrackFade = () => {
    if (fadeFrameRef.current !== null) cancelAnimationFrame(fadeFrameRef.current);
    const updateVolume = () => {
      const track = trackRef.current;
      if (!track) return;
      const elapsed = performance.now() - countdownStartedRef.current;
      const progress = Math.min(1, elapsed / 3300);
      track.volume = 0.02 + progress * 0.98;
      if (progress < 1) {
        fadeFrameRef.current = requestAnimationFrame(updateVolume);
      } else {
        track.volume = 1;
        fadeFrameRef.current = null;
      }
    };
    fadeFrameRef.current = requestAnimationFrame(updateVolume);
  };

  const startTrack = async () => {
    if (!trackRef.current) {
      const track = new Audio("/right-round.mp3");
      track.loop = true;
      track.preload = "auto";
      track.volume = 0.02;
      trackRef.current = track;
    }
    try {
      await trackRef.current.play();
      connectAnalyser();
      setSound(true);
      startTrackFade();
    } catch {
      setSound(false);
    }
  };

  const enableSound = () => {
    if (!sound) {
      void startTrack();
    } else if (trackRef.current) {
      trackRef.current.pause();
      setSound(false);
    }
  };

  useEffect(() => {
    const unlockAudio = () => {
      if (!trackRef.current) void startTrack();
    };
    window.addEventListener("pointerdown", unlockAudio, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlockAudio);
      trackRef.current?.pause();
      if (fadeFrameRef.current !== null) cancelAnimationFrame(fadeFrameRef.current);
      if (beatFrameRef.current !== null) cancelAnimationFrame(beatFrameRef.current);
      void audioContextRef.current?.close();
    };
  }, []);

  const enableGyro = async () => {
    const enabled = await gyro.enable();
    setGyroEnabled(enabled);
  };

  return (
    <main className="experience">
      <AnimatePresence mode="wait">
        <motion.div
          key={scene}
          className="scene-shell"
          initial={{ opacity: 0, filter: "blur(12px)" }}
          animate={{ opacity: 1, filter: "blur(0px)" }}
          exit={{ opacity: 0, filter: "blur(12px)" }}
          transition={{ duration: 0.8 }}
        >
          <CelebrationCanvas scene={scene} gyro={gyro} beatRef={beatRef} />
        </motion.div>
      </AnimatePresence>

      <nav className="scene-controls" aria-label="||||||||||||">
        <BarButton bars={3} label="||||" active={scene === 0} onClick={() => setScene(0)} />
        <BarButton bars={5} label="|||||" active={scene === 1} onClick={() => setScene(1)} />
        <BarButton bars={7} label="|||||||" active={scene === 2} onClick={() => setScene(2)} />
      </nav>

      <div className="utility-controls">
        <BarButton bars={sound ? 2 : 1} label="|||||" active={sound} onClick={enableSound} />
        <BarButton bars={gyroEnabled ? 4 : 2} label="||||||" active={gyroEnabled} onClick={enableGyro} />
      </div>
    </main>
  );
}
