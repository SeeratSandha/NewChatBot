// A real, navigable month calendar (any month/year) with a mood face on
// each day that had chat activity — powered by /api/analytics/calendar.
import { useState, useEffect } from "react";
import { getMoodCalendar } from "../api/session";
import { renderMoodFace } from "./moodFaces";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function MoodCalendar() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1); // 1-12
  const [dayData, setDayData] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getMoodCalendar(year, month)
      .then(data => {
        const map = {};
        (data?.days || []).forEach(d => { map[d.day] = d; });
        setDayData(map);
      })
      .finally(() => setLoading(false));
  }, [year, month]);

  const shiftMonth = (delta) => {
    let m = month + delta;
    let y = year;
    if (m < 1) { m = 12; y -= 1; }
    if (m > 12) { m = 1; y += 1; }
    setMonth(m);
    setYear(y);
  };
  const shiftYear = (delta) => setYear(y => y + delta);
  const goToday = () => { setYear(today.getFullYear()); setMonth(today.getMonth() + 1); };

  const daysInMonth = new Date(year, month, 0).getDate();
  const firstWeekday = new Date(year, month - 1, 1).getDay();
  const cells = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const isToday = (day) =>
    day === today.getDate() && month === today.getMonth() + 1 && year === today.getFullYear();

  return (
    <div className="an-calendar">
      <div className="an-calendar-header">
        <div className="an-calendar-title">
          <h2 className="an-chart-title">Mood Calendar</h2>
          <p className="an-chart-sub">A day-by-day look at how you've been feeling</p>
        </div>
        <div className="an-calendar-nav">
          <button className="an-cal-nav-btn" onClick={() => shiftYear(-1)} title="Previous year">«</button>
          <button className="an-cal-nav-btn" onClick={() => shiftMonth(-1)} title="Previous month">‹</button>
          <span className="an-cal-label">{MONTH_NAMES[month - 1]} {year}</span>
          <button className="an-cal-nav-btn" onClick={() => shiftMonth(1)} title="Next month">›</button>
          <button className="an-cal-nav-btn" onClick={() => shiftYear(1)} title="Next year">»</button>
          <button className="an-cal-today-btn" onClick={goToday}>Today</button>
        </div>
      </div>

      <div className="an-calendar-grid an-calendar-weekdays">
        {WEEKDAYS.map(w => <span key={w} className="an-calendar-weekday">{w}</span>)}
      </div>

      <div className={`an-calendar-grid ${loading ? "an-calendar-grid--loading" : ""}`}>
        {cells.map((day, i) => {
          if (day === null) return <div key={`blank-${i}`} className="an-calendar-cell an-calendar-cell--blank" />;
          const entry = dayData[day];
          return (
            <div key={day} className={`an-calendar-cell ${isToday(day) ? "an-calendar-cell--today" : ""}`}>
              {entry ? (
                <span className="an-calendar-face" title={`${entry.emotion} · ${entry.count} message${entry.count === 1 ? "" : "s"}`}>
                  {renderMoodFace(entry.emotion, 30)}
                </span>
              ) : (
                <span className="an-calendar-face an-calendar-face--empty" />
              )}
              <span className="an-calendar-daynum">{day}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
