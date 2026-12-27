"use client";
import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => { Sentry.captureException(error); }, [error]);
  return <main className="canvas flex flex-col items-center justify-center gap-4 p-4"><h1 className="text-xl font-semibold">Something went wrong.</h1><button className="btn" onClick={reset}>Try again</button></main>;
}
