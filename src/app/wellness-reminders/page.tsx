'use client';

import { useEffect, useRef, useState } from 'react';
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
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | 'unsupported'>('unsupported');
  const notifiedAt = useRef<Partial<Record<ReminderId, number>>>({});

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

  useEffect(() => {
    if (!now) return;
    const dueReminders = reminders.filter((reminder) =>
      reminder.enabled &&
      reminder.nextReminderAt !== null &&
      reminder.nextReminderAt <= now &&
      notifiedAt.current[reminder.id] !== reminder.nextReminderAt
    );
    if (dueReminders.length === 0) return;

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
  }, [now, notificationPermission, reminders]);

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

  return (
    <main className="relative isolate min-h-screen overflow-hidden px-4 py-6 text-white sm:px-8 sm:py-8">
      <div aria-hidden="true" className="fixed inset-0 z-0 bg-linear-to-br from-slate-950 via-teal-950 to-cyan-950" />
      <div className="pointer-events-none absolute -left-24 top-20 z-0 h-80 w-80 rounded-full bg-teal-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 bottom-0 z-0 h-96 w-96 rounded-full bg-cyan-500/20 blur-3xl" />

      <div className="relative z-10 mx-auto max-w-5xl">
        <button
          type="button"
          onClick={() => router.push('/')}
          className="mb-5 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-white/85 transition hover:bg-white/20"
        >
          ← Back to home
        </button>

        <header className="mb-4 text-center">
          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.25em] text-teal-200">Small steps, better days</p>
          <h1 className="text-3xl font-bold sm:text-4xl">Smart Wellness Reminders</h1>
          <p className="mx-auto mt-2 max-w-2xl text-base text-white/70 sm:text-lg">
            Gentle prompts to help you hydrate, reset your posture, and add a little movement to your day.
          </p>
        </header>

        <div className="mb-4 flex flex-col items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/10 p-3 backdrop-blur-xl sm:flex-row">
          <p className="text-sm text-white/75">
            Reminders run while this page is open. Your preferences are saved on this device.
          </p>
          <button
            type="button"
            onClick={enableNotifications}
            className="shrink-0 rounded-xl border border-teal-200/30 bg-teal-300/10 px-4 py-2 text-sm font-semibold text-teal-100 transition hover:bg-teal-300/20"
          >
            {notificationPermission === 'granted' ? 'Desktop notifications on' : 'Enable desktop notifications'}
          </button>
        </div>

        {notice && (
          <div role="status" className="mb-4 flex items-center justify-between gap-4 rounded-2xl border border-teal-200/25 bg-teal-300/10 px-4 py-3 text-sm text-teal-50">
            <span>{notice}</span>
            <button type="button" aria-label="Dismiss message" onClick={() => setNotice('')} className="text-lg leading-none text-white/70 hover:text-white">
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
              <article key={reminder.id} className="flex flex-col rounded-3xl border border-white/15 bg-white/10 p-4 shadow-xl shadow-black/10 backdrop-blur-xl">
                <div className={`mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br ${reminder.color} text-xl shadow-lg`} aria-hidden="true">
                  {reminder.icon}
                </div>
                <h2 className="text-xl font-bold">{reminder.title}</h2>
                <p className="mt-1 text-sm leading-5 text-white/65">{reminder.description}</p>

                <label className="mt-3 flex items-center justify-between gap-3 text-sm text-white/80">
                  <span>Remind me every</span>
                  <span className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={240}
                      value={reminder.intervalMinutes}
                      aria-label={`${reminder.title} reminder interval in minutes`}
                      onChange={(event) => updateInterval(reminder.id, event.target.value)}
                      className="w-20 rounded-lg border border-white/20 bg-slate-950/50 px-2 py-1.5 text-center text-white outline-none focus:border-teal-300"
                    />
                    <span>min</span>
                  </span>
                </label>

                <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2">
                  <span className={`text-xs font-semibold uppercase tracking-wider ${reminder.enabled ? 'text-emerald-200' : 'text-white/45'}`}>
                    {reminder.enabled ? 'Active' : 'Paused'}
                  </span>
                  {reminder.enabled && (
                    <span className="font-mono text-lg tabular-nums text-teal-100" aria-label={`Next reminder in ${formatCountdown(secondsRemaining)}`}>
                      {formatCountdown(secondsRemaining)}
                    </span>
                  )}
                </div>

                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => toggleReminder(reminder.id)}
                    aria-pressed={reminder.enabled}
                    className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                      reminder.enabled
                        ? 'border border-white/20 bg-white/10 text-white hover:bg-white/20'
                        : 'bg-teal-300 text-slate-950 hover:bg-teal-200'
                    }`}
                  >
                    {reminder.enabled ? 'Pause' : 'Start reminder'}
                  </button>
                  {reminder.enabled && (
                    <button
                      type="button"
                      onClick={() => markDone(reminder.id)}
                      className="rounded-xl border border-white/20 px-3 py-2.5 text-sm text-white/80 transition hover:bg-white/10"
                    >
                      Done
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </section>

        <p className="mt-4 text-center text-xs leading-5 text-white/45">
          Choose an interval from 1 to 240 minutes. Desktop notifications are optional; reminders also appear on this page.
        </p>
      </div>
    </main>
  );
}
