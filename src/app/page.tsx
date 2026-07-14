"use client";

import { useState, type FormEvent } from "react";
import GeneratedLandingPage from "@/components/GeneratedLandingPage";
import type { LandingPageData } from "@/types/landing-page";

type GenerationState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; data: LandingPageData };

export default function Home() {
  const [description, setDescription] = useState("");
  const [state, setState] = useState<GenerationState>({ status: "idle" });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!description.trim() || state.status === "loading") return;

    setState({ status: "loading" });

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }),
      });

      const body = await response.json();

      if (!response.ok) {
        setState({ status: "error", message: body.error ?? "Something went wrong." });
        return;
      }

      setState({ status: "success", data: body.landingPage });
    } catch {
      setState({ status: "error", message: "Couldn't reach the server. Check your connection and try again." });
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 dark:bg-black">
      <section className="mx-auto w-full max-w-2xl px-6 py-16 sm:px-10">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          AI Landing Page Generator
        </h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Describe your startup or product. Claude will design and write a complete landing page for it.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. A subscription box that ships rare, single-origin coffee beans from small farms directly to home baristas."
            rows={5}
            maxLength={4000}
            disabled={state.status === "loading"}
            className="w-full resize-none rounded-xl border border-zinc-300 bg-white p-4 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-zinc-900 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:border-zinc-100"
          />
          <button
            type="submit"
            disabled={!description.trim() || state.status === "loading"}
            className="self-start rounded-full bg-zinc-900 px-6 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            {state.status === "loading" ? "Generating…" : "Generate"}
          </button>
        </form>

        {state.status === "loading" && (
          <div className="mt-6 flex items-center gap-3 text-sm text-zinc-500 dark:text-zinc-400">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-600 dark:border-zinc-700 dark:border-t-zinc-300" />
            Designing your landing page…
          </div>
        )}

        {state.status === "error" && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
            {state.message}
          </div>
        )}
      </section>

      {state.status === "success" && (
        <div className="border-t border-zinc-200 dark:border-zinc-800">
          <GeneratedLandingPage data={state.data} />
        </div>
      )}
    </div>
  );
}
