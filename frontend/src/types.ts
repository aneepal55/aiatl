export type ReminderStatus = 'pending' | 'playing' | 'done' | 'error';

export interface Reminder {
    id: string;
    text: string;
    scheduledAt: Date;
    createdAt: Date;
    voiceId: string;
    audioUrl: string;
    status: ReminderStatus;
    errorMessage?: string;
}

export interface ReminderInput {
    text: string;
    scheduledAt: Date;
    voiceId: string;
}
