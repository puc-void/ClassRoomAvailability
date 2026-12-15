import {
  DAY_START_MIN,
  DAY_TOTAL_MIN,
  formatTime12,
} from '../utils/schedule.js';
import { Badge } from './ui/badge';
import { Card } from './ui/card';

const HOURS = [
  { label: '8:30 AM', mins: 510 },
  { label: '10:00 AM', mins: 600 },
  { label: '11:30 AM', mins: 690 },
  { label: '1:00 PM', mins: 780 },
  { label: '2:30 PM', mins: 870 },
  { label: '4:00 PM', mins: 960 },
  { label: '5:30 PM', mins: 1050 },
];

export default function TimelineMatrix({ rooms, timeMode, startMin, endMin, onSelectRoom }) {
  const pct = (mins) => ((mins - DAY_START_MIN) / DAY_TOTAL_MIN) * 100;
  const markerLeft = Math.max(0, Math.min(100, pct(startMin)));
  const rangeWidth =
    timeMode === 'range'
      ? Math.max(1, Math.min(100 - markerLeft, pct(endMin) - markerLeft))
      : 0;

  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <div className="min-w-[780px]">
          {/* Header */}
          <div className="grid grid-cols-[150px_1fr] border-b border-border bg-muted/50 px-4 py-3 text-xs font-semibold text-muted-foreground">
            <div>Room</div>
            <div className="relative h-5">
              {HOURS.map((h) => (
                <span
                  key={h.label}
                  style={{ left: `${pct(h.mins)}%` }}
                  className="absolute -translate-x-1/2 whitespace-nowrap"
                >
                  {h.label}
                </span>
              ))}
            </div>
          </div>

          {/* Rows */}
          <div className="divide-y divide-border">
            {rooms.map((room) => (
              <div
                key={room.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectRoom(room)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectRoom(room);
                  }
                }}
                className="grid grid-cols-[150px_1fr] items-center px-4 py-2.5 hover:bg-muted/40 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2 pr-3">
                  <span
                    className={`h-2 w-2 rounded-full shrink-0 ${
                      room.isAvailable ? 'bg-emerald-500' : 'bg-rose-500'
                    }`}
                  />
                  <span className="text-sm font-semibold truncate">{room.label}</span>
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                    {room.type === 'lab' ? 'Lab' : 'Class'}
                  </Badge>
                </div>

                <div className="relative h-9 rounded-lg bg-muted/60 border border-border/60 overflow-hidden">
                  {timeMode === 'point' ? (
                    <div
                      style={{ left: `${markerLeft}%` }}
                      className="absolute top-0 bottom-0 w-0.5 bg-primary/70 z-10 pointer-events-none"
                    />
                  ) : (
                    <div
                      style={{ left: `${markerLeft}%`, width: `${rangeWidth}%` }}
                      className="absolute top-0 bottom-0 bg-primary/10 border-x border-primary/40 z-0 pointer-events-none"
                    />
                  )}

                  {room.classes.map((cls, idx) => {
                    const left = Math.max(0, pct(cls.startMin));
                    const width = Math.max(2, Math.min(100 - left, pct(cls.endMin) - left));
                    return (
                      <div
                        key={`${cls.course}-${cls.start}-${idx}`}
                        style={{ left: `${left}%`, width: `${width}%` }}
                        title={`${cls.course} (${cls.section}) • ${cls.teacher} • ${formatTime12(
                          cls.startMin
                        )} – ${formatTime12(cls.endMin)}`}
                        className="absolute top-1 bottom-1 rounded-md bg-rose-500/85 hover:bg-rose-600 text-white px-2 flex items-center gap-1.5 text-[11px] font-medium overflow-hidden transition-colors shadow-2xs"
                      >
                        <span className="truncate font-semibold">{cls.course}</span>
                        <span className="opacity-85 shrink-0">{cls.section}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}
