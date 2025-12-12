import JobInsightGenerator from '@/components/job-insight-generator';
import React from 'react';

// This is a Server Component by default
export default function Home() {
    return (
        <div className="min-h-screen bg-slate-900 text-slate-200">
            <div className="container mx-auto px-4 py-8 max-w-6xl">
                {/* HEADER */}
                <header className="text-center mb-10">
                    <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-cyan-400 to-blue-500 text-transparent bg-clip-text mb-4">
                        AI Job Market Insights
                    </h1>
                    <p className="text-slate-400 text-lg">
                        Real-time data analysis for graduates and job seekers.
                    </p>
                </header>

                {/* MAIN CONTENT (Client Component) */}
                <main>
                    <JobInsightGenerator />
                </main>

                {/* FOOTER */}
                <footer className="mt-20 border-t border-slate-800 pt-8 text-center text-slate-500 text-sm">
                    <p>© 2025 ETAMU BUSA 521 Group 1.</p>
                </footer>
            </div>
        </div>
    );
}