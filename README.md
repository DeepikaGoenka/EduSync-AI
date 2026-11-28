# EduSync AI
AI-powered syllabus-aligned learning and lecture generator.
Upload your notes (PDF/image) → ask questions, take quizzes, and watch a generated video lecture. Runs fully on a local laptop.

## Features
- **Ask AI (RAG):** answers only from your uploaded notes, says "not covered" otherwise
- **Quiz:** auto-generated from definitions in your notes
- **Video lecture:** narrated slides built into an MP4
- **Private and free:** local models via Ollama, no paid API

## Tech stack
React + Vite • Spring Boot (Java) • Ollama (qwen2.5:3b, nomic-embed-text) • Apache PDFBox + OCR • edge-tts • Java2D + FFmpeg

## How to run
1. Install Java, Node.js, Ollama, FFmpeg
2. `ollama pull qwen2.5:3b` and `ollama pull nomic-embed-text`
3. Backend: `cd backend` then `mvnw.cmd spring-boot:run` (runs on port 8081)
4. Frontend: `cd frontend` then `npm install` then `npm run dev`
5. Open the localhost link shown by Vite

## Screenshots
(add images from docs/screenshots)

## Authors
Deepika Goenka and Bhoomi Rajput
Guide: Dr. Manvi Siwach, J. C. Bose University of Science & Technology, YMCA, Faridabad