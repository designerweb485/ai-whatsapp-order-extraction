# AI WhatsApp Order Extraction

AI prepares. Human confirms. System records.

Live demo for turning WhatsApp orders into clean dashboard data with human approval.

## Problem
Many businesses receive orders on WhatsApp. Staff manually reads messages and enters customer, items, quantity, price and total into Excel or ERP. This is slow and error prone.

## Solution
This demo shows a safe AI workflow:
1. Customer sends WhatsApp order
2. WhatsApp Business API webhook receives message in production
3. AI extracts customer, items, quantity, price and total
4. Human reviews and edits extracted order
5. Human approves
6. System records clean order data

Demo uses sample WhatsApp order text. In production, WhatsApp Business API webhook sends orders automatically.

## Features
- Sample WhatsApp orders
- Paste custom WhatsApp order
- AI order extraction
- Confidence and warning checks
- Editable extracted fields
- Human approval before saving
- Saved orders list
- Production workflow explanation
- Book a Discovery Call CTA

## Tech Stack
- Next.js
- TypeScript
- Tailwind CSS
- Google Gemini Flash API
- Groq API backup
- OpenAI API production option
- Vercel deploy

## AI Providers
Primary demo AI: Google Gemini Flash free tier.
Backup: Groq free tier.
Production option: OpenAI API.
Fallback: rule-based parser if AI key is missing or AI fails.

API keys must stay server side in environment variables. Never commit real keys.

## Environment Variables
Copy .env.example to .env.local and add your keys.

GEMINI_API_KEY=
GROQ_API_KEY=
OPENAI_API_KEY=

## Run Locally
npm install
npm run dev

## Build
npm run build

## Deploy
Deploy on Vercel. Add environment variables in Vercel project settings.

## Author
Muhammad Qasim Afzal
Senior Full-Stack Developer for SaaS, ERP and AI Integrations
Portfolio: https://qasim-afzal-portfolio.vercel.app/
GitHub: https://github.com/designerweb485
LinkedIn: https://www.linkedin.com/in/muhammad-qasim-afzal/

## Note
Demo uses sample data only. No real client data is stored or sent.
AI does not directly change money, stock or customer data. Human confirms before system records.
