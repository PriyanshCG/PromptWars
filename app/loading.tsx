export default function Loading() {
  return (
    <div className="min-h-dvh bg-canvas text-ink woven-bg flex items-center justify-center px-4">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 rounded-full border-2 border-subtle border-t-accent animate-spin" />
        <p className="font-mono text-xs uppercase tracking-widest text-stone">
          Loading...
        </p>
      </div>
    </div>
  );
}
