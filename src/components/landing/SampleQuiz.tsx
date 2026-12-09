"use client";

import Link from "next/link";
import { useEffect, useState, useTransition, type CSSProperties } from "react";
import { startQuiz, submitQuiz, type SubmitQuizResult } from "@/app/actions";
import type { PublicQuestion } from "@/server/modules/content/question-bank";
import { STORAGE_KEYS } from "@/lib/consent";
import { trackEvent } from "@/lib/analytics";
import { attributionForEvent } from "@/lib/track-client";
import { Gauge } from "./Gauge";

type Scored = Extract<SubmitQuizResult, { status: "scored" }>;

type State =
  | { phase: "intro" }
  | { phase: "unavailable" }
  | {
      phase: "answering";
      questions: PublicQuestion[];
      includesUnreviewed: boolean;
      index: number;
      answers: Record<string, number>;
    }
  | { phase: "results"; score: Scored; includesUnreviewed: boolean };

const LETTERS = ["A", "B", "C", "D", "E"];
const QUIZ_LENGTH = 10;
const step = (i: number) => ({ "--i": i }) as CSSProperties;

export function SampleQuiz() {
  const [state, setState] = useState<State>({ phase: "intro" });
  const [dir, setDir] = useState<"next" | "back">("next");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function begin() {
    setError(null);
    startTransition(async () => {
      try {
        const res = await startQuiz(attributionForEvent());
        if (res.status === "unavailable") setState({ phase: "unavailable" });
        else {
          trackEvent("quiz_started", { questions: res.questions.length });
          setDir("next");
          setState({
            phase: "answering",
            questions: res.questions,
            includesUnreviewed: res.includesUnreviewed,
            index: 0,
            answers: {},
          });
        }
      } catch {
        setError("The quiz couldn't load. Please try again.");
      }
    });
  }

  function finish(answers: Record<string, number>, includesUnreviewed: boolean) {
    setError(null);
    startTransition(async () => {
      try {
        const res = await submitQuiz(answers, attributionForEvent());
        if (res.status === "error") {
          setError(res.message);
          return;
        }
        trackEvent("quiz_completed", {
          correct: res.correctCount,
          total: res.totalCount,
          percent: res.totalCount ? Math.round((res.correctCount / res.totalCount) * 100) : 0,
        });
        if (res.resultId) sessionStorage.setItem(STORAGE_KEYS.quizResultId, res.resultId);
        setState({ phase: "results", score: res, includesUnreviewed });
        document.getElementById("quiz")?.scrollIntoView({ behavior: "smooth" });
      } catch {
        setError("Your answers couldn't be scored. Please try again.");
      }
    });
  }

  return (
    <section id="quiz" className="scroll-mt-16 bg-face">
      <div className="mx-auto max-w-5xl px-4 py-14 sm:px-5 sm:py-20">
        <h2 data-reveal className="text-[clamp(2.75rem,9vw,4rem)] font-extrabold">
          Free 10-question sample quiz
        </h2>
        <p data-reveal style={step(1)} className="mt-4 max-w-[40rem] text-slate">
          A short sample of our practice questions. It is not a copy of the official exam, and your
          score is not a prediction of your result.
        </p>

        <div
          data-reveal
          style={step(2)}
          className="mt-10 overflow-hidden rounded-md border-2 border-navy bg-face shadow-[0_30px_60px_-30px_rgba(26,54,93,0.5)]"
        >
          {state.phase === "intro" && (
            <div className="grid items-center gap-8 p-6 sm:grid-cols-[13rem_1fr] sm:p-10">
              <Gauge
                id="quiz-intro-gauge"
                value={0}
                max={QUIZ_LENGTH}
                unit="answered"
                className="mx-auto w-40 sm:w-full"
              />
              <div>
                <ul className="space-y-2 text-lg">
                  <li>10 multiple-choice questions</li>
                  <li>About 5 minutes, no sign-up</li>
                  <li>Explanations and sources for every answer at the end</li>
                </ul>
                <button
                  type="button"
                  onClick={begin}
                  disabled={pending}
                  className="press mt-7 w-full rounded-sm bg-orange px-7 py-4 text-lg font-bold text-navy-deep hover:bg-orange-soft disabled:opacity-60 sm:w-auto"
                >
                  {pending ? "Loading…" : "Start the quiz"}
                </button>
              </div>
            </div>
          )}

          {state.phase === "unavailable" && (
            <div className="grid items-center gap-8 p-6 sm:grid-cols-[11rem_1fr] sm:p-10">
              <Gauge
                id="quiz-closed-gauge"
                value={0}
                max={QUIZ_LENGTH}
                unit="not open yet"
                className="mx-auto w-32 opacity-80 sm:w-full"
              />
              <div className="fade-up">
                <p className="font-display text-3xl font-extrabold">
                  The sample quiz isn&rsquo;t open yet.
                </p>
                <p className="mt-3 text-slate">
                  Our first questions are still going through technical review. We only publish a
                  question after a reviewer has checked it against its source.
                </p>
                <Link
                  href="/#waitlist"
                  className="press mt-6 inline-block rounded-sm bg-navy px-6 py-3.5 font-bold text-face hover:bg-navy-soft"
                >
                  Email me when it opens
                </Link>
              </div>
            </div>
          )}

          {state.phase === "answering" && (
            <Answering
              state={state}
              dir={dir}
              pending={pending}
              onSelect={(key, option) =>
                setState({ ...state, answers: { ...state.answers, [key]: option } })
              }
              onMove={(index) => {
                setDir(index > state.index ? "next" : "back");
                setState({ ...state, index });
              }}
              onFinish={() => finish(state.answers, state.includesUnreviewed)}
            />
          )}

          {state.phase === "results" && (
            <Results
              score={state.score}
              includesUnreviewed={state.includesUnreviewed}
              onRetake={() => {
                setState({ phase: "intro" });
                begin();
              }}
            />
          )}

          {error && (
            <p
              role="alert"
              className="border-t-2 border-bad bg-bad-tint px-6 py-4 font-bold text-bad sm:px-10"
            >
              {error}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function DraftBanner() {
  return (
    <p className="border-b-2 border-dashed border-orange bg-[#fff4ee] px-5 py-3 text-[0.95rem] sm:px-8">
      <strong>Development preview:</strong> these are unreviewed draft questions (status Needs
      Review). They are never shown in production until a reviewer approves them.
    </p>
  );
}

function Answering({
  state,
  dir,
  pending,
  onSelect,
  onMove,
  onFinish,
}: {
  state: Extract<State, { phase: "answering" }>;
  dir: "next" | "back";
  pending: boolean;
  onSelect: (key: string, option: number) => void;
  onMove: (index: number) => void;
  onFinish: () => void;
}) {
  const { questions, index, answers } = state;
  const q = questions[index];
  const total = questions.length;
  const answeredCount = Object.keys(answers).length;
  const isLast = index === total - 1;

  return (
    <div>
      {state.includesUnreviewed && <DraftBanner />}
      <div className="grid sm:grid-cols-[13rem_1fr]">
        {/* Progress: the gauge needle climbs with each answer. */}
        <div className="flex items-center gap-4 border-b border-rule bg-paper px-5 py-4 sm:flex-col sm:items-stretch sm:border-r sm:border-b-0 sm:px-6 sm:py-8">
          <div
            role="progressbar"
            aria-label="Questions answered"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={answeredCount}
            aria-valuetext={`${answeredCount} of ${total} answered`}
            className="w-20 shrink-0 sm:w-full"
          >
            <Gauge
              id="quiz-progress-gauge"
              value={answeredCount}
              max={total}
              unit="answered"
              compact
              className="w-full sm:hidden"
            />
            <Gauge
              id="quiz-progress-gauge-lg"
              value={answeredCount}
              max={total}
              unit="answered"
              className="hidden w-full sm:block"
            />
          </div>
          <div className="sm:mt-5 sm:text-center">
            <p className="font-display text-2xl font-extrabold">
              Question {index + 1} of {total}
            </p>
            <p className="text-sm text-slate">{q.categoryName}</p>
          </div>
        </div>

        <div className="overflow-hidden p-5 sm:p-8">
          <fieldset key={q.key} className={dir === "next" ? "slide-next" : "slide-back"}>
            <legend className="text-xl leading-snug font-bold sm:text-[1.35rem]">{q.stem}</legend>
            <div className="mt-5 space-y-3">
              {q.options.map((text, i) => {
                const selected = answers[q.key] === i;
                return (
                  <label
                    key={i}
                    className={`press flex min-h-14 cursor-pointer items-center gap-4 rounded-sm border-2 p-3.5 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-orange ${
                      selected
                        ? "border-navy bg-navy text-face shadow-[0_10px_24px_-12px_rgba(26,54,93,0.8)]"
                        : "border-rule hover:border-navy/50 hover:bg-paper"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`q-${q.key}`}
                      className="sr-only"
                      checked={selected}
                      onChange={() => onSelect(q.key, i)}
                    />
                    <span
                      aria-hidden
                      key={selected ? "on" : "off"}
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-full font-display text-lg font-extrabold ${
                        selected
                          ? "pop bg-orange text-navy-deep"
                          : "border-2 border-rule text-slate"
                      }`}
                    >
                      {LETTERS[i]}
                    </span>
                    <span>{text}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="mt-7 flex items-center gap-3">
            <button
              type="button"
              onClick={() => onMove(index - 1)}
              disabled={index === 0}
              className="press rounded-sm border-2 border-rule px-5 py-3.5 font-bold text-navy hover:border-navy disabled:invisible"
            >
              Back
            </button>
            {isLast ? (
              <button
                type="button"
                onClick={onFinish}
                disabled={pending || answeredCount < total}
                className="press flex-1 rounded-sm bg-orange px-5 py-3.5 font-bold text-navy-deep hover:bg-orange-soft disabled:opacity-50 sm:flex-none"
              >
                {pending
                  ? "Scoring…"
                  : answeredCount < total
                    ? `Answer all questions (${answeredCount}/${total})`
                    : "See my results"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onMove(index + 1)}
                disabled={answers[q.key] === undefined}
                className="press flex-1 rounded-sm bg-navy px-8 py-3.5 font-bold text-face hover:bg-navy-soft disabled:opacity-40 sm:flex-none"
              >
                Next
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Results({
  score,
  includesUnreviewed,
  onRetake,
}: {
  score: Scored;
  includesUnreviewed: boolean;
  onRetake: () => void;
}) {
  // Start the needle at zero, then let it swing to the score.
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setShown(score.correctCount), 350);
    return () => clearTimeout(t);
  }, [score.correctCount]);

  return (
    <div>
      {includesUnreviewed && <DraftBanner />}
      <div className="flip-up grid items-center gap-6 bg-navy p-6 text-face sm:grid-cols-[13rem_1fr] sm:p-10">
        <Gauge
          id="quiz-score-gauge"
          value={shown}
          max={score.totalCount}
          unit="correct"
          className="mx-auto w-40 drop-shadow-[0_20px_30px_rgba(0,0,0,0.35)] sm:w-full"
        />
        <div>
          <p className="text-orange-soft">Your score</p>
          <p className="font-display text-7xl leading-none font-extrabold" data-testid="quiz-score">
            {score.correctCount} / {score.totalCount}
          </p>
          <p className="mt-4 max-w-[34rem] text-face/80">
            This sample is too short to predict an exam result. The official exam&rsquo;s length,
            time limit and passing score have not been confirmed by NJDOL, so we don&rsquo;t state
            them.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/#waitlist"
              className="press rounded-sm bg-orange px-6 py-3.5 text-center font-bold text-navy-deep hover:bg-orange-soft"
            >
              Get notified when the full question bank opens
            </Link>
            <button
              type="button"
              onClick={onRetake}
              className="press rounded-sm border-2 border-face/40 px-6 py-3.5 font-bold hover:border-face"
            >
              Retake the quiz
            </button>
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-8">
        <h3 className="text-3xl font-extrabold">Review your answers</h3>
        <ol className="mt-5 space-y-5">
          {score.results.map((r, n) => (
            <li
              key={r.key}
              style={step(n)}
              className={`fade-up rounded-sm border-2 border-l-8 p-5 ${
                r.isCorrect ? "border-ok/30 border-l-ok" : "border-bad/25 border-l-bad"
              }`}
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <span className="font-bold text-slate">
                  {n + 1}. {r.categoryName}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-bold ${
                    r.isCorrect ? "bg-ok-tint text-ok" : "bg-bad-tint text-bad"
                  }`}
                >
                  {r.isCorrect ? "Correct" : "Incorrect"}
                </span>
              </div>
              <p className="mt-2 text-lg font-bold">{r.stem}</p>
              <ul className="mt-3 space-y-2">
                {r.options.map((o, i) => {
                  const isAnswer = i === r.correctIndex;
                  const isPicked = i === r.selectedIndex;
                  return (
                    <li
                      key={i}
                      className={`rounded-sm border p-3 text-[0.95rem] ${
                        isAnswer
                          ? "border-ok/40 bg-ok-tint"
                          : isPicked
                            ? "border-bad/40 bg-bad-tint"
                            : "border-rule"
                      }`}
                    >
                      <span className="font-bold">
                        {LETTERS[i]}. {o.text}
                      </span>
                      {(isAnswer || isPicked) && (
                        <span
                          className={`ml-2 text-sm font-bold ${isAnswer ? "text-ok" : "text-bad"}`}
                        >
                          {isAnswer ? "Correct answer" : "Your answer"}
                          {isAnswer && isPicked ? ", your answer" : ""}
                        </span>
                      )}
                      {o.rationale && (isAnswer || isPicked) && (
                        <span className="mt-1 block text-slate">{o.rationale}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 text-[0.95rem]">
                <strong>Explanation:</strong> {r.explanation}
              </p>
              <p className="mt-2 text-sm text-slate">
                Sources: {r.sources.map((s) => `${s.label}, ${s.locator}`).join("; ")}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
