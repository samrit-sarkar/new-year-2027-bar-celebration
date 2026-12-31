import { useMemo, useState } from "react";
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
  const audioContextRef = useMemo(() => ({ current: null as AudioContext | null }), []);

  const enableSound = () => {
    if (!sound) {
      const context = new AudioContext();
      audioContextRef.current = context;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = 82;
      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.12, context.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.28);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.3);
    }
    setSound((value) => !value);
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
