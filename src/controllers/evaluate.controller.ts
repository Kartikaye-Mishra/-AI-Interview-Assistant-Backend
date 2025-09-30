import type { Request, Response } from "express";
import axios from "axios";


const GEMINI_ENDPOINT = process.env.GEMINI_ENDPOINT!;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY!;

// const sampleRes =
export const evaluateAnswers = async (req: Request, res: Response) => {


    try {
        const role =  "Full Stack Developer";
        const resumeVerdict: string = req.body.resumeVerdict || "";
        const answers = req.body.answers;

     

        if (!answers || !Array.isArray(answers) || answers.length === 0) {
            return res.status(400).json({ error: "No answers provided" });
        }

        // The prompt structure is good for instruction following
        const prompt = `
You are an interviewer evaluating a candidate for role: ${role}.

Candidate resume summary:
"${resumeVerdict}"

There are 6 questions with fixed weights:
- 2 Easy → 10 points each (20 total)
- 2 Medium → 15 points each (30 total)
- 2 Hard → 25 points each (50 total)

For each candidate answer:
- Assign a score out of its weight (Easy max 10, Medium max 15, Hard max 25)
- Provide a concise justification like: "Clear structure and relevant examples. Could expand on edge cases and performance considerations."

Finally:
- Combine resumeVerdict with question performance to produce a final composite score (out of 100) and a short final summary highlighting strengths and weaknesses.
- Provide results for each question and final verdict.

Return ONLY JSON strictly in this format:
{
  "results": [
    { "question": "...", "difficulty": "Easy/Medium/Hard", "score": 0, "justification": "..." }
  ],
  "totalScore": 0,
  "finalVerdict": "Concise summary combining resume and question performance"
}

Candidate answers:
${JSON.stringify(answers)}
`;

        // --- FIXED PAYLOAD STRUCTURE ---
        const payload = {
            contents: [
                {
                    parts: [
                        { text: prompt }, // Text-only content part
                    ],
                },
            ],
            generationConfig: {
                temperature: 0.3,
                maxOutputTokens: 5000,
                // Setting responseMimeType to application/json strongly encourages the model to output valid JSON.
                responseMimeType: "application/json", 
            },
        };

        const response = await axios.post(
            GEMINI_ENDPOINT,
            payload, // Send the correct payload structure
            {
                headers: {
                    // ❌ REMOVED: "Authorization: Bearer ..." - Incorrect for Gemini
                    "Content-Type": "application/json",
                },
                // ✅ ADDED: Pass API key as 'key' query parameter (REQUIRED)
                params: {
                    key: GEMINI_API_KEY,
                },
            }
        );

        // --- FIXED RESPONSE PARSING ---
        // Access the response text from the correct path
        let aiOutput = response.data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "{}";
        
        // Use JSON mode cleaning for maximum reliability
        aiOutput = aiOutput
            .replace(/^```json\s*/s, '') 
            .replace(/^```\s*/s, '')
            .replace(/\s*```$/s, '');

        let parsed;
        try {
            parsed = JSON.parse(aiOutput);

            // Merge original answers with AI output
const resultsWithAnswers = (parsed.results || []).map((r:any, idx:any) => ({
    question: r.question,
    answer: answers[idx]?.answer || "Unanswered", // attach original answer
    difficulty: r.difficulty,
    aiScore: r.score,
    aiJustification: r.justification,
}));

// Ensure totalScore and finalVerdict exist
const totalScore = parsed.totalScore ?? resultsWithAnswers.reduce((acc:any, r:any) => acc + (r.aiScore || 0), 0);
const finalVerdict = parsed.finalVerdict ?? resumeVerdict; // fallback to resumeVerdict if AI didn't return

return res.json({
    results: resultsWithAnswers,
    totalScore,
    finalVerdict,
});
        } catch (err) {
            console.error("❌ Failed to parse AI output:", aiOutput);
            return res.status(500).json({ error: "AI returned invalid JSON" });
        }

    } catch (err: any) {
        // Log the actual API error data for better debugging
        console.error("❌ Gemini API error:", err.response?.data || err.message || err);
        return res.status(500).json({ error: "Failed to evaluate answers via Gemini AI" });
    }
};