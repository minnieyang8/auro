"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return <main className="canvas flex flex-col items-center justify-center gap-4 p-4"><h1 className="text-xl font-semibold">Something went wrong.</h1><button className="btn" onClick={reset}>Try again</button></main>;
}
