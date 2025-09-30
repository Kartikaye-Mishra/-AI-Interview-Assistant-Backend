import * as dotenv from 'dotenv';
dotenv.config(); 

import express from "express";
import cors from "cors";
import resumeRoutes from "./routes/resume.routes"
import interviewRoutes from "./routes/interview.routes";
import evaluationRoutes from "./routes/evaluate.routes";



const app = express();

const PORT = process.env.PORT || 5000;

// Middlewares
app.use(cors());
app.use(express.json());



// If you also send URL-encoded form data
app.use(express.urlencoded({ extended: true }));
// Health-check / Ping route
app.get("/ping", (req, res) => {
  res.status(200).json({ message: "Server is alive 🚀" });
});

app.use("/api/resume", resumeRoutes);

app.use("/api/interview", interviewRoutes);

app.use("/api/evaluate", evaluationRoutes);


app.listen(PORT, () =>
  console.log(`🚀 API Server running at http://localhost:${PORT}`)
);

export default app;
