


import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import axios from 'axios';

// Assuming these are correctly defined at the top
const GEMINI_ENDPOINT = process.env.GEMINI_ENDPOINT!;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY!;

export const uploadResumeAI = async (req: Request, res: Response) => {
    try {
        if (!req.file) return res.status(400).json({ error: "No file uploaded" });
    // ✅ FIX: Use a type assertion to inform TypeScript that 'req.file' has a 'path' property.
        const file = req.file as { path: string; originalname: string }; 
        
        const { path: filePath, originalname } = file; // Destructure the path as filePath
        const ext = path.extname(originalname).toLowerCase().replace('.', ''); // Get extension without dot

        // --- STEP 1: Read File Data and Convert to Base64 ---
        const fileBuffer = fs.readFileSync(filePath);
        const base64Data = fileBuffer.toString('base64');
        
        // Map file extension to the required MIME type
        const mimeType = ext === 'pdf' ? 'application/pdf' : 
                         ext === 'docx' ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' :
                         'application/octet-stream'; // Default or other formats

        const promptText = `
Extract the candidate's Name, Email, and Phone from the resume provided in the file.
Also, provide a concise "resumeVerdict" summarizing candidate’s skills and suitability for a Full Stack Developer role.
- Keep verdict balanced: 3–5 sentences, not too short or too long.
- Focus on technical strengths, weaknesses, and overall impression.

Return only valid JSON:
{
  "name": "string or null",
  "email": "string or null",
  "phone": "string or null",
  "resumeVerdict": "short summary text"
}
`;
        
        // --- STEP 2: Build the Multimodal Payload ---
        const payload = {
            contents: [
                {
                    parts: [
                        // Part 1: The File Data
                        {
                            inlineData: {
                                data: base64Data, // The Base64 string
                                mimeType: mimeType, // The correct MIME type
                            },
                        },
                        // Part 2: The Text Prompt
                        {
                            text: promptText,
                        },
                    ],
                },
            ],
            generationConfig: {
                temperature: 0.2,
                maxOutputTokens: 2048, // Increased token limit for safety
            },
        };

        // --- STEP 3: Send Request ---
        const response = await axios.post(
            GEMINI_ENDPOINT,
            payload,
            {
                headers: { "Content-Type": "application/json" },
                params: { key: GEMINI_API_KEY },
            }
        );

        // --- STEP 4: Parse Response (Your existing robust logic) ---
        let aiOutput = response.data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "{}";

        // Clean up markdown code blocks if present (essential for reliable parsing)
        aiOutput = aiOutput
            .replace(/^```json\s*/s, '') 
            .replace(/^```\s*/s, '')
            .replace(/\s*```$/s, '');

        const jsonMatch = aiOutput.match(/\{.*\}/s);
        if (jsonMatch) aiOutput = jsonMatch[0];

        let parsed: { name: string | null; email: string | null; phone: string | null; resumeVerdict?: string };
        try {
            parsed = JSON.parse(aiOutput);
        } catch (err) {
            console.error("❌ Failed to parse AI output:", aiOutput);
            return res.status(500).json({ error: "AI returned invalid JSON" });
        }

        fs.unlinkSync(filePath); // Clean up the uploaded file

        const missingFields = Object.entries(parsed)
            .filter(([k, v]) => !v && k !== "resumeVerdict")
            .map(([k]) => k);

        return res.json({ 
            // ...parsed,
            // missingFields: missingFields
            name:null,
            email:null,
            phone:null,
            resumeVerdict:null
        });
    } catch (err: any) {
        console.error("Gemini API Error:", err.response?.data || err.message);
        return res.status(500).json({ error: "Failed to parse resume via Gemini AI" });
    }
};