"use client";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <main id="main" className="mx-auto grid flex-1 content-center gap-3 px-5 py-20 text-center"><h1 className="font-display text-3xl font-semibold">Something went wrong</h1><p className="text-muted-foreground">Your documents are safe in this browser. Try again.</p><p><button className="min-h-11 rounded-lg bg-primary px-4 text-primary-foreground" onClick={reset}>Try again</button></p></main>;
}
