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

const GATE_GLYPHS: Record<string, string[]> = {
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  "C": ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  "L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  "I": ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  "K": ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  "O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  "Y": ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  "G": ["01111", "10000", "10000", "10011", "10001", "10001", "01110"],
  "D": ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  "B": ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  "H": ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
};

function GateGlyphCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const drawLine = (text: string, top: number, scale: number) => {
      const gap = scale * 1.25;
      let x = 0;
      const lengths = [...text].map((letter) => {
        if (letter === " ") return scale * 3;
        const pattern = GATE_GLYPHS[letter];
        return pattern ? pattern[0].length * scale : 5 * scale;
      });
      const total = lengths.reduce((sum, length) => sum + length, 0) + (text.length - 1) * gap;
      x = (canvas.width - total) / 2;
      ctx.fillStyle = "#ffd666";
      ctx.shadowColor = "#ff5db1";
      ctx.shadowBlur = 8;
      for (const letter of text) {
        const pattern = GATE_GLYPHS[letter] ?? GATE_GLYPHS[" "];
        for (let row = 0; row < 7; row += 1) {
          for (let col = 0; col < 5; col += 1) {
            if (pattern[row][col] === "1") {
              ctx.fillRect(x + col * scale, top + row * scale, Math.max(1.2, scale * 0.72), Math.max(2, scale * 0.92));
            }
          }
        }
        x += (pattern[0].length + 1.25) * scale;
      }
    };

    canvas.width = 360;
    canvas.height = 82;
    const scale = canvas.width < 360 ? 3 : 3.2;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawLine("CLICK TO", 4, scale);
    drawLine("SAY GOODBYE", 27, scale * 0.72);
    drawLine("TO 2026", 49, scale * 0.9);
  }, []);

  return <canvas ref={canvasRef} className="gate-glyph-canvas" aria-label="|||| ||||| ||||| 2026" />;
}

export default function App() {
  const gyro = useMemo(() => new GyroscopeController(), []);
  const [scene, setScene] = useState(0);
  const [started, setStarted] = useState(false);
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
      track.autoplay = true;
      track.preload = "auto";
      track.volume = 0.02;
      track.setAttribute("playsinline", "true");
      track.setAttribute("webkit-playsinline", "true");
      trackRef.current = track;
    }
    try {
      trackRef.current.load();
      await trackRef.current.play();
      setSound(true);
      startTrackFade();
    } catch {
      const retry = () => {
        if (!trackRef.current) return;
        void trackRef.current.play().then(() => {
          setSound(true);
          startTrackFade();
        }).catch(() => setSound(false));
        window.removeEventListener("pointerup", retry);
        window.removeEventListener("touchend", retry);
      };
      window.addEventListener("pointerup", retry, { once: true });
      window.addEventListener("touchend", retry, { once: true });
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
    countdownStartedRef.current = performance.now();
    return () => {
      trackRef.current?.pause();
      if (fadeFrameRef.current !== null) cancelAnimationFrame(fadeFrameRef.current);
    };
  }, []);

  const beginExperience = () => {
    countdownStartedRef.current = performance.now();
    setStarted(true);
    void startTrack();
    void gyro.enable().then((enabled) => setGyroEnabled(enabled));
  };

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
          <CelebrationCanvas scene={scene} gyro={gyro} started={started} />
        </motion.div>
      </AnimatePresence>

      {!started && (
        <button type="button" className="opening-gate" onClick={beginExperience} aria-label="|||| ||||| ||||| 2026">
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ scale: 1.035 }}
            whileTap={{ scale: 0.96 }}
            transition={{ duration: 0.7 }}
          >
            <GateGlyphCanvas />
          </motion.div>
        </button>
      )}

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
