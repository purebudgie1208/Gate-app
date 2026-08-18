import { useState, useEffect } from 'react';

const GATE_EXAM_DATE = new Date('2027-02-06T00:00:00');

const Countdown = () => {
  const [time, setTime] = useState({ days: 0, weeks: 0, months: 0 });

  useEffect(() => {
    const calc = () => {
      const now = new Date();
      const diff = GATE_EXAM_DATE.getTime() - now.getTime();
      if (diff <= 0) {
        setTime({ days: 0, weeks: 0, months: 0 });
        return;
      }
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const weeks = Math.floor(days / 7);
      const months =
        (GATE_EXAM_DATE.getFullYear() - now.getFullYear()) * 12 +
        (GATE_EXAM_DATE.getMonth() - now.getMonth());
      setTime({ days, weeks, months });
    };
    calc();
    const id = setInterval(calc, 60_000);
    return () => clearInterval(id);
  }, []);

  return (
    <div
      className="text-left lg:text-right"
      aria-label={`Time until GATE 2027: ${time.days} days, ${time.weeks} weeks, approximately ${time.months} months`}
    >
      <p className="text-xs font-semibold tracking-widest text-gray-500 uppercase mb-1">
        Time Until GATE 2027
      </p>
      <div className="flex gap-3 sm:gap-4 justify-start lg:justify-end" aria-hidden="true">
        <div className="text-center">
          <p className="text-2xl sm:text-3xl font-bold font-mono text-green-400 leading-none">
            {time.days}
          </p>
          <p className="text-xs text-gray-500 tracking-wider mt-0.5">DAYS</p>
        </div>
        <div className="text-center">
          <p className="text-2xl sm:text-3xl font-bold font-mono text-green-400 leading-none">
            {time.weeks}
          </p>
          <p className="text-xs text-gray-500 tracking-wider mt-0.5">WEEKS</p>
        </div>
        <div className="text-center">
          <p className="text-2xl sm:text-3xl font-bold font-mono text-green-400 leading-none">
            ~{time.months}
          </p>
          <p className="text-xs text-gray-500 tracking-wider mt-0.5">MONTHS</p>
        </div>
      </div>
    </div>
  );
};

export default Countdown;
