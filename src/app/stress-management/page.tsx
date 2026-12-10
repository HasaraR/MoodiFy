'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { fetchMoodHistory } from '@/lib/moodHistory';

type ActivityPreference = 'breathing' | 'movement' | 'mindfulness' | 'quiet';
type StressLevel = 'low' | 'moderate' | 'high';
type CoachMoodEntry = {
  id: string;
  emotion: string;
  dateLabel: string;
  timestamp: number;
  source: 'face' | 'journal';
};
type StoredMoodEntry = {
  emotion: string;
  timestamp: string;
  source?: string;
};

const activityLabels: Record<ActivityPreference, string> = {
  breathing: 'Guided breathing',
  movement: 'Gentle movement',
  mindfulness: 'Mindfulness',
  quiet: 'A quiet reset',
};

const stressLevels: StressLevel[] = ['low', 'moderate', 'high'];

function isStoredMoodEntry(value: unknown): value is StoredMoodEntry {
  return typeof value === 'object' &&
    value !== null &&
    'emotion' in value &&
    typeof value.emotion === 'string' &&
    'timestamp' in value &&
    typeof value.timestamp === 'string';
}

function isActivityPreference(value: string): value is ActivityPreference {
  return value === 'breathing' || value === 'movement' || value === 'mindfulness' || value === 'quiet';
}

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
}

function getBreathingPhase(elapsedSeconds: number) {
  const cyclePosition = elapsedSeconds % 12;
  if (cyclePosition < 4) return 'Breathe in';
  if (cyclePosition < 6) return 'Hold gently';
  return 'Breathe out';
}

