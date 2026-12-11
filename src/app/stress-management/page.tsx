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
  const [gardenGameActive, setGardenGameActive] = useState(false);
  const [gardenGameRemaining, setGardenGameRemaining] = useState(30);
  const [gardenScore, setGardenScore] = useState(0);
  const [gardenFlowerPosition, setGardenFlowerPosition] = useState({ x: 50, y: 50 });
  const [gardenGameMessage, setGardenGameMessage] = useState('Start a round and collect flowers at your own pace.');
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

  useEffect(() => {
    if (!gardenGameActive) return;
    if (gardenGameRemaining <= 0) {
      setGardenGameActive(false);
      setGardenGameMessage('Lovely work — your garden is blooming.');
      return;
    }

    const timer = window.setTimeout(() => setGardenGameRemaining((remaining) => remaining - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [gardenGameActive, gardenGameRemaining]);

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

  const startGardenGame = () => {
    setGardenScore(0);
    setGardenGameRemaining(30);
    setGardenGameActive(true);
    setGardenGameMessage('Take your time. Each flower is a small moment of calm.');
    setGardenFlowerPosition({ x: 50, y: 50 });
  };

  const collectGardenFlower = () => {
    if (!gardenGameActive) return;
    setGardenScore((score) => score + 1);
    setGardenGameMessage('One gentle moment at a time.');
    setGardenFlowerPosition({
      x: 14 + Math.random() * 72,
      y: 18 + Math.random() * 64,
    });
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
    <main className="relative isolate min-h-screen overflow-hidden bg-[#f3f8f6] px-4 py-4 text-slate-800 sm:px-6 sm:py-5">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,rgba(45,180,146,0.12),transparent_42%),linear-gradient(135deg,#f3f8f6,#edf5f2)]" />

      <div className="relative z-10 mx-auto max-w-5xl">
        <button
          type="button"
          onClick={() => router.push('/')}
          className="mb-3 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm transition hover:border-teal-300 hover:text-teal-800"
        >
          <span aria-hidden="true">←</span>
          Back to home
        </button>

        <header className="mb-4 max-w-2xl">
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.2em] text-teal-700">A moment for you</p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">AI Stress Management Assistant</h1>
          <p className="mt-1.5 text-sm leading-5 text-slate-600">
            Take a pause with guided breathing, mindful moments, and gentle break ideas shaped around your preferences.
          </p>
        </header>

        <div className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
          <section aria-labelledby="breathing-title" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_8px_24px_rgba(27,65,56,0.07)] sm:p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wide text-teal-700">Guided breathing</p>
                <h2 id="breathing-title" className="mt-1 text-lg font-bold text-slate-900">Make room to reset</h2>
                <p className="mt-1 text-xs text-slate-600">Breathe in for 4, hold for 2, then breathe out for 6.</p>
              </div>
              <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-[10px] font-bold text-teal-800">{durationMinutes} min</span>
            </div>

            <div className="my-4 flex flex-col items-center">
              <div
                className={`flex h-32 w-32 items-center justify-center rounded-full border border-teal-200 bg-gradient-to-br from-teal-100 to-cyan-50 shadow-[0_8px_28px_rgba(45,180,146,0.14)] transition-transform duration-1000 ${
                  breathingActive && breathingPhase === 'Breathe in' ? 'scale-110' : breathingActive && breathingPhase === 'Breathe out' ? 'scale-90' : 'scale-100'
                }`}
              >
                <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full border border-white bg-white/90 text-center shadow-sm">
                  <span className="text-xs font-bold text-teal-800" aria-live="polite">{breathingPhase}</span>
                  <span className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-800">{formatTime(breathingRemaining || durationMinutes * 60)}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={startBreathing}
                disabled={breathingActive}
                className="flex-1 rounded-lg bg-teal-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {breathingActive ? 'Breathing in progress' : sessionCompleted ? 'Start another session' : 'Start breathing'}
              </button>
              {breathingActive && (
                <button
                  type="button"
                  onClick={stopBreathing}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  End session
                </button>
              )}
            </div>
          </section>

          <div className="flex flex-col gap-4">
            <section aria-labelledby="preferences-title" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_8px_24px_rgba(27,65,56,0.07)]">
              <div className="mb-3">
                <p className="text-[10px] font-bold uppercase tracking-wide text-teal-700">AI Personalised Wellness Coach</p>
                <h2 id="preferences-title" className="mt-1 text-lg font-bold text-slate-900">Build a self-care plan</h2>
                <p className="mt-1 text-xs leading-4 text-slate-600">Suggestions adapt to your preferences and any mood details you choose to share.</p>
              </div>

              <fieldset>
                <legend className="mb-1.5 text-xs font-semibold text-slate-700">Time you have</legend>
                <div className="grid grid-cols-3 gap-2">
                  {[2, 5, 10].map((minutes) => (
                    <button
                      key={minutes}
                      type="button"
                      aria-pressed={durationMinutes === minutes}
                      onClick={() => setDurationMinutes(minutes)}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                        durationMinutes === minutes
                          ? 'border-teal-700 bg-teal-700 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {minutes} min
                    </button>
                  ))}
                </div>
              </fieldset>

              <label className="mt-3 block text-xs font-semibold text-slate-700" htmlFor="activity-preference">
                Preferred activity
              </label>
              <select
                id="activity-preference"
                value={activityPreference}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  if (isActivityPreference(value)) setActivityPreference(value);
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              >
                {Object.entries(activityLabels).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>

              <fieldset className="mt-3">
                <legend className="mb-1.5 text-xs font-semibold text-slate-700">How are you feeling?</legend>
                <div className="grid grid-cols-3 gap-2">
                  {stressLevels.map((level) => (
                    <button
                      key={level}
                      type="button"
                      aria-pressed={stressLevel === level}
                      onClick={() => setStressLevel(level)}
                      className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold capitalize transition ${
                        stressLevel === level
                          ? 'border-teal-700 bg-teal-700 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <label className="flex cursor-pointer items-start gap-2.5 text-xs font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={includeMoodEntries}
                    onChange={(event) => {
                      const include = event.currentTarget.checked;
                      setIncludeMoodEntries(include);
                      if (!include) setSelectedMoodEntryIds([]);
                    }}
                    className="mt-0.5 h-4 w-4 accent-teal-700"
                  />
                  <span>Choose saved mood entries to share</span>
                </label>
                <p className="mt-1.5 pl-6 text-[11px] leading-4 text-slate-500">
                  Off by default. Only selected mood labels and dates are sent with your request, never journal text.
                </p>

                {includeMoodEntries && (
                  <div className="mt-3 space-y-1.5 border-t border-slate-200 pt-3">
                    {isLoadingMoodEntries && <p className="text-xs text-slate-500">Loading recent mood entries…</p>}
                    {!isLoadingMoodEntries && moodEntries.length === 0 && (
                      <p className="text-xs text-slate-500">No saved mood entries were found. You can still get suggestions using your preferences.</p>
                    )}
                    {moodEntries.map((entry) => (
                      <label key={entry.id} className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 hover:bg-teal-50">
                        <input
                          type="checkbox"
                          checked={selectedMoodEntryIds.includes(entry.id)}
                          onChange={(event) => {
                            const selected = event.currentTarget.checked;
                            setSelectedMoodEntryIds((current) => selected
                              ? [...current, entry.id]
                              : current.filter((id) => id !== entry.id));
                          }}
                          className="h-4 w-4 accent-teal-700"
                        />
                        <span className="flex-1">{entry.emotion}</span>
                        <span className="text-[10px] text-slate-500">{entry.dateLabel}</span>
                      </label>
                    ))}
                    {moodEntryError && <p role="alert" className="text-xs text-rose-700">{moodEntryError}</p>}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={generateBreakPlan}
                disabled={isGeneratingPlan}
                className="mt-3 w-full rounded-lg bg-teal-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-teal-800 disabled:cursor-wait disabled:opacity-60"
              >
                {isGeneratingPlan ? 'Creating your self-care plan…' : 'Get personalized self-care suggestions'}
              </button>

              {breakPlan && (
                <div role="status" className="mt-3 rounded-xl border border-teal-200 bg-teal-50 p-3">
                  <h3 className="text-xs font-bold text-teal-900">Your personalized self-care plan</h3>
                  <p className="mt-1.5 whitespace-pre-wrap text-xs leading-5 text-slate-700">{breakPlan}</p>
                </div>
              )}
              {planError && (
                <p role="alert" className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">{planError}</p>
              )}
            </section>

            <section aria-labelledby="relax-title" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_8px_24px_rgba(27,65,56,0.07)]">
              <p className="text-[10px] font-bold uppercase tracking-wide text-teal-700">Quick relaxation</p>
              <h2 id="relax-title" className="mt-1 text-base font-bold text-slate-900">Try a 30-second reset</h2>
              <ul className="mt-2 space-y-1.5 text-xs leading-4 text-slate-600">
                <li className="flex gap-2"><span className="text-teal-700">•</span><span>Unclench your jaw and let your shoulders drop.</span></li>
                <li className="flex gap-2"><span className="text-teal-700">•</span><span>Look away from your screen and soften your focus.</span></li>
                <li className="flex gap-2"><span className="text-teal-700">•</span><span>Stretch your hands, neck, or back gently.</span></li>
              </ul>
            </section>
          </div>
        </div>

        <section aria-labelledby="mindfulness-title" className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_8px_24px_rgba(27,65,56,0.07)]">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wide text-teal-700">Mindfulness exercise</p>
              <h2 id="mindfulness-title" className="mt-1 text-base font-bold text-slate-900">Ground yourself with your senses</h2>
              <p className="mt-1 text-xs text-slate-600">Take it slowly. There is no need to get every answer right.</p>
            </div>
            <button
              type="button"
              onClick={() => setShowGroundingSteps((showing) => !showing)}
              aria-expanded={showGroundingSteps}
              className="shrink-0 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 transition hover:bg-teal-100"
            >
              {showGroundingSteps ? 'Hide exercise' : 'Start grounding exercise'}
            </button>
          </div>
          {showGroundingSteps && (
            <ol className="mt-3 grid gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600 sm:grid-cols-5">
              <li><strong className="text-teal-800">5</strong> things you can see</li>
              <li><strong className="text-teal-800">4</strong> things you can feel</li>
              <li><strong className="text-teal-800">3</strong> things you can hear</li>
              <li><strong className="text-teal-800">2</strong> things you can smell</li>
              <li><strong className="text-teal-800">1</strong> thing you can taste</li>
            </ol>
          )}
        </section>

          <section aria-labelledby="garden-game-title" className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_8px_24px_rgba(27,65,56,0.07)]">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wide text-teal-700">A little mindful play</p>
                <h2 id="garden-game-title" className="mt-1 text-base font-bold text-slate-900">Calm Garden</h2>
                <p className="mt-1 text-xs text-slate-600">Collect drifting flowers in a gentle 30-second reset. There is no wrong pace.</p>
              </div>
              <div className="flex items-center gap-3 text-xs font-semibold text-slate-600">
                <span>Flowers <strong className="text-teal-800">{gardenScore}</strong></span>
                <span aria-label={`${gardenGameRemaining} seconds remaining`} className="font-mono tabular-nums text-slate-800">
                  {formatTime(gardenGameRemaining)}
                </span>
              </div>
            </div>

            <div
              role="region"
              aria-label="Calm Garden game board"
              className="relative mt-3 h-40 overflow-hidden rounded-xl border border-emerald-100 bg-gradient-to-b from-sky-50 via-emerald-50 to-green-100"
            >
              <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-7 bg-emerald-200/50" />
              <div aria-hidden="true" className="absolute bottom-3 left-[12%] text-lg opacity-50">🌱</div>
              <div aria-hidden="true" className="absolute bottom-4 right-[14%] text-xl opacity-50">🌿</div>
              <button
                type="button"
                onClick={collectGardenFlower}
                disabled={!gardenGameActive}
                aria-label="Collect the flower"
                className={`absolute z-10 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-3xl transition-[left,top,transform] duration-700 ease-in-out focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-300 disabled:cursor-default ${
                  gardenGameActive ? 'cursor-pointer hover:scale-110 active:scale-95' : 'cursor-default'
                }`}
                style={{ left: `${gardenFlowerPosition.x}%`, top: `${gardenFlowerPosition.y}%` }}
              >
                🌸
              </button>
              {!gardenGameActive && (
                <p className="absolute inset-x-16 top-1/2 -translate-y-1/2 text-center text-xs font-medium text-emerald-900/70">
                  {gardenGameRemaining === 0 ? 'Your garden is blooming.' : 'A quiet moment, ready when you are.'}
                </p>
              )}
            </div>

            <div className="mt-3 flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
              <p role="status" aria-live="polite" className="text-xs text-slate-600">{gardenGameMessage}</p>
              <button
                type="button"
                onClick={startGardenGame}
                className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2"
              >
                {gardenGameActive ? 'Restart round' : gardenGameRemaining === 0 ? 'Play again' : 'Start game'}
              </button>
            </div>
          </section>

        <p className="mt-3 text-center text-[10px] text-slate-500">
          These activities are for general wellbeing and are not a substitute for professional care.
        </p>
      </div>
    </main>
  );
}
