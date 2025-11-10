import { format } from 'date-fns';
import type { Reminder } from '../types';

interface ReminderListProps {
    reminders: Reminder[];
    onCancel: (id: string) => void;
    onPlayNow: (id: string) => void;
    resolveVoiceName: (voiceId: string) => string;
}

const statusLabel: Record<Reminder['status'], string> = {
    pending: 'Scheduled',
    playing: 'Playing',
    done: 'Completed',
    error: 'Error',
};

const statusClassName: Record<Reminder['status'], string> = {
    pending: 'status pending',
    playing: 'status playing',
    done: 'status done',
    error: 'status error',
};

export default function ReminderList({ reminders, onCancel, onPlayNow, resolveVoiceName }: ReminderListProps) {
    if (reminders.length === 0) {
        return <p className="empty">No reminders yet. Create one to get started!</p>;
    }

    return (
        <ul className="reminder-list">
            {reminders.map((reminder) => (
                <li key={reminder.id} className="reminder-card">
                    <div className="reminder-card__header">
                        <span className="reminder-card__title">{reminder.text}</span>
                        <span className={statusClassName[reminder.status]}>{statusLabel[reminder.status]}</span>
                    </div>
                    <div className="reminder-card__meta">
                        <span className="meta-label">Scheduled for</span>
                        <time dateTime={reminder.scheduledAt.toISOString()}>
                            {format(reminder.scheduledAt, 'MMM d, yyyy • h:mm a')}
                        </time>
                    </div>
                    <div className="reminder-card__meta">
                        <span className="meta-label">Voice</span>
                        <span>{resolveVoiceName(reminder.voiceId)}</span>
                    </div>
                    {reminder.errorMessage ? <p className="error">{reminder.errorMessage}</p> : null}
                    <div className="reminder-card__actions">
                        <button
                            type="button"
                            onClick={() => onPlayNow(reminder.id)}
                            disabled={reminder.status === 'playing'}
                        >
                            Preview audio
                        </button>
                        <button type="button" className="ghost" onClick={() => onCancel(reminder.id)}>
                            Cancel reminder
                        </button>
                    </div>
                </li>
            ))}
        </ul>
    );
}
