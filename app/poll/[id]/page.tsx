"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase/client";

type PollOption = {
  id: string;
  option_text: string;
  vote_count: number;
};

type Poll = {
  id: string;
  question: string;
  created_at: string;
  options: PollOption[];
};

function PollContent() {
  const params = useParams<{ id: string }>();
  const pollId = params.id;

  const [poll, setPoll] = useState<Poll | null>(null);
  const [selectedOption, setSelectedOption] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [hasVoted, setHasVoted] = useState(false);
  const [error, setError] = useState("");
  const [realtimeStatus, setRealtimeStatus] = useState("connecting");
  const [copied, setCopied] = useState(false);

  // Load poll and subscribe to database changes
  useEffect(() => {
    let active = true;

    // Keep updates received while the initial request is loading
    const pendingUpdates = new Map<string, number>();

    async function loadPoll() {
      try {
        const response = await fetch(
          `/api/polls/${pollId}`,
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Failed to load poll");
        }

        if (!active) return;

        const fetchedPoll = data.poll as Poll;

        // Apply any Realtime updates received during loading
        fetchedPoll.options = fetchedPoll.options.map((option) => ({
          ...option,
          vote_count:
            pendingUpdates.get(option.id) ?? option.vote_count,
        }));

        setPoll(fetchedPoll);
        setError("");
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error ? err.message : "Something went wrong"
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    // Subscribe before fetching initial data
    const channel = supabaseBrowser
      .channel(`poll-options-${pollId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "options",
          filter: `poll_id=eq.${pollId}`,
        },
        (payload) => {
          const updatedOption = payload.new as {
            id: string;
            vote_count: number;
          };

          pendingUpdates.set(
            updatedOption.id,
            updatedOption.vote_count
          );

          if (!active) return;

          // Update only the option that changed
          setPoll((current) => {
            if (!current) return current;

            return {
              ...current,
              options: current.options.map((option) =>
                option.id === updatedOption.id
                  ? {
                      ...option,
                      vote_count: updatedOption.vote_count,
                    }
                  : option
              ),
            };
          });
        }
      )
      .subscribe((status) => {
        if (!active) return;

        if (status === "SUBSCRIBED") {
          setRealtimeStatus("live");
        } else if (
          status === "CHANNEL_ERROR" ||
          status === "TIMED_OUT" ||
          status === "CLOSED"
        ) {
          setRealtimeStatus("offline");
        }
      });

    void loadPoll();

    return () => {
      active = false;
      void supabaseBrowser.removeChannel(channel);
    };
  }, [pollId]);

  // Submit vote
  async function submitVote() {
    if (!selectedOption || submitting || hasVoted) return;

    setSubmitting(true);
    setError("");

    try {
      const response = await fetch(
        `/api/polls/${pollId}/vote`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            optionId: selectedOption,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 409) {
          setHasVoted(true);
        }

        throw new Error(data.error || "Failed to submit vote");
      }

      setHasVoted(true);

      // Get the latest results after voting
      const refreshResponse = await fetch(
        `/api/polls/${pollId}`,
        { cache: "no-store" }
      );

      if (refreshResponse.ok) {
        const refreshData = await refreshResponse.json();
        setPoll(refreshData.poll);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setSubmitting(false);
    }
  }

  // Copy poll link
  async function copyPollLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      setError("Unable to copy link. Please copy the URL manually.");
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-500">
        Loading poll...
      </main>
    );
  }

  if (!poll) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-900">
            Poll not found
          </h1>
          <p className="mt-2 text-slate-500">{error}</p>
          <Link
            href="/"
            className="mt-5 inline-block text-indigo-600 hover:underline"
          >
            Create a new poll
          </Link>
        </div>
      </main>
    );
  }

  const totalVotes = poll.options.reduce(
    (total, option) => total + option.vote_count,
    0
  );

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-12">
      <div className="mx-auto max-w-xl">

        <header className="mb-8 flex items-center justify-between">
          <Link
            href="/"
            className="font-bold tracking-wide text-indigo-600"
          >
            REALTIME POLL
          </Link>

          <div className="flex items-center gap-2 text-xs font-medium">
            <span
              className={`h-2 w-2 rounded-full ${
                realtimeStatus === "live"
                  ? "bg-green-500"
                  : realtimeStatus === "connecting"
                  ? "bg-yellow-400"
                  : "bg-red-500"
              }`}
            />
            {realtimeStatus === "live"
              ? "Live"
              : realtimeStatus === "connecting"
              ? "Connecting..."
              : "Offline"}
          </div>
        </header>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">

          <div className="mb-6">
            <p className="mb-3 text-sm font-medium text-indigo-600">
              COMMUNITY POLL
            </p>

            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              {poll.question}
            </h1>

            <p className="mt-3 text-sm text-slate-500">
              {totalVotes} {totalVotes === 1 ? "vote" : "votes"}
            </p>
          </div>

          <div className="space-y-3">
            {poll.options.map((option) => {
              const percentage =
                totalVotes > 0
                  ? Math.round(
                      (option.vote_count / totalVotes) * 100
                    )
                  : 0;

              const isSelected =
                selectedOption === option.id;

              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setSelectedOption(option.id)}
                  disabled={hasVoted || submitting}
                  className={`w-full rounded-xl border p-4 text-left transition ${
                    isSelected
                      ? "border-indigo-500 bg-indigo-50"
                      : "border-slate-200 bg-white hover:border-indigo-300"
                  } ${
                    hasVoted
                      ? "cursor-default"
                      : "cursor-pointer"
                  }`}
                >
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                          isSelected
                            ? "border-indigo-600 bg-indigo-600"
                            : "border-slate-300"
                        }`}
                      >
                        {isSelected && (
                          <span className="h-2 w-2 rounded-full bg-white" />
                        )}
                      </span>

                      <span className="font-medium text-slate-800">
                        {option.option_text}
                      </span>
                    </div>

                    <span className="shrink-0 text-sm font-semibold text-slate-600">
                      {option.vote_count} ({percentage}%)
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-500 transition-all duration-500"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {error && (
            <div className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {hasVoted ? (
            <div className="mt-6 rounded-xl bg-green-50 p-4 text-center">
              <p className="font-semibold text-green-700">
                You have voted!
              </p>
              <p className="mt-1 text-sm text-green-600">
                Thanks for sharing your opinion.
              </p>
            </div>
          ) : (
            <button
              type="button"
              onClick={submitVote}
              disabled={!selectedOption || submitting}
              className="mt-6 w-full rounded-xl bg-indigo-600 px-5 py-3.5 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {submitting ? "Submitting..." : "Submit Vote"}
            </button>
          )}

          <button
            type="button"
            onClick={copyPollLink}
            className="mt-4 w-full rounded-xl border border-slate-200 px-5 py-3 font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            {copied ? "Link Copied!" : "Copy Poll Link"}
          </button>

        </section>

        <p className="mt-6 text-center text-xs text-slate-400">
          Share this poll with friends and see results update live.
        </p>

      </div>
    </main>
  );
}

export default function PollPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-500">
          Loading poll...
        </main>
      }
    >
      <PollContent />
    </Suspense>
  );
}
