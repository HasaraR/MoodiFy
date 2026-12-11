'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

type ReminderId = 'hydrate' | 'posture' | 'movement';

type Reminder = {
  id: ReminderId;
  title: string;
  description: string;
  message: string;
  icon: string;
  color: string;
  enabled: boolean;
  intervalMinutes: number;
  nextReminderAt: number | null;
};

const initialReminders: Reminder[] = [
  {
    id: 'hydrate',
    title: 'Hydrate',
    description: 'Take a moment to drink some water.',
    message: 'A quick glass of water can help you stay refreshed.',
    icon: '💧',
    color: 'from-cyan-400 to-blue-500',
    enabled: false,
    intervalMinutes: 60,
    nextReminderAt: null,
  },
  {
    id: 'posture',
    title: 'Fix your posture',
    description: 'Relax your shoulders and sit or stand tall.',
    message: 'Check in with your posture. Relax your shoulders and sit tall.',
    icon: '🧍',
    color: 'from-violet-400 to-purple-500',
    enabled: false,
    intervalMinutes: 45,
    nextReminderAt: null,
  },
  {
    id: 'movement',
    title: 'Stand up and move',
    description: 'Take a short movement break.',
    message: 'Time to stand up, stretch, and move around for a few minutes.',
    icon: '🚶',
    color: 'from-emerald-400 to-teal-500',
    enabled: false,
    intervalMinutes: 60,
    nextReminderAt: null,
  },
];

const storageKey = 'moodify-wellness-reminders';

function formatCountdown(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
}

