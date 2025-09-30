import type { Request, Response } from "express";
import axios from "axios";


// Assuming these are correctly defined at the top
const GEMINI_ENDPOINT = process.env.GEMINI_ENDPOINT!;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY!;

export const generateQuestions = async (req: Request, res: Response) => {
    try {
        const role = "Full Stack Developer";

        const prompt = `
Generate 6 interview questions for a candidate applying as a ${role}.
- 2 Easy, 2 Medium, 2 Hard
- Include difficulty in each question
- Output only JSON array like:
[
  { "question": "question text", "difficulty": "Easy/Medium/Hard" }
]
`;
        
        const payload = {
            contents: [
                {
                    parts: [
                        { text: prompt },
                    ],
                },
            ],
            generationConfig: {
                temperature: 0.3,
                maxOutputTokens: 2048, // Increased for safety
                responseMimeType: "application/json", 
            },
        };

        const response = await axios.post(
            GEMINI_ENDPOINT,
            payload,
            {
                headers: {
                    "Content-Type": "application/json",
                },
                params: {
                    key: GEMINI_API_KEY,
                },
            }
        );

        // Retrieve and clean output
        let aiOutput = response.data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "[]";
        
        aiOutput = aiOutput
            .replace(/^```json\s*/s, '') 
            .replace(/^```\s*/s, '')
            .replace(/\s*```$/s, '');

        // Safely close incomplete array for parsing
        if (aiOutput.startsWith('[') && !aiOutput.endsWith(']')) {
            aiOutput += ']';
        }
        
        let questions: any[];
        try {
            questions = JSON.parse(aiOutput);
        } catch (err) {
            console.error("❌ Failed to parse AI output:", aiOutput);
            return res.status(500).json({ error: "AI returned invalid JSON" });
        }

        // Add ID based on array index
        const questionsWithIds = questions.map((q, index) => ({
            ...q,
            id: index + 1
        }));

        return res.json({ questions: questionsWithIds });
    } catch (err: any) {
        console.error("Gemini API Error:", err.response?.data || err.message);
        return res.status(500).json({ error: "Failed to generate questions via Gemini AI" });
    }
};