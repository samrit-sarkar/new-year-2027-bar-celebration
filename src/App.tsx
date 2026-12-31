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
          <CelebrationCanvas scene={scene} gyro={gyro} />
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
