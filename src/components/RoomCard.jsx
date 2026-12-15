import { Clock, FlaskConical, GraduationCap, MapPin, User } from 'lucide-react';
import {
  formatDuration,
  formatTime12,
  getCurrentFreeWindow,
  getNextClass,
} from '../utils/schedule.js';
import { Badge } from './ui/badge';
import { Card } from './ui/card';

export default function RoomCard({ room, referenceMin, onSelect }) {
  const { isAvailable, occupying } = room;
  const nextClass = getNextClass(room, referenceMin);
  const currentFree = isAvailable ? getCurrentFreeWindow(room, referenceMin) : null;

  return (
    <Card
      role="button"
      tabIndex={0}
      onClick={() => onSelect(room)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(room);
        }
      }}
      className={`group cursor-pointer p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        isAvailable
          ? 'hover:border-emerald-500/40'
          : 'hover:border-rose-500/40'
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold tracking-tight group-hover:text-primary transition-colors">
              {room.label}
            </span>
            <Badge variant="outline" className="gap-1 text-[11px]">
              {room.type === 'lab' ? (
                <FlaskConical className="h-3 w-3 text-violet-500" />
              ) : (
                <GraduationCap className="h-3 w-3 text-indigo-500" />
              )}
              {room.type === 'lab' ? 'Lab' : 'Class'}
            </Badge>
          </div>
          {room.floor > 0 && (
            <p className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
              <MapPin className="h-3 w-3" />
              Floor {room.floor}
            </p>
          )}
        </div>

        <Badge variant={isAvailable ? 'success' : 'destructive'}>
          {isAvailable ? 'Available' : 'Occupied'}
        </Badge>
      </div>

      {isAvailable ? (
        <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            <Clock className="h-3.5 w-3.5" />
            {currentFree
              ? `Free until ${formatTime12(currentFree.endMin)} (${formatDuration(
                  currentFree.endMin - referenceMin
                )})`
              : 'Free for selected slot'}
          </div>
          {nextClass ? (
            <p className="text-xs text-muted-foreground">
              Next: {nextClass.course} at {formatTime12(nextClass.startMin)}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">No upcoming classes</p>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {occupying.map((cls, idx) => (
            <div
              key={`${cls.course}-${cls.start}-${idx}`}
              className="rounded-lg border border-rose-500/20 bg-rose-500/5 p-3 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-foreground truncate">
                  {cls.course}
                </span>
                <Badge variant="secondary" className="shrink-0">
                  {cls.section}
                </Badge>
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="flex items-center gap-1 truncate">
                  <User className="h-3 w-3" />
                  {cls.teacher}
                </span>
                <span className="shrink-0 font-medium">
                  {formatTime12(cls.startMin)} – {formatTime12(cls.endMin)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
