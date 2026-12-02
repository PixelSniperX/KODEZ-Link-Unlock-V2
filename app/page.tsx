import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4">
      <div className="text-center space-y-6 max-w-md">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-kodez-primary/10 border border-kodez-primary/20 mb-2">
          <span className="text-2xl font-bold text-kodez-primary">K</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-white">KODEZ</h1>
        <p className="text-kodez-muted text-lg">Build. Automate. Scale.</p>
        <p className="text-sm text-kodez-muted/80 leading-relaxed">
          Secure content unlock platform. Access content links provided by administrators.
        </p>
        <div className="pt-4">
          <a
            href="https://kodez.dev"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm text-kodez-accent hover:text-kodez-primary transition-colors"
          >
            Visit kodez.dev
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </a>
        </div>
      </div>
      <footer className="absolute bottom-6 text-xs text-kodez-muted/50">
        © {new Date().getFullYear()} KODEZ. All rights reserved.
      </footer>
    </div>
  );
}