export default function WellnessRemindersPage() {
  const router = useRouter();
  const [reminders, setReminders] = useState(initialReminders);
  const [isLoaded, setIsLoaded] = useState(false);
  const [now, setNow] = useState(0);
  const [notice, setNotice] = useState('');
  const [alarmEnabled, setAlarmEnabled] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | 'unsupported'>('unsupported');
  const notifiedAt = useRef<Partial<Record<ReminderId, number>>>({});
  const alarmAudioContext = useRef<AudioContext | null>(null);

  useEffect(() => {
    setNow(Date.now());
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission);
    }

    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setReminders(initialReminders.map((initial) => {
            const stored = parsed.find((item): item is Partial<Reminder> =>
              typeof item === 'object' && item !== null && 'id' in item && item.id === initial.id
            );
            if (!stored) return initial;

            const intervalMinutes = typeof stored.intervalMinutes === 'number'
              ? Math.min(240, Math.max(1, Math.round(stored.intervalMinutes)))
              : initial.intervalMinutes;
            const enabled = stored.enabled === true;
            const nextReminderAt = typeof stored.nextReminderAt === 'number' ? stored.nextReminderAt : null;

            return {
              ...initial,
              intervalMinutes,
              enabled,
              nextReminderAt: enabled ? nextReminderAt ?? Date.now() + intervalMinutes * 60_000 : null,
            };
          }));
        }
      }
    } catch (error) {
      console.error('Unable to load wellness reminder settings:', error);
      setNotice('Could not load saved reminder settings. You can still update them here.');
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(reminders));
    } catch (error) {
      console.error('Unable to save wellness reminder settings:', error);
      setNotice('Could not save your reminder settings on this device.');
    }
  }, [isLoaded, reminders]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => () => {
    const audioContext = alarmAudioContext.current;
    if (audioContext && audioContext.state !== 'closed') {
      void audioContext.close();
    }
  }, []);

  const playAlarm = useCallback(() => {
    const audioContext = alarmAudioContext.current;
    if (!alarmEnabled || !audioContext || audioContext.state !== 'running') return;

    try {
      [659.25, 880].forEach((frequency, index) => {
        const oscillator = audioContext.createOscillator();
        const volume = audioContext.createGain();
        const startsAt = audioContext.currentTime + index * 0.18;
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(frequency, startsAt);
        volume.gain.setValueAtTime(0.0001, startsAt);
        volume.gain.exponentialRampToValueAtTime(0.045, startsAt + 0.02);
        volume.gain.exponentialRampToValueAtTime(0.0001, startsAt + 0.35);
        oscillator.connect(volume);
        volume.connect(audioContext.destination);
        oscillator.start(startsAt);
        oscillator.stop(startsAt + 0.36);
      });
    } catch (error) {
      console.error('Unable to play the wellness reminder alarm:', error);
      setNotice('A reminder is due, but its alarm sound could not be played.');
    }
  }, [alarmEnabled]);

  useEffect(() => {
    if (!now) return;
    const dueReminders = reminders.filter((reminder) =>
      reminder.enabled &&
      reminder.nextReminderAt !== null &&
      reminder.nextReminderAt <= now &&
      notifiedAt.current[reminder.id] !== reminder.nextReminderAt
    );
    if (dueReminders.length === 0) return;

    playAlarm();
    const dueTimes = new Map(dueReminders.map((reminder) => [reminder.id, reminder.nextReminderAt]));
    dueReminders.forEach((reminder) => {
      notifiedAt.current[reminder.id] = reminder.nextReminderAt ?? undefined;
      setNotice(reminder.message);
      if (notificationPermission === 'granted') {
        try {
          new Notification(reminder.title, { body: reminder.message, icon: '/logo.png' });
        } catch (error) {
          console.error('Unable to show wellness desktop notification:', error);
          setNotice(`${reminder.message} Desktop notification could not be shown.`);
        }
      }
    });

    setReminders((current) => current.map((reminder) => {
      if (dueTimes.get(reminder.id) !== reminder.nextReminderAt) return reminder;
      return {
        ...reminder,
        nextReminderAt: now + reminder.intervalMinutes * 60_000,
      };
    }));
  }, [now, notificationPermission, reminders, playAlarm]);

  const toggleReminder = (id: ReminderId) => {
    const currentTime = Date.now();
    setNow(currentTime);
    setReminders((current) => current.map((reminder) => {
      if (reminder.id !== id) return reminder;
      const enabled = !reminder.enabled;
      return {
        ...reminder,
        enabled,
        nextReminderAt: enabled ? currentTime + reminder.intervalMinutes * 60_000 : null,
      };
    }));
  };

  const startAllReminders = () => {
    const currentTime = Date.now();
    setNow(currentTime);
    setReminders((current) => current.map((reminder) => ({
      ...reminder,
      enabled: true,
      nextReminderAt: reminder.enabled && reminder.nextReminderAt !== null
        ? reminder.nextReminderAt
        : currentTime + reminder.intervalMinutes * 60_000,
    })));
    setNotice('All wellness reminders are active.');
  };

  const pauseAllReminders = () => {
    setReminders((current) => current.map((reminder) => ({
      ...reminder,
      enabled: false,
      nextReminderAt: null,
    })));
    setNotice('All wellness reminders are paused.');
  };

  const updateInterval = (id: ReminderId, value: string) => {
    const intervalMinutes = Number(value);
    if (!Number.isInteger(intervalMinutes) || intervalMinutes < 1 || intervalMinutes > 240) return;

    const currentTime = Date.now();
    setReminders((current) => current.map((reminder) => reminder.id === id
      ? {
          ...reminder,
          intervalMinutes,
          nextReminderAt: reminder.enabled ? currentTime + intervalMinutes * 60_000 : null,
        }
      : reminder
    ));
  };

  const markDone = (id: ReminderId) => {
    const currentTime = Date.now();
    setNow(currentTime);
    setReminders((current) => current.map((reminder) => reminder.id === id
      ? { ...reminder, nextReminderAt: currentTime + reminder.intervalMinutes * 60_000 }
      : reminder
    ));
    setNotice('Nice work taking a moment for yourself.');
  };

  const enableNotifications = async () => {
    if (!('Notification' in window)) {
      setNotice('This browser does not support desktop notifications. In-app reminders will still work.');
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
      setNotice(permission === 'granted'
        ? 'Desktop notifications are enabled.'
        : 'Desktop notifications were not enabled. In-app reminders will still work.');
    } catch (error) {
      console.error('Unable to request notification permission:', error);
      setNotice('Could not enable desktop notifications. In-app reminders will still work.');
    }
  };

  const toggleAlarmSound = async () => {
    if (alarmEnabled) {
      setAlarmEnabled(false);
      setNotice('Reminder alarm sound is off.');
      return;
    }

    if (typeof window.AudioContext !== 'function') {
      setNotice('This browser does not support alarm sound. In-page reminders will still work.');
      return;
    }

    try {
      const audioContext = alarmAudioContext.current ?? new window.AudioContext();
      alarmAudioContext.current = audioContext;
      await audioContext.resume();
      if (audioContext.state !== 'running') {
        throw new Error('The browser did not start the audio context.');
      }
      setAlarmEnabled(true);
      setNotice('A gentle alarm sound will play when a reminder is due.');
    } catch (error) {
      console.error('Unable to enable the wellness reminder alarm:', error);
      setNotice('Could not enable alarm sound. Check your browser audio settings and try again.');
    }
  };

  const activeReminders = reminders.filter((reminder) => reminder.enabled);
  const nextReminder = activeReminders.reduce<Reminder | null>((soonest, reminder) => {
    if (reminder.nextReminderAt === null) return soonest;
    return soonest === null || reminder.nextReminderAt < (soonest.nextReminderAt ?? Infinity)
      ? reminder
      : soonest;
  }, null);

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-[#f3f8f6] px-4 py-4 text-slate-800 sm:px-6 sm:py-5">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(ellipse_at_top_right,rgba(45,180,146,0.12),transparent_42%),linear-gradient(135deg,#f3f8f6,#edf5f2)]" />

      <div className="relative z-10 mx-auto max-w-4xl">
        <button
          type="button"
          onClick={() => router.push('/')}
          className="mb-3 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm transition hover:border-teal-300 hover:text-teal-800"
        >
          ← Back to home
        </button>

        <header className="mb-4 text-center">
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.22em] text-teal-700">Small steps, better days</p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Smart Wellness Reminders</h1>
          <p className="mx-auto mt-1.5 max-w-xl text-sm leading-5 text-slate-600">
            Gentle prompts to help you hydrate, reset your posture, and add a little movement to your day.
          </p>
        </header>

        <section aria-label="Reminder overview" className="mb-3 rounded-2xl border border-teal-100 bg-gradient-to-br from-white to-teal-50/70 p-4 shadow-sm">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wide text-teal-700">Your reminder routine</p>
              <p className="mt-1 text-sm font-bold text-slate-900">
                {activeReminders.length === 0
                  ? 'Ready when you are'
                  : `${activeReminders.length} of ${reminders.length} reminders active`}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {nextReminder && nextReminder.nextReminderAt !== null
                  ? `Next: ${nextReminder.title} in ${formatCountdown(Math.max(0, Math.ceil((nextReminder.nextReminderAt - now) / 1000)))}`
                  : 'Choose a reminder below or turn them all on together.'}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={startAllReminders}
                disabled={activeReminders.length === reminders.length}
                className="rounded-lg bg-teal-700 px-3 py-2 text-xs font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Start all
              </button>
              <button
                type="button"
                onClick={pauseAllReminders}
                disabled={activeReminders.length === 0}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Pause all
              </button>
            </div>
          </div>
        </section>

        <div className="mb-3 flex flex-col items-start justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm sm:flex-row sm:items-center">
          <p className="text-xs leading-5 text-slate-600">
            Keep this page open for reminders and alarms. Your reminder preferences are saved on this device.
          </p>
          <div className="flex flex-wrap gap-2">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={toggleAlarmSound}
                aria-pressed={alarmEnabled}
                className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  alarmEnabled
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    : 'border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100'
                }`}
              >
                {alarmEnabled ? 'Alarm sound on' : 'Enable alarm sound'}
              </button>
              {alarmEnabled && (
                <button
                  type="button"
                  onClick={playAlarm}
                  className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Test sound
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={enableNotifications}
              className="shrink-0 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 transition hover:bg-teal-100"
            >
              {notificationPermission === 'granted' ? 'Desktop notifications on' : 'Enable desktop notifications'}
            </button>
          </div>
        </div>

        {notice && (
          <div role="status" className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs leading-5 text-teal-900">
            <span>{notice}</span>
            <button type="button" aria-label="Dismiss message" onClick={() => setNotice('')} className="text-lg leading-none text-teal-700 hover:text-teal-950">
              ×
            </button>
          </div>
        )}

        <section aria-label="Wellness reminders" className="grid gap-3 md:grid-cols-3">
          {reminders.map((reminder) => {
            const secondsRemaining = reminder.enabled && reminder.nextReminderAt !== null
              ? Math.max(0, Math.ceil((reminder.nextReminderAt - now) / 1000))
              : reminder.intervalMinutes * 60;

            return (
              <article key={reminder.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3.5 shadow-[0_8px_24px_rgba(27,65,56,0.07)]">
                <div className={`mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br ${reminder.color} text-lg shadow-sm`} aria-hidden="true">
                  {reminder.icon}
                </div>
                <h2 className="text-base font-bold text-slate-900">{reminder.title}</h2>
                <p className="mt-1 text-xs leading-4 text-slate-600">{reminder.description}</p>

                <label className="mt-3 flex items-center justify-between gap-2 text-xs font-medium text-slate-600">
                  <span>Remind me every</span>
                  <span className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={1}
                      max={240}
                      value={reminder.intervalMinutes}
                      aria-label={`${reminder.title} reminder interval in minutes`}
                      onChange={(event) => updateInterval(reminder.id, event.target.value)}
                      className="w-16 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-center text-slate-800 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                    />
                    <span>min</span>
                  </span>
                </label>

                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2">
                  <span className={`text-[10px] font-bold uppercase tracking-wider ${reminder.enabled ? 'text-emerald-700' : 'text-slate-400'}`}>
                    {reminder.enabled ? 'Active' : 'Paused'}
                  </span>
                  {reminder.enabled && (
                    <span className="font-mono text-sm font-semibold tabular-nums text-teal-800" aria-label={`Next reminder in ${formatCountdown(secondsRemaining)}`}>
                      {formatCountdown(secondsRemaining)}
                    </span>
                  )}
                </div>

                <div className="mt-2.5 flex gap-2">
                  <button
                    type="button"
                    onClick={() => toggleReminder(reminder.id)}
                    aria-pressed={reminder.enabled}
                    className={`flex-1 rounded-lg px-3 py-2 text-xs font-bold transition ${
                      reminder.enabled
                        ? 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        : 'bg-teal-700 text-white hover:bg-teal-800'
                    }`}
                  >
                    {reminder.enabled ? 'Pause' : 'Start reminder'}
                  </button>
                  {reminder.enabled && (
                    <button
                      type="button"
                      onClick={() => markDone(reminder.id)}
                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                    >
                      Done
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </section>

        <p className="mt-3 text-center text-[10px] leading-4 text-slate-500">
          Choose an interval from 1 to 240 minutes. Alarm sound and desktop notifications are optional; reminders also appear on this page.
        </p>
      </div>
    </main>
  );
}
