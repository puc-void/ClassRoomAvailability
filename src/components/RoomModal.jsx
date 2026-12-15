import { Clock, FlaskConical, GraduationCap, User } from 'lucide-react';
import { formatDuration, formatTime12 } from '../utils/schedule.js';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';

export default function RoomModal({ room, onClose }) {
  return (
    <Dialog open={Boolean(room)} onOpenChange={(open) => !open && onClose()}>
      {room && (
        <DialogContent onClose={onClose} className="max-w-xl">
          <DialogHeader>
            <div className="flex items-center gap-2.5 flex-wrap">
              <DialogTitle>{room.label}</DialogTitle>
              <Badge variant="outline" className="gap-1">
                {room.type === 'lab' ? (
                  <FlaskConical className="h-3 w-3 text-violet-500" />
                ) : (
                  <GraduationCap className="h-3 w-3 text-indigo-500" />
                )}
                {room.type === 'lab' ? 'Lab' : 'Class'}
              </Badge>
              {room.floor > 0 && (
                <Badge variant="secondary">Floor {room.floor}</Badge>
              )}
              <Badge variant={room.isAvailable ? 'success' : 'destructive'}>
                {room.isAvailable ? 'Available' : 'Occupied'}
              </Badge>
            </div>
          </DialogHeader>

          <div className="space-y-5">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">
                Scheduled Classes ({room.classes.length})
              </h3>
              {room.classes.length === 0 ? (
                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm text-emerald-700 dark:text-emerald-400">
                  No classes scheduled for this day.
                </div>
              ) : (
                <div className="space-y-2">
                  {room.classes.map((cls, idx) => (
                    <div
                      key={`${cls.course}-${cls.start}-${idx}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm truncate">
                            {cls.course}
                          </span>
                          <Badge variant="secondary">{cls.section}</Badge>
                        </div>
                        <p className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                          <User className="h-3 w-3" />
                          {cls.teacher}
                        </p>
                      </div>
                      <span className="text-xs font-medium whitespace-nowrap text-muted-foreground">
                        {formatTime12(cls.startMin)} – {formatTime12(cls.endMin)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">
                Free Windows
              </h3>
              <div className="flex flex-wrap gap-2">
                {room.freeWindows.map((win, idx) => (
                  <div
                    key={idx}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400"
                  >
                    <Clock className="h-3.5 w-3.5" />
                    <span>
                      {formatTime12(win.startMin)} – {formatTime12(win.endMin)}
                    </span>
                    <span className="opacity-75">
                      ({formatDuration(win.endMin - win.startMin)})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  );
}