export default function StressManagementPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [durationMinutes, setDurationMinutes] = useState(5);
  const [activityPreference, setActivityPreference] = useState<ActivityPreference>('breathing');
  const [stressLevel, setStressLevel] = useState<StressLevel>('moderate');
  const [breathingActive, setBreathingActive] = useState(false);
  const [breathingRemaining, setBreathingRemaining] = useState(0);
  const [sessionCompleted, setSessionCompleted] = useState(false);
  const [showGroundingSteps, setShowGroundingSteps] = useState(false);
  const [breakPlan, setBreakPlan] = useState('');
  const [planError, setPlanError] = useState('');
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [includeMoodEntries, setIncludeMoodEntries] = useState(false);
  const [moodEntries, setMoodEntries] = useState<CoachMoodEntry[]>([]);
  const [selectedMoodEntryIds, setSelectedMoodEntryIds] = useState<string[]>([]);
  const [isLoadingMoodEntries, setIsLoadingMoodEntries] = useState(false);
  const [moodEntryError, setMoodEntryError] = useState('');

  useEffect(() => {
    if (!includeMoodEntries) {
      setMoodEntries([]);
      setSelectedMoodEntryIds([]);
      setMoodEntryError('');
      return;
    }

    let isCancelled = false;
    setIsLoadingMoodEntries(true);
    setMoodEntryError('');
    setSelectedMoodEntryIds([]);

    const loadMoodEntries = async () => {
      try {
        let entries: CoachMoodEntry[];
        if (user) {
          const history = await fetchMoodHistory(user.uid, 30);
          entries = history.map((entry) => ({
            id: entry.id,
            emotion: entry.emotion,
            dateLabel: entry.timestamp.toLocaleDateString(),
            timestamp: entry.timestamp.getTime(),
            source: entry.source,
          }));
        } else {
          const saved: unknown = JSON.parse(window.localStorage.getItem('mood_history_local') || '[]');
          if (!Array.isArray(saved)) throw new Error('Saved mood history has an unexpected format.');
          entries = saved.filter(isStoredMoodEntry).flatMap((entry, index) => {
            const timestamp = Date.parse(entry.timestamp);
            if (!Number.isFinite(timestamp)) return [];
            return [{
              id: `local-${index}-${timestamp}`,
              emotion: entry.emotion,
              dateLabel: new Date(timestamp).toLocaleDateString(),
              timestamp,
              source: entry.source === 'journal' ? 'journal' : 'face',
            }];
          });
        }

        if (!isCancelled) {
          setMoodEntries(entries.sort((first, second) => second.timestamp - first.timestamp).slice(0, 10));
        }
      } catch (error) {
        console.error('Unable to load mood entries for the wellness coach:', error);
        if (!isCancelled) setMoodEntryError('Could not load your saved mood entries. You can still get suggestions without them.');
      } finally {
        if (!isCancelled) setIsLoadingMoodEntries(false);
      }
    };

    void loadMoodEntries();
    return () => {
      isCancelled = true;
    };
  }, [includeMoodEntries, user]);

  useEffect(() => {
    if (!breathingActive) return;
    if (breathingRemaining <= 0) {
      setBreathingActive(false);
      setSessionCompleted(true);
      return;
    }

    const timer = window.setTimeout(() => setBreathingRemaining((remaining) => remaining - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [breathingActive, breathingRemaining]);

  const elapsedSeconds = durationMinutes * 60 - breathingRemaining;
  const breathingPhase = breathingActive
    ? getBreathingPhase(elapsedSeconds)
    : sessionCompleted
      ? 'Session complete'
      : 'Ready when you are';

  const startBreathing = () => {
    setBreathingRemaining(durationMinutes * 60);
    setSessionCompleted(false);
    setBreathingActive(true);
  };

  const stopBreathing = () => {
    setBreathingActive(false);
    setBreathingRemaining(0);
    setSessionCompleted(false);
  };

  const generateBreakPlan = async () => {
    setIsGeneratingPlan(true);
    setPlanError('');
    setBreakPlan('');
    try {
      const selectedMoodEntries = includeMoodEntries
        ? moodEntries.filter((entry) => selectedMoodEntryIds.includes(entry.id))
        : [];
      const moodContext = selectedMoodEntries.length > 0
        ? `The user has explicitly selected these mood entries to share: ${selectedMoodEntries
            .map((entry) => `${entry.emotion} (${entry.dateLabel}, ${entry.source === 'journal' ? 'journal' : 'mood check-in'})`)
            .join('; ')}. Use them only as light context; do not infer a diagnosis or repeat private journal text.`
        : 'No mood history was selected to share.';
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{
            role: 'user',
            content: `Act as a supportive personal wellness coach. Create a practical ${durationMinutes}-minute self-care plan. The user says their stress feels ${stressLevel} and prefers ${activityLabels[activityPreference].toLowerCase()}. ${moodContext} Suggest a suitable activity, a simple relaxation or mindfulness exercise, and a gentle break. Keep it concise and actionable, avoid medical claims, and make clear the user can skip anything that does not feel right.`,
          }],
        }),
      });

      const data: { content?: unknown; error?: unknown } = await response.json();
      if (!response.ok) {
        throw new Error(typeof data.error === 'string' ? data.error : 'Could not create a break plan. Please try again.');
      }
      if (typeof data.content !== 'string' || !data.content.trim()) {
        throw new Error('The assistant returned an empty break plan. Please try again.');
      }
      setBreakPlan(data.content);
    } catch (error) {
      console.error('Unable to generate a stress management plan:', error);
      setPlanError(error instanceof Error ? error.message : 'Could not create a break plan. Please try again.');
    } finally {
      setIsGeneratingPlan(false);
    }
  };

  return (
    <main className="relative isolate min-h-screen overflow-hidden px-4 py-6 text-white sm:px-8 sm:py-8">
      <div aria-hidden="true" className="fixed inset-0 -z-10 bg-linear-to-br from-slate-950 via-teal-950 to-cyan-950" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-28 top-24 -z-10 h-96 w-96 rounded-full bg-teal-500/20 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 bottom-0 -z-10 h-96 w-96 rounded-full bg-cyan-500/20 blur-3xl" />

      <div className="relative z-10 mx-auto max-w-6xl">
        <button
          type="button"
          onClick={() => router.push('/')}
          className="mb-6 inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white/85 transition hover:bg-white/20"
        >
          <span aria-hidden="true">←</span>
          Back to home
        </button>

        <header className="mb-7 max-w-3xl">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-teal-200">A moment for you</p>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">AI Stress Management Assistant</h1>
          <p className="mt-3 text-base leading-7 text-white/70">
            Take a pause with guided breathing, mindful moments, and gentle break ideas shaped around your preferences.
          </p>
        </header>

        <div className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
          <section aria-labelledby="breathing-title" className="rounded-3xl border border-white/15 bg-white/10 p-5 shadow-xl shadow-black/10 backdrop-blur-xl sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-teal-200">Guided breathing</p>
                <h2 id="breathing-title" className="mt-1 text-xl font-bold text-white">Make room to reset</h2>
                <p className="mt-1 text-sm text-white/65">Breathe in for 4, hold for 2, then breathe out for 6.</p>
              </div>
              <span className="rounded-full border border-teal-200/20 bg-teal-300/10 px-3 py-1 text-xs font-semibold text-teal-100">{durationMinutes} min</span>
            </div>

            <div className="my-7 flex flex-col items-center">
              <div
                className={`flex h-40 w-40 items-center justify-center rounded-full border border-teal-100/40 bg-linear-to-br from-teal-300/40 to-cyan-400/20 shadow-[0_0_60px_rgba(45,212,191,0.18)] transition-transform duration-1000 ${
                  breathingActive && breathingPhase === 'Breathe in' ? 'scale-110' : breathingActive && breathingPhase === 'Breathe out' ? 'scale-90' : 'scale-100'
                }`}
              >
                <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full border border-white/15 bg-slate-950/60 text-center shadow-sm backdrop-blur">
                  <span className="text-sm font-bold text-teal-100" aria-live="polite">{breathingPhase}</span>
                  <span className="mt-1 font-mono text-lg tabular-nums text-white">{formatTime(breathingRemaining || durationMinutes * 60)}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={startBreathing}
                disabled={breathingActive}
                className="flex-1 rounded-xl bg-teal-300 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-teal-200 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {breathingActive ? 'Breathing in progress' : sessionCompleted ? 'Start another session' : 'Start breathing'}
              </button>
              {breathingActive && (
                <button
                  type="button"
                  onClick={stopBreathing}
                  className="rounded-xl border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-white/85 transition hover:bg-white/10"
                >
                  End session
                </button>
              )}
            </div>
          </section>

          <div className="flex flex-col gap-5">
            <section aria-labelledby="preferences-title" className="rounded-3xl border border-white/15 bg-white/10 p-5 shadow-xl shadow-black/10 backdrop-blur-xl sm:p-6">
              <div className="mb-4">
                <p className="text-xs font-bold uppercase tracking-wide text-teal-200">AI Personalised Wellness Coach</p>
                <h2 id="preferences-title" className="mt-1 text-xl font-bold text-white">Build a self-care plan</h2>
                <p className="mt-1 text-sm leading-5 text-white/65">Suggestions adapt to your preferences and any mood details you choose to share.</p>
              </div>

              <fieldset>
                <legend className="mb-2 text-sm font-semibold text-white/85">Time you have</legend>
                <div className="grid grid-cols-3 gap-2">
                  {[2, 5, 10].map((minutes) => (
                    <button
                      key={minutes}
                      type="button"
                      aria-pressed={durationMinutes === minutes}
                      onClick={() => setDurationMinutes(minutes)}
                      className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                        durationMinutes === minutes
                          ? 'border-teal-200 bg-teal-300 text-slate-950'
                          : 'border-white/20 bg-white/5 text-white/75 hover:bg-white/10'
                      }`}
                    >
                      {minutes} min
                    </button>
                  ))}
                </div>
              </fieldset>

              <label className="mt-4 block text-sm font-semibold text-white/85" htmlFor="activity-preference">
                Preferred activity
              </label>
              <select
                id="activity-preference"
                value={activityPreference}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  if (isActivityPreference(value)) setActivityPreference(value);
                }}
                className="mt-2 w-full rounded-xl border border-white/20 bg-slate-950/50 px-3 py-2.5 text-sm text-white outline-none transition focus:border-teal-300 focus:ring-2 focus:ring-teal-200/20"
              >
                {Object.entries(activityLabels).map(([value, label]) => (
                  <option key={value} value={value} className="bg-slate-900">{label}</option>
                ))}
              </select>

              <fieldset className="mt-4">
                <legend className="mb-2 text-sm font-semibold text-white/85">How are you feeling?</legend>
                <div className="grid grid-cols-3 gap-2">
                  {stressLevels.map((level) => (
                    <button
                      key={level}
                      type="button"
                      aria-pressed={stressLevel === level}
                      onClick={() => setStressLevel(level)}
                      className={`rounded-xl border px-2 py-2 text-xs font-semibold capitalize transition ${
                        stressLevel === level
                          ? 'border-teal-200 bg-teal-300 text-slate-950'
                          : 'border-white/20 bg-white/5 text-white/75 hover:bg-white/10'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="mt-4 rounded-2xl border border-white/10 bg-slate-950/20 p-3">
                <label className="flex cursor-pointer items-start gap-3 text-sm font-semibold text-white/90">
                  <input
                    type="checkbox"
                    checked={includeMoodEntries}
                    onChange={(event) => {
                      const include = event.currentTarget.checked;
                      setIncludeMoodEntries(include);
                      if (!include) setSelectedMoodEntryIds([]);
                    }}
                    className="mt-0.5 h-4 w-4 accent-teal-300"
                  />
                  <span>Choose saved mood entries to share</span>
                </label>
                <p className="mt-2 pl-7 text-xs leading-5 text-white/55">
                  Off by default. Only selected mood labels and dates are sent with your request, never journal text.
                </p>

                {includeMoodEntries && (
                  <div className="mt-3 space-y-2 border-t border-white/10 pt-3">
                    {isLoadingMoodEntries && <p className="text-xs text-white/65">Loading recent mood entries…</p>}
                    {!isLoadingMoodEntries && moodEntries.length === 0 && (
                      <p className="text-xs text-white/65">No saved mood entries were found. You can still get suggestions using your preferences.</p>
                    )}
                    {moodEntries.map((entry) => (
                      <label key={entry.id} className="flex cursor-pointer items-center gap-3 rounded-xl bg-white/5 px-3 py-2 text-sm text-white/80 hover:bg-white/10">
                        <input
                          type="checkbox"
                          checked={selectedMoodEntryIds.includes(entry.id)}
                          onChange={(event) => {
                            const selected = event.currentTarget.checked;
                            setSelectedMoodEntryIds((current) => selected
                              ? [...current, entry.id]
                              : current.filter((id) => id !== entry.id));
                          }}
                          className="h-4 w-4 accent-teal-300"
                        />
                        <span className="flex-1">{entry.emotion}</span>
                        <span className="text-xs text-white/50">{entry.dateLabel}</span>
                      </label>
                    ))}
                    {moodEntryError && <p role="alert" className="text-xs text-rose-200">{moodEntryError}</p>}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={generateBreakPlan}
                disabled={isGeneratingPlan}
                className="mt-5 w-full rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/20 disabled:cursor-wait disabled:opacity-60"
              >
                {isGeneratingPlan ? 'Creating your self-care plan…' : 'Get personalized self-care suggestions'}
              </button>

              {breakPlan && (
                <div role="status" className="mt-4 rounded-2xl border border-teal-200/25 bg-teal-300/10 p-4">
                  <h3 className="text-sm font-bold text-teal-100">Your personalized self-care plan</h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-white/80">{breakPlan}</p>
                </div>
              )}
              {planError && (
                <p role="alert" className="mt-3 rounded-xl border border-rose-200/20 bg-rose-400/10 px-3 py-2 text-sm text-rose-100">{planError}</p>
              )}
            </section>

            <section aria-labelledby="relax-title" className="rounded-3xl border border-white/15 bg-white/10 p-5 shadow-xl shadow-black/10 backdrop-blur-xl sm:p-6">
              <p className="text-xs font-bold uppercase tracking-wide text-teal-200">Quick relaxation</p>
              <h2 id="relax-title" className="mt-1 text-lg font-bold text-white">Try a 30-second reset</h2>
              <ul className="mt-3 space-y-2 text-sm leading-5 text-white/70">
                <li className="flex gap-2"><span className="text-teal-200">•</span><span>Unclench your jaw and let your shoulders drop.</span></li>
                <li className="flex gap-2"><span className="text-teal-200">•</span><span>Look away from your screen and soften your focus.</span></li>
                <li className="flex gap-2"><span className="text-teal-200">•</span><span>Stretch your hands, neck, or back gently.</span></li>
              </ul>
            </section>
          </div>
        </div>

        <section aria-labelledby="mindfulness-title" className="mt-5 rounded-3xl border border-white/15 bg-white/10 p-5 shadow-xl shadow-black/10 backdrop-blur-xl sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-teal-200">Mindfulness exercise</p>
              <h2 id="mindfulness-title" className="mt-1 text-lg font-bold text-white">Ground yourself with your senses</h2>
              <p className="mt-1 text-sm text-white/65">Take it slowly. There is no need to get every answer right.</p>
            </div>
            <button
              type="button"
              onClick={() => setShowGroundingSteps((showing) => !showing)}
              aria-expanded={showGroundingSteps}
              className="shrink-0 rounded-xl border border-teal-200/30 bg-teal-300/10 px-4 py-2.5 text-sm font-semibold text-teal-100 transition hover:bg-teal-300/20"
            >
              {showGroundingSteps ? 'Hide exercise' : 'Start grounding exercise'}
            </button>
          </div>
          {showGroundingSteps && (
            <ol className="mt-4 grid gap-2 border-t border-white/10 pt-4 text-sm text-white/75 sm:grid-cols-5">
              <li><strong className="text-teal-200">5</strong> things you can see</li>
              <li><strong className="text-teal-200">4</strong> things you can feel</li>
              <li><strong className="text-teal-200">3</strong> things you can hear</li>
              <li><strong className="text-teal-200">2</strong> things you can smell</li>
              <li><strong className="text-teal-200">1</strong> thing you can taste</li>
            </ol>
          )}
        </section>

        <p className="mt-4 text-center text-xs text-white/45">
          These activities are for general wellbeing and are not a substitute for professional care.
        </p>
      </div>
    </main>
  );
}
