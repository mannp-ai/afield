"use client";

export default function Error({ reset }: { reset: () => void }) {
  return (
    <main className="safe-x mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5">
      <h1 className="font-serif text-5xl leading-none">We took a wrong turn.</h1>
      <p className="text-pencil">Something on this page broke. Nothing was saved, so starting again loses nothing but this outing’s plan.</p>
      <button className="btn-main self-start" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
