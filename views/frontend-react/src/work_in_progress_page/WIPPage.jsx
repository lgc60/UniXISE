import React from 'react';

export default function ErrorPage() {
  const currentYear = new Date().getFullYear();

  return (
    <div className="min-h-screen font-mono flex flex-col justify-between overflow-x-hidden bg-slate-950 text-slate-100 bg-grid-pattern relative">

      {/* Background Ambient Glows */}
      <div className="fixed top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 sm:w-[500px] sm:h-[500px] bg-cyan-500/10 rounded-full blur-3xl pointer-events-none animate-pulse-glow"></div>
      <div className="fixed bottom-10 right-10 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>

      {/* Top Bar Status Header */}
      <header className="w-full max-w-7xl mx-auto p-6 flex justify-between items-center relative z-10">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/80 border border-slate-800 text-xs text-slate-400 shadow-lg backdrop-blur-md">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
          </span>
          <span className="text-slate-300 font-medium">STATUS: PAGE_RESTRICTED</span>
        </div>

        <div className="text-xs text-slate-500 hidden sm:block">
          // Accesso limitato
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-12 flex flex-col md:flex-row items-center justify-center gap-12 lg:gap-20 relative z-10 my-auto">
        
        {/* Left Column: Rotating Gear / Wheel Component */}
        <div className="relative flex items-center justify-center group">
          
          {/* Outer Orbit Ring */}
          <div className="w-48 h-48 sm:w-64 sm:h-64 lg:w-80 lg:h-80 rounded-full border border-dashed border-cyan-500/30 animate-spin-slow flex items-center justify-center"></div>

          {/* Reverse Rotating Accent Dots */}
          <div className="absolute w-40 h-40 sm:w-52 sm:h-52 lg:w-64 lg:h-64 rounded-full border border-slate-800 animate-spin-reverse flex items-center justify-center">
            <div className="absolute -top-1.5 w-3 h-3 bg-cyan-400 rounded-full shadow-[0_0_10px_#22d3ee]"></div>
            <div className="absolute -bottom-1.5 w-3 h-3 bg-indigo-400 rounded-full shadow-[0_0_10px_#818cf8]"></div>
          </div>

          {/* Central Gear SVG Icon */}
          <div className="absolute inset-0 flex items-center justify-center">
            <svg 
              className="w-24 h-24 sm:w-32 sm:h-32 lg:w-40 lg:h-40 text-cyan-400 animate-spin-slow drop-shadow-[0_0_18px_rgba(34,211,238,0.4)]" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24" 
              xmlns="http://www.w3.org/2000/svg"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth="1.2" 
                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
              ></path>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
            </svg>
          </div>

          {/* Inner Core Glow Dot */}
          <div className="absolute w-4 h-4 bg-cyan-300 rounded-full shadow-[0_0_15px_#67e8f9]"></div>
        </div>

        {/* Right Column: Massive Typography */}
        <div className="flex flex-col text-left">
          <h1 className="text-6xl sm:text-7xl md:text-8xl lg:text-9xl font-extrabold tracking-tight leading-tight select-none">
            <span className="block text-slate-100 hover:text-cyan-400 transition-colors duration-300">WORK</span>
            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-400">IN</span>
            <span className="block text-slate-100 hover:text-indigo-400 transition-colors duration-300">
              PROGRESS<span className="text-cyan-400 cursor-blink inline-block ml-1">_</span>
            </span>
          </h1>

          <p className="mt-6 text-sm sm:text-base text-slate-400 max-w-md font-light leading-relaxed">
            Questa sezione è momentaneamente non disponibile o in fase di lavorazione.
          </p>

          {/* Action Button */}
          <div className="mt-8">
            <button
              onClick={() => window.location.href = '/src/home/index.html'}
              className="px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-cyan-400 text-xs font-semibold tracking-wide transition-all duration-200 hover:border-cyan-500/50 shadow-md flex items-center gap-2 w-fit active:scale-95"
            >
              <span>&larr;</span> Torna alla Home
            </button>
          </div>
        </div>

      </main>

      {/* Footer */}
      <footer className="w-full max-w-7xl mx-auto p-6 text-center text-xs text-slate-600 relative z-10 border-t border-slate-900/60 mt-auto">
        <p>&copy; {currentYear} — Tutti i diritti riservati.</p>
      </footer>

    </div>
  );
}