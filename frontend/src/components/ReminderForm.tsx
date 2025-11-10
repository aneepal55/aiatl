import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import type { ReminderInput } from '../types';

interface VoiceOption {
    id: string;
    name: string;
    description?: string;
}

interface ReminderFormProps {
    onCreate: (input: ReminderInput) => Promise<void>;
    isSubmitting: boolean;
    predefinedVoices: VoiceOption[];
}

const defaultLeadTimeMinutes = 5;

function getDefaultDateTimeValue(): string {
    const defaultDate = new Date(Date.now() + defaultLeadTimeMinutes * 60 * 1000);
    return format(defaultDate, "yyyy-MM-dd'T'HH:mm");
}

export default function ReminderForm({ onCreate, isSubmitting, predefinedVoices }: ReminderFormProps) {
    const [text, setText] = useState('');
    const [scheduledAt, setScheduledAt] = useState(getDefaultDateTimeValue);
    const [voiceId, setVoiceId] = useState(predefinedVoices[0]?.id ?? '');
    const [error, setError] = useState<string | null>(null);

    const selectedVoice = useMemo(() => predefinedVoices.find((voice) => voice.id === voiceId), [predefinedVoices, voiceId]);

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError(null);

        if (!text.trim()) {
            setError('Please enter a reminder message.');
            return;
        }

        if (!scheduledAt) {
            setError('Please select a reminder time.');
            return;
        }

        const parsedDate = new Date(scheduledAt);

        if (Number.isNaN(parsedDate.getTime())) {
            setError('The selected reminder time is invalid.');
            return;
        }

        if (parsedDate.getTime() <= Date.now()) {
            setError('Choose a time in the future so we can schedule the reminder.');
            return;
        }

        try {
            await onCreate({
                text: text.trim(),
                scheduledAt: parsedDate,
                voiceId,
            });
            setText('');
            const nextDefault = getDefaultDateTimeValue();
            setScheduledAt(nextDefault);
        } catch (submitError) {
            const message = submitError instanceof Error ? submitError.message : 'Could not create reminder.';
            setError(message);
        }
    };

    return (
        <form className="reminder-form" onSubmit={handleSubmit}>
            <fieldset disabled={isSubmitting}>
                <label htmlFor="reminder-text">Reminder</label>
                <textarea
                    id="reminder-text"
                    name="reminder"
                    rows={3}
                    placeholder="e.g. Stretch your legs"
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    required
                />

                <label htmlFor="reminder-time">Play at</label>
                <input
                    id="reminder-time"
                    type="datetime-local"
                    value={scheduledAt}
                    onChange={(event) => setScheduledAt(event.target.value)}
                    min={format(new Date(), "yyyy-MM-dd'T'HH:mm")}
                    required
                />

                <label htmlFor="voice">Voice</label>
                <select id="voice" value={voiceId} onChange={(event) => setVoiceId(event.target.value)}>
                    {predefinedVoices.map((voice) => (
                        <option key={voice.id} value={voice.id}>
                            {voice.name}
                        </option>
                    ))}
                </select>
                {selectedVoice?.description ? <p className="helper">{selectedVoice.description}</p> : null}

                {error ? <p className="error" role="alert">{error}</p> : null}

                <button type="submit" className="primary">
                    {isSubmitting ? 'Generating audio…' : 'Save reminder'}
                </button>
            </fieldset>
        </form>
    );
}
