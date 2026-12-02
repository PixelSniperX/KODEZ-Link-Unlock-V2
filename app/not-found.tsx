import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4">
      <div className="text-center space-y-4">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-kodez-primary/10 border border-kodez-primary/20 flex items-center justify-center">
          <span className="text-2xl font-bold text-kodez-primary">K</span>
        </div>
        <h1 className="text-2xl font-bold text-white">Link Not Found</h1>
        <p className="text-kodez-muted text-sm max-w-sm">
          This content link does not exist or is no longer active.
        </p>
        <a
          href="https://kodez.dev"
          className="inline-block mt-4 text-sm text-kodez-accent hover:text-kodez-primary transition-colors"
        >
          Visit kodez.dev
        </a>
      </div>
    </div>
  );
}
