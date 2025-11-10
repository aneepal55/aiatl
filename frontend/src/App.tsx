import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import ReminderForm from './components/ReminderForm';
import ReminderList from './components/ReminderList';
import type { Reminder, ReminderInput, ReminderStatus } from './types';

const VOICES = [
    {
        id: '21m00Tcm4TlvDq8ikWAM',
        name: 'Rachel',
        description: 'Balanced, friendly and versatile. Great general-purpose narrator.',
    },
    {
        id: 'AZnzlk1XvdvUeBnXmlld',
        name: 'Elli',
        description: 'Warm and calm delivery suitable for mindfulness and reminders.',
    },
    {
        id: 'EXAVITQu4vr4xnSDxMaL',
        name: 'Charlotte',
        description: 'Upbeat storyteller style if you want your reminders to sound energized.',
    },
];

type TimerMap = Map<string, number>;
type AudioMap = Map<string, HTMLAudioElement>;
type ObjectUrlMap = Map<string, string>;

function dataUrlToObjectUrl(dataUrl: string): string {
    const [metadata, base64Data] = dataUrl.split(',');
    if (!metadata || !base64Data) {
        throw new Error('Invalid audio data received from backend.');
    }

    const mimeMatch = metadata.match(/^data:(.*);base64$/);
    const mimeType = mimeMatch?.[1] ?? 'audio/mpeg';

    const byteString = atob(base64Data);
    const byteArray = new Uint8Array(byteString.length);
    for (let index = 0; index < byteString.length; index += 1) {
        byteArray[index] = byteString.charCodeAt(index);
    }

    const blob = new Blob([byteArray], { type: mimeType });
    return URL.createObjectURL(blob);
}

