import { useEffect, useRef, useState } from "react";
import { advanceGameMinutes } from "../data/gameTime";
import type { GameTimeState } from "../types/game";

interface UseGameClockOptions {
  time: GameTimeState;
  paused: boolean;
  onTimeChange: (time: GameTimeState) => void;
}

export function useGameClock({ time, paused, onTimeChange }: UseGameClockOptions): void {
  const timeRef = useRef(time);
  const onTimeChangeRef = useRef(onTimeChange);
  const [visible, setVisible] = useState(() => !document.hidden);

  timeRef.current = time;
  onTimeChangeRef.current = onTimeChange;

  useEffect(() => {
    const updateVisibility = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", updateVisibility);
    return () => document.removeEventListener("visibilitychange", updateVisibility);
  }, []);

  useEffect(() => {
    if (paused || !visible || time.speed === "paused") return;

    const gameMinutesPerSecond = time.speed === "fast" ? 5 : 1;
    const intervalId = window.setInterval(() => {
      if (document.hidden) return;
      const nextTime = advanceGameMinutes(timeRef.current, gameMinutesPerSecond);
      timeRef.current = nextTime;
      onTimeChangeRef.current(nextTime);
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [paused, time.speed, visible]);
}
