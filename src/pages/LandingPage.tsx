import React from 'react';
import { Cloud, ArrowRight, CheckCircle2 } from 'lucide-react';

interface LandingPageProps {
  onGetStarted: () => void;
  onSignIn: () => void;
  onQuickDemo: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onGetStarted, onSignIn, onQuickDemo }) => {
  return (
    <div className="min-h-screen bg-white flex flex-col" id="clyro-landing-page">
      {/* Landing Header */}
      <header className="bg-[#131921] border-b border-slate-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-lg bg-[#ff9900] flex items-center justify-center text-slate-950 font-black shadow-xs">
              <Cloud className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-xl font-black text-white tracking-tight">CLYRO</span>
              <span className="hidden sm:inline-block ml-3 text-xs text-slate-400 font-medium">
                Cloud Cost. Smarter Decisions.
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <button
              id="landing-signin-nav-btn"
              onClick={onSignIn}
              className="px-4 py-2 text-sm font-semibold text-slate-300 hover:text-white transition-colors"
            >
              Sign In
            </button>
            <button
              id="landing-getstarted-nav-btn"
              onClick={onGetStarted}
              className="px-4 py-2 text-sm font-bold rounded-lg bg-[#ff9900] hover:bg-[#e68a00] text-slate-950 transition-colors shadow-xs"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      {/* Main Hero Section */}
      <main className="flex-1 flex items-center justify-center bg-white">
        <section className="py-16 sm:py-24 w-full">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
            {/* Center / Top: CLYRO */}
            <h1 className="text-5xl sm:text-6xl font-black text-slate-950 tracking-tight" id="landing-main-title">
              CLYRO
            </h1>

            {/* Below it: Tagline */}
            <p className="mt-3 text-2xl sm:text-3xl font-extrabold text-[#ff9900] tracking-tight" id="landing-tagline">
              &ldquo;Cloud Cost. Smarter Decisions.&rdquo;
            </p>

            {/* Short description */}
            <p className="mt-6 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed" id="landing-description">
              Monitor AWS spending, detect abnormal cost increases, understand probable causes, forecast future costs, and make smarter cloud decisions.
            </p>

            {/* Buttons */}
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                id="landing-getstarted-main-btn"
                onClick={onGetStarted}
                className="w-full sm:w-auto px-8 py-3.5 text-base font-extrabold rounded-lg bg-[#ff9900] hover:bg-[#e68a00] text-slate-950 transition-all shadow-md flex items-center justify-center space-x-2"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4 stroke-[3]" />
              </button>

              <button
                id="landing-signin-main-btn"
                onClick={onSignIn}
                className="w-full sm:w-auto px-8 py-3.5 text-base font-bold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors border border-slate-300"
              >
                Sign In
              </button>

              <button
                id="landing-demo-quick-btn"
                onClick={onQuickDemo}
                className="w-full sm:w-auto px-6 py-3.5 text-sm font-semibold rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 transition-colors"
                title="Instant access with pre-seeded demo metrics"
              >
                Explore Live Demo
              </button>
            </div>

            {/* Trust badges */}
            <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-500 font-medium">
              <span className="flex items-center">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 mr-1.5" />
                Z-Score Statistical Anomaly Engine (|Z| ≥ 2.0)
              </span>
              <span className="flex items-center">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 mr-1.5" />
                Multi-Factor Root-Cause Ranking
              </span>
              <span className="flex items-center">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 mr-1.5" />
                Amazon-Inspired High Contrast Theme
              </span>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-[#131921] border-t border-slate-800 text-slate-400 py-8 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2 text-white font-bold">
            <Cloud className="w-4 h-4 text-[#ff9900]" />
            <span>CLYRO</span>
            <span className="text-slate-500 font-normal">| Cloud Cost. Smarter Decisions.</span>
          </div>
          <p>© 2026 CLYRO. All rights reserved. Amazon Web Services and AWS are trademarks of Amazon.com, Inc.</p>
        </div>
      </footer>
    </div>
  );
};