function generateReminderId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `reminder-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export default function App() {
    const [reminders, setReminders] = useState<Reminder[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [latestError, setLatestError] = useState<string | null>(null);

    const timersRef = useRef<TimerMap>(new Map());
    const audiosRef = useRef<AudioMap>(new Map());
    const objectUrlsRef = useRef<ObjectUrlMap>(new Map());
    const remindersRef = useRef<Map<string, Reminder>>(new Map());

    useEffect(() => {
        remindersRef.current = new Map(reminders.map((reminder: Reminder) => [reminder.id, reminder]));
    }, [reminders]);

    useEffect(() => {
        return () => {
            timersRef.current.forEach((timerId: number) => window.clearTimeout(timerId));
            timersRef.current.clear();
            audiosRef.current.forEach((audio: HTMLAudioElement) => {
                audio.pause();
                audio.src = '';
            });
            audiosRef.current.clear();
            objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
            objectUrlsRef.current.clear();
        };
    }, []);

    const voiceNameById = useMemo(() => {
        const entries = VOICES.map((voice) => [voice.id, voice.name] as const);
        return new Map(entries);
    }, []);

    const resolveVoiceName = useCallback(
        (voiceId: string) => voiceNameById.get(voiceId) ?? `Custom voice (${voiceId})`,
        [voiceNameById],
    );

    const finalizeReminder = useCallback(
        (id: string, status: ReminderStatus, errorMessage?: string) => {
            setReminders((prev: Reminder[]) =>
                prev.map((reminder: Reminder) => {
                    if (reminder.id !== id) {
                        return reminder;
                    }

                    const isScheduledForLater = timersRef.current.has(id);
                    const nextStatus: ReminderStatus =
                        status === 'done' && isScheduledForLater ? 'pending' : status;

                    return {
                        ...reminder,
                        status: nextStatus,
                        errorMessage: nextStatus === 'error' ? errorMessage ?? 'Playback failed.' : undefined,
                    };
                }),
            );
        },
        [],
    );

    const playReminder = useCallback(
        (id: string) => {
            const reminder = remindersRef.current.get(id);
            if (!reminder) {
                return;
            }

            const existingAudio = audiosRef.current.get(id);
            if (existingAudio) {
                existingAudio.pause();
                existingAudio.currentTime = 0;
                existingAudio.src = '';
                audiosRef.current.delete(id);
            }

            const audio = new Audio(reminder.audioUrl);
            audiosRef.current.set(id, audio);

            const cleanup = () => {
                audio.removeEventListener('ended', handleEnded);
                audio.removeEventListener('error', handleError);
                audiosRef.current.delete(id);
            };

            const handleEnded = () => {
                cleanup();
                finalizeReminder(id, 'done');
            };

            const handleError = () => {
                cleanup();
                const errorDetails = audio.error ? `Playback error (code ${audio.error.code})` : undefined;
                finalizeReminder(id, 'error', errorDetails);
            };

            setReminders((prev: Reminder[]) =>
                prev.map((item: Reminder) =>
                    item.id === id ? { ...item, status: 'playing', errorMessage: undefined } : item,
                ),
            );

            audio.addEventListener('ended', handleEnded);
            audio.addEventListener('error', handleError);

            audio.play().catch((error) => {
                cleanup();
                const message = error instanceof Error ? error.message : 'Playback failed.';
                finalizeReminder(id, 'error', message);
            });
        },
        [finalizeReminder],
    );

    const scheduleReminder = useCallback(
        (reminder: Reminder) => {
            const existingTimer = timersRef.current.get(reminder.id);
            if (existingTimer) {
                window.clearTimeout(existingTimer);
            }

            const delay = reminder.scheduledAt.getTime() - Date.now();
            if (delay <= 0) {
                playReminder(reminder.id);
                return;
            }

            const timerId = window.setTimeout(() => {
                timersRef.current.delete(reminder.id);
                playReminder(reminder.id);
            }, delay);

            timersRef.current.set(reminder.id, timerId);
        },
        [playReminder],
    );

    const handleCreateReminder = useCallback(
        async (input: ReminderInput) => {
            setIsSubmitting(true);
            setLatestError(null);

            try {
                const { data } = await axios.post('/api/reminders/audio', {
                    text: input.text,
                    voiceId: input.voiceId,
                });

                if (!data?.audioContent) {
                    throw new Error('Backend did not return audio data.');
                }

                const audioUrl = dataUrlToObjectUrl(data.audioContent);

                const newReminder: Reminder = {
                    id: generateReminderId(),
                    text: input.text,
                    scheduledAt: input.scheduledAt,
                    createdAt: new Date(),
                    voiceId: input.voiceId,
                    audioUrl,
                    status: 'pending',
                };

                const previousUrl = objectUrlsRef.current.get(newReminder.id);
                if (previousUrl) {
                    URL.revokeObjectURL(previousUrl);
                }
                objectUrlsRef.current.set(newReminder.id, audioUrl);

                remindersRef.current.set(newReminder.id, newReminder);
                setReminders((prev: Reminder[]) => [...prev, newReminder]);
                scheduleReminder(newReminder);
            } catch (error) {
                const message = error instanceof Error ? error.message : 'Failed to create reminder.';
                setLatestError(message);
                throw error;
            } finally {
                setIsSubmitting(false);
            }
        },
        [scheduleReminder],
    );

    const handleCancelReminder = useCallback((id: string) => {
        const timerId = timersRef.current.get(id);
        if (timerId) {
            window.clearTimeout(timerId);
            timersRef.current.delete(id);
        }

        const audio = audiosRef.current.get(id);
        if (audio) {
            audio.pause();
            audio.currentTime = 0;
            audio.src = '';
            audiosRef.current.delete(id);
        }

        const objectUrl = objectUrlsRef.current.get(id);
        if (objectUrl) {
            URL.revokeObjectURL(objectUrl);
            objectUrlsRef.current.delete(id);
        }

        remindersRef.current.delete(id);
        setReminders((prev: Reminder[]) => prev.filter((reminder: Reminder) => reminder.id !== id));
    }, []);

    const handlePreviewReminder = useCallback(
        (id: string) => {
            playReminder(id);
        },
        [playReminder],
    );

    return (
        <div className="app-shell">
            <header>
                <h1>Audio Reminder Assistant</h1>
                <p className="subtitle">
                    Create text reminders, synthesize them with ElevenLabs, and let the browser play them right on time.
                </p>
            </header>

            <section className="panel">
                <h2>Create a reminder</h2>
                <ReminderForm
                    onCreate={handleCreateReminder}
                    isSubmitting={isSubmitting}
                    predefinedVoices={VOICES}
                />
                {latestError ? (
                    <p className="error" role="alert">
                        {latestError}
                    </p>
                ) : null}
            </section>

            <section className="panel">
                <h2>Scheduled reminders</h2>
                <ReminderList
                    reminders={reminders}
                    onCancel={handleCancelReminder}
                    onPlayNow={handlePreviewReminder}
                    resolveVoiceName={resolveVoiceName}
                />
            </section>
        </div>
    );
}
