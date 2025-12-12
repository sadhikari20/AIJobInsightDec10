"use client";
 
import React, { useState, useRef, useEffect } from 'react';
import Chart from 'chart.js/auto';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import { fetchJobInsights, InsightData, SkillMeterItem } from '../services/job-service';
 
Chart.register(ChartDataLabels);
 
const JOB_TITLES = ["Data Scientist", "Data Analyst", "Business Analyst", "Business Intelligence Analyst", "Data Engineer", "Machine Learning", "AI Engineer"];
const JOB_LEVELS = ["Entry", "Middle", "Senior", "Lead/Manager Level"];
 
// --- ICONS ---
const ChartIcon = () => <svg className="h-6 w-6 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" /></svg>;
const AIIcon = () => <svg className="h-6 w-6 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>;
const SkillIcon = () => <svg className="h-6 w-6 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
const LeaderIcon = () => <svg className="h-6 w-6 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>;
const ClockIcon = () => <svg className="h-6 w-6 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
const BadgeIcon = () => <svg className="h-6 w-6 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" /></svg>;
 
export default function JobInsightGenerator() {
    const [jobTitle, setJobTitle] = useState(JOB_TITLES[0]);
    const [jobLevel, setJobLevel] = useState(JOB_LEVELS[0]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [insights, setInsights] = useState<InsightData | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const chartRef = useRef<Chart | null>(null);
 
    // Chart Effect
    useEffect(() => {
        if (insights && canvasRef.current) {
            if (chartRef.current) chartRef.current.destroy();
            const ctx = canvasRef.current.getContext('2d');
            if (ctx) {
                chartRef.current = new Chart(ctx, {
                    type: 'doughnut', // Switched to Doughnut for modern look
                    data: {
                        labels: ['Technical', 'Soft Skills'],
                        datasets: [{
                            data: [insights.skill_distribution.technical_percentage, insights.skill_distribution.soft_percentage],
                            backgroundColor: ['rgba(34, 211, 238, 0.9)', 'rgba(71, 85, 105, 0.5)'], // Cyan-400 & Slate-600
                            borderColor: ['#0f172a', '#0f172a'],
                            borderWidth: 0,
                        }]
                    },
                    options: {
                        responsive: true,
                        cutout: '70%',
                        plugins: {
                            legend: { position: 'bottom', labels: { color: '#cbd5e1', padding: 20 } },
                            datalabels: { color: '#ffffff', font: { weight: 'bold', size: 14 }, formatter: (v) => `${v}%` }
                        }
                    }
                });
            }
        }
        return () => { if (chartRef.current) chartRef.current.destroy(); };
    }, [insights]);
 
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);
        setInsights(null);
        try {
            const data = await fetchJobInsights(jobTitle, jobLevel);
            setInsights(data);
        } catch (err: any) {
            setError(err.message || 'Failed to fetch data.');
        } finally {
            setIsLoading(false);
        }
    };
 
    return (
        <div className="w-full animate-fade-in">
            {/* FORM SECTION */}
            <div className="bg-slate-800/80 backdrop-blur-sm p-6 rounded-xl shadow-xl border border-slate-700 mb-8">
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-2">Job Title</label>
                            <select value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} disabled={isLoading} className="w-full bg-slate-900 border border-slate-600 rounded-lg py-3 px-4 text-white focus:ring-2 focus:ring-cyan-500 outline-none transition">
                                {JOB_TITLES.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-2">Level</label>
                            <select value={jobLevel} onChange={(e) => setJobLevel(e.target.value)} disabled={isLoading} className="w-full bg-slate-900 border border-slate-600 rounded-lg py-3 px-4 text-white focus:ring-2 focus:ring-cyan-500 outline-none transition">
                                {JOB_LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
                            </select>
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading} className="w-full bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold py-3 px-4 rounded-lg shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-[1.01]">
                        {isLoading ? 'Analyzing Global Data...' : 'Generate Market Insights'}
                    </button>
                </form>
            </div>
 
            {/* ERROR DISPLAY */}
            {error && (
                <div className="bg-red-900/30 border border-red-500/50 text-red-200 p-4 rounded-lg text-center mb-8 backdrop-blur-sm">
                    ⚠️ {error}
                </div>
            )}
 
            {/* RESULTS DASHBOARD */}
            {insights && (
                <div className="animate-fade-in space-y-6">
                    
                    {/* INFO BANNER */}
                    <div className="flex flex-col md:flex-row justify-between items-center bg-blue-900/20 border border-blue-500/20 rounded-lg p-4 text-sm">
                        <span className="text-cyan-200 font-semibold flex items-center gap-2">
                            <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
                        </span>
                        <span className="text-slate-400 mt-2 md:mt-0 italic">{insights.metadata.source_citation}</span>
                    </div>
 
                    {/* AI SUMMARY CARD (GEMINI) */}
                    <div className="bg-gradient-to-br from-purple-900/40 to-slate-900/40 border border-purple-500/30 p-6 rounded-xl shadow-lg relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-10"><AIIcon /></div>
                        <div className="flex items-center gap-3 mb-3">
                            <div className="bg-purple-900/50 p-2 rounded-lg"><AIIcon /></div>
                            <h3 className="text-lg font-bold text-purple-200">AI Career Coach Insight</h3>
                        </div>
                        <p className="text-slate-300 leading-relaxed italic border-l-4 border-purple-500 pl-4">
                            "{insights.ai_summary || "Analyzing skills for summary..."}"
                        </p>
                    </div>
 
                    {/* MAIN GRID */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        
                        {/* 1. CHART CARD */}
                        <div className="bg-slate-800/50 p-6 rounded-xl border border-slate-700 flex flex-col items-center justify-center">
                            <div className="flex items-center gap-2 mb-6">
                                <ChartIcon />
                                <h3 className="font-bold text-slate-200">Skill Distribution</h3>
                            </div>
                            <div className="relative w-48 h-48">
                                <canvas ref={canvasRef}></canvas>
                            </div>
                        </div>
 
                        {/* 2. SKILLS METER CARD */}
                        <div className="bg-slate-800/50 p-6 rounded-xl border border-slate-700 lg:col-span-2">
                            <div className="flex items-center gap-3 mb-6">
                                <SkillIcon />
                                <h3 className="font-bold text-slate-200">Top In-Demand Skills Meter</h3>
                            </div>
                            <div className="space-y-4">
                                {insights.skill_rankings.map((skill, index) => (
                                    <div key={index} className="group">
                                        <div className="flex justify-between text-sm mb-1">
                                            <span className="text-slate-300 font-medium">{skill.name}</span>
                                            <span className="text-cyan-400">{skill.relevance}% Match</span>
                                        </div>
                                        <div className="w-full bg-slate-700 rounded-full h-2.5 overflow-hidden">
                                            <div
                                                className="bg-gradient-to-r from-cyan-500 to-blue-500 h-2.5 rounded-full transition-all duration-1000 ease-out group-hover:from-cyan-400 group-hover:to-blue-400"
                                                style={{ width: `${skill.relevance}%` }}
                                            ></div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
 
                    {/* SECONDARY GRID (RESTORED FEATURES) */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        
                        {/* LEADERSHIP */}
                        <div className="bg-slate-800/50 p-5 rounded-xl border border-slate-700 hover:border-cyan-500/50 transition">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="p-2 bg-slate-700 rounded-lg"><LeaderIcon /></div>
                                <h3 className="font-semibold text-slate-200">Leadership</h3>
                            </div>
                            <ul className="text-sm text-slate-400 space-y-2 list-disc list-inside">
                                {insights.leadership_experience.map((item, i) => <li key={i}>{item}</li>)}
                            </ul>
                        </div>
 
                        {/* TENURE */}
                        <div className="bg-slate-800/50 p-5 rounded-xl border border-slate-700 hover:border-cyan-500/50 transition">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="p-2 bg-slate-700 rounded-lg"><ClockIcon /></div>
                                <h3 className="font-semibold text-slate-200">Avg. Tenure</h3>
                            </div>
                            <p className="text-2xl font-bold text-white mt-2">{insights.employee_tenure[0]}</p>
                            <p className="text-xs text-slate-500 mt-1">Based on current openings</p>
                        </div>
 
                        {/* EXPERTISE */}
                        <div className="bg-slate-800/50 p-5 rounded-xl border border-slate-700 hover:border-cyan-500/50 transition">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="p-2 bg-slate-700 rounded-lg"><BadgeIcon /></div>
                                <h3 className="font-semibold text-slate-200">Core Expertise</h3>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {insights.required_expertise.map((tag, i) => (
                                    <span key={i} className="px-3 py-1 bg-cyan-900/30 text-cyan-300 border border-cyan-500/30 rounded-full text-xs font-medium">
                                        {tag}
                                    </span>
                                ))}
                            </div>
                        </div>
 
                    </div>
                </div>
            )}
        </div>
    );
}
 