import { GoogleGenerativeAI } from "@google/generative-ai";

// --- TYPES ---
export interface SkillMeterItem {
    name: string;
    relevance: number; // 0 to 100 for the progress bar
}

export interface SkillDistribution {
    technical_percentage: number;
    soft_percentage: number;
}

export interface InsightData {
    job_title: string;
    career_level: string;
    metadata: {
        region: string;
        source_citation: string;
        last_updated: string;
    };
    skill_distribution: SkillDistribution;
    skill_rankings: SkillMeterItem[]; 
    leadership_experience: string[];
    employee_tenure: string[];
    required_expertise: string[];
    ai_summary?: string; 
}

// --- CONFIG (VITE VERSION) ---
const RAPID_API_KEY = import.meta.env.VITE_RAPID_API_KEY;
const RAPID_API_HOST = import.meta.env.VITE_RAPID_API_HOST || "jsearch.p.rapidapi.com";
const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const CACHE_DURATION_MS = 24 * 60 * 60 * 1000;

// --- AI GENERATOR (GEMINI) ---
async function generateGeminiSummary(jobTitle: string, level: string, skills: string[]): Promise<string> {
    if (!GEMINI_API_KEY) return "AI Summary unavailable (Missing VITE_GEMINI_API_KEY).";

    try {
        const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
        // Using 1.5-flash for speed and reliability
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" }); 

        const prompt = `
            Act as a career coach.
            Role: ${jobTitle} (${level}).
            Top Skills found in real-time data: ${skills.slice(0, 5).join(", ")}.

            Write a concise, high-impact insight (max 100 words) for a candidate targeting this specific level.
            If it's Entry level, focus on learning. If Senior/Manager, focus on leadership and strategy.
        `;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        return response.text();
    } catch (error) {
        console.error("Gemini Error:", error);
        return "AI Analysis temporarily unavailable.";
    }
}

// --- DATA PROCESSOR ---
const processJSearchData = (rawData: any[], title: string, level: string): InsightData => {
    let allSkills: string[] = [];

    // 1. Extract Skills
    rawData.forEach(job => {
        if (job.job_required_skills && Array.isArray(job.job_required_skills)) {
            allSkills.push(...job.job_required_skills);
        } else if (job.job_description) {
            const commonKeywords = ["Python", "Java", "SQL", "React", "AWS", "Communication", "Leadership", "Agile", "Excel", "Project Management", "Strategy", "Budgeting", "Machine Learning", "Data Analysis"];
            commonKeywords.forEach(k => {
                if (job.job_description.toLowerCase().includes(k.toLowerCase())) allSkills.push(k);
            });
        }
    });

    // 2. Count & Rank Skills
    const skillCounts: Record<string, number> = {};
    allSkills.forEach(skill => {
        const clean = skill.trim(); 
        if (clean) skillCounts[clean] = (skillCounts[clean] || 0) + 1;
    });

    const sortedSkills = Object.entries(skillCounts)
        .sort((a, b) => b[1] - a[1]);

    const maxCount = sortedSkills.length > 0 ? sortedSkills[0][1] : 1;

    const skillMeterData: SkillMeterItem[] = sortedSkills.slice(0, 5).map(([name, count]) => ({
        name,
        relevance: Math.round((count / maxCount) * 100)
    }));

    // 3. Tech vs Soft Stats
    const softKeywords = ["Communication", "Leadership", "Team", "Agile", "Management", "Creative", "Problem Solving", "Strategy", "Presentation", "Collaboration"];
    let softCount = 0;
    let techCount = 0;
    allSkills.forEach(s => {
        if (softKeywords.some(k => s.toLowerCase().includes(k.toLowerCase()))) softCount++;
        else techCount++;
    });
    const total = softCount + techCount || 1;
    let techPct = Math.round((techCount / total) * 100);
    // Sanity bounds
    if (techPct < 15) techPct = 50; 
    if (techPct > 95) techPct = 85;

    // 4. Dynamic Tenure Logic (Matching Dropdown Levels)
    let tenureString = "1-3 Years"; // Default
    const lowerLevel = level.toLowerCase();

    if (lowerLevel.includes("entry")) {
        tenureString = "0-2 Years (Early Career)";
    } else if (lowerLevel.includes("middle")) {
        tenureString = "3-5 Years (Mid-Level)";
    } else if (lowerLevel.includes("senior")) {
        tenureString = "5-8 Years (Senior)";
    } else if (lowerLevel.includes("lead") || lowerLevel.includes("manager")) {
        tenureString = "8+ Years (Executive/Lead)";
    }

    // 5. Inferred Attributes
    const leadership = ["Cross-functional Collaboration", "Stakeholder Management", "Mentorship"];
    const expertise = sortedSkills.slice(0, 3).map(s => s[0]); 

    return {
        job_title: title,
        career_level: level,
        metadata: {
            region: "",
            source_citation: `Analyzed ${rawData.length} listings via RapidAPI`,
            last_updated: new Date().toISOString().split('T')[0]
        },
        skill_distribution: { technical_percentage: techPct, soft_percentage: 100 - techPct },
        skill_rankings: skillMeterData,
        leadership_experience: leadership,
        employee_tenure: [tenureString], 
        required_expertise: expertise
    };
};

// --- API CALL ---
export async function fetchJobInsights(jobTitle: string, careerLevel: string): Promise<InsightData> {
    const cacheKey = `job_insights_v7_${jobTitle}_${careerLevel}`; // v7 to force refresh with fixed Tenure logic

    // 1. Check Cache
    try {
        const cachedData = localStorage.getItem(cacheKey);
        if (cachedData) {
            const parsed = JSON.parse(cachedData);
            if (Date.now() - parsed.timestamp < CACHE_DURATION_MS) {
                console.log("⚡ Serving from Local Cache");
                return parsed.data;
            }
        }
    } catch (e) {
        console.warn("Cache error", e);
    }

    if (!RAPID_API_KEY) throw new Error("RapidAPI Key is missing. Check VITE_RAPID_API_KEY.");

    // 2. Fetch Job Data
    console.log(`🌐 Fetching Live: ${jobTitle} (${careerLevel})...`);
    const query = `${jobTitle} ${careerLevel} jobs`; 

    const response = await fetch(`https://${RAPID_API_HOST}/search?query=${encodeURIComponent(query)}&page=1&num_pages=1`, {
        method: 'GET',
        headers: { 
            'X-RapidAPI-Key': RAPID_API_KEY, 
            'X-RapidAPI-Host': RAPID_API_HOST 
        }
    });

    if (response.status === 429) throw new Error("API Quota Exceeded (429).");
    if (!response.ok) throw new Error(`API Error: ${response.status}`);

    const result = await response.json();
    if (!result.data || result.data.length === 0) throw new Error(`No jobs found for "${jobTitle}".`);

    // 3. Process Data
    const processedData = processJSearchData(result.data, jobTitle, careerLevel);

    // 4. Gemini Insight
    try {
        const topSkillNames = processedData.skill_rankings.map(s => s.name);
        processedData.ai_summary = await generateGeminiSummary(jobTitle, careerLevel, topSkillNames);
    } catch (e) {
        console.warn("Gemini failed, skipping summary", e);
    }

    // 5. Cache & Return
    localStorage.setItem(cacheKey, JSON.stringify({
        timestamp: Date.now(),
        data: processedData
    }));

    return processedData;
}