"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function updateOption(index: number, value: string) {
    setOptions((current) =>
      current.map((option, i) => i === index ? value : option)
    );
  }

  function addOption() {
    if (options.length >= 6) return;
    setOptions((current) => [...current, ""]);
  }

  function removeOption(index: number) {
    if (options.length <= 2) return;

    setOptions((current) =>
      current.filter((_, i) => i !== index)
    );
  }

  async function createPoll() {
    setError("");

    const cleanQuestion = question.trim();
    const cleanOptions = options.map((option) => option.trim());

    if (cleanQuestion.length < 3) {
      setError("Question must be at least 3 characters.");
      return;
    }

    if (cleanOptions.some((option) => !option)) {
      setError("Please fill in all options.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/polls", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question: cleanQuestion,
          options: cleanOptions,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to create poll");
      }

      router.push(`/poll/${data.poll.id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-12">
      <div className="mx-auto max-w-xl">

        <header className="mb-10 text-center">
          <div className="mb-3 text-sm font-semibold tracking-widest text-indigo-600">
            REALTIME POLL
          </div>

          <h1 className="text-4xl font-bold text-slate-900">
            Create a Poll
          </h1>

          <p className="mt-3 text-slate-500">
            Ask a question and collect votes in real time.
          </p>
        </header>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">

          <label className="mb-2 block font-semibold text-slate-800">
            Your question
          </label>

          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="What would you like to ask?"
            maxLength={200}
            rows={3}
            className="w-full rounded-xl border border-slate-300 p-3 text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />

          <div className="mb-6 mt-2 text-right text-xs text-slate-400">
            {question.length}/200
          </div>

          <div className="mb-3 flex items-center justify-between">
            <label className="font-semibold text-slate-800">
              Poll options
            </label>

            <span className="text-xs text-slate-400">
              2–6 options
            </span>
          </div>

          <div className="space-y-3">
            {options.map((option, index) => (
              <div key={index} className="flex gap-2">
                <input
                  type="text"
                  value={option}
                  onChange={(e) =>
                    updateOption(index, e.target.value)
                  }
                  placeholder={`Option ${index + 1}`}
                  maxLength={80}
                  className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />

                {options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeOption(index)}
                    aria-label={`Remove option ${index + 1}`}
                    className="rounded-lg px-3 text-slate-400 hover:bg-red-50 hover:text-red-500"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addOption}
            disabled={options.length >= 6}
            className="mt-4 text-sm font-semibold text-indigo-600 hover:text-indigo-800 disabled:opacity-40"
          >
            + Add another option
          </button>

          {error && (
            <div className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={createPoll}
            disabled={loading}
            className="mt-8 w-full rounded-xl bg-indigo-600 px-5 py-3.5 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Creating Poll..." : "Create Poll"}
          </button>

        </section>

        <p className="mt-6 text-center text-xs text-slate-400">
          Create. Share. Vote. See results instantly.
        </p>

      </div>
    </main>
  );
}
