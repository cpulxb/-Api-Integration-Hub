import { useEffect, useState } from "react";

export function useCountUp(target: number, duration = 1200, trigger = true) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!trigger || target === 0) return;
    let startTime: number | null = null;

    const step = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.floor(eased * target));
      if (progress < 1) requestAnimationFrame(step);
      else setValue(target);
    };

    const id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [target, duration, trigger]);

  return value;
}
