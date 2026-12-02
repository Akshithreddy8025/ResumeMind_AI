# 🚀 ResumeMind AI

> AI-Powered Resume Analyzer Platform with ATS Scoring, Company Matching, Skill Intelligence & One-Page Resume Builder

---

## 🌟 Overview

**ResumeMind AI** is a modern AI-powered resume analysis platform designed to help students, freshers, and job seekers optimize their resumes for ATS systems and company-specific roles.

The platform analyzes uploaded PDF resumes using AI and provides detailed insights such as ATS score, company match score, missing skills, hiring probability, strengths, weaknesses, and improvement suggestions.

ResumeMind AI also helps users create a cleaner **one-page ATS-friendly resume** by asking for confirmed skills, projects, achievements, education, certifications, experience, and role-specific details.

Built with a premium SaaS-style interface, ResumeMind AI delivers a professional and interactive user experience.

---

## 🌐 Live Links

### Frontend

```txt
https://resumemind-ai-alpha.vercel.app
```

### Backend

The backend is an internal Vercel service. Public API routes are available on the
frontend domain under `/api/*`.

### Backend Health Check

```txt
/api/health
```

---

## ✨ Features

### 🔐 Authentication System

- Email and password authentication
- Google sign-in using Firebase
- Persistent login sessions
- Protected dashboard and service routes
- Users must login before accessing main platform features

---

### 📄 AI Resume Analyzer

Upload resumes in PDF format and get:

- ATS resume score
- Company compatibility score
- Combined resume score
- Hiring probability
- Project strength score
- Overall resume readiness level
- AI-generated resume summary
- ATS score explanation
- Company match explanation
- AI improvement suggestions
- Resume strengths and weaknesses
- Missing skills and matched skills
- Extra resume skills

---

### 📊 Dynamic Skill Analytics

Interactive analytics are generated based on:

- Uploaded resume skills
- Job description keywords
- Selected company
- Selected role

Charts include:

- Skill match bar graphs
- Skill category strength analysis
- Missing skills analysis
- Detected skills overview

---

### 🏢 Company-Based Matching

ResumeMind AI supports role-based analysis for multiple companies including:

- Google
- Microsoft
- Amazon
- OpenAI
- Meta
- Netflix
- Apple
- Adobe
- NVIDIA
- Infosys
- TCS
- Accenture
- Deloitte
- Uber
- Spotify
- Swiggy
- Flipkart
- And more

---

### 💼 Supported Roles

- AI Engineer
- ML Engineer
- Data Scientist
- Full Stack Developer
- Frontend Developer
- Backend Developer
- DevOps Engineer
- Cloud Engineer
- Cyber Security Analyst
- Software Engineer
- Product Manager
- UI/UX Designer
- Blockchain Developer

---

### 🧾 AI Resume Rebuilder

After resume analysis, users can generate an improved resume by answering structured questions about:

- Skills
- Projects
- Education
- Certifications
- Achievements
- Experience
- Target role
- Target company
- Job description requirements

The generated resume is based only on confirmed user information and avoids fake skills, fake achievements, and unsupported claims.

---

### 📥 One-Page Resume Download

ResumeMind AI supports downloading optimized resumes in clean professional templates.

The generated resume follows company resume rules:

- Single-page resume format
- ATS-friendly structure
- Clean professional layout
- No tables
- No images
- No icons
- No progress bars
- Clear section headings
- Role-specific keywords
- Short impact-focused bullet points
- Proper A4 print ratio

---

## 🧩 Resume Creation Rules

ResumeMind AI follows standard resume rules used for company applications.

### For Students and Freshers

- Resume should preferably be one page
- Use only real skills and real project experience
- Add 2–3 strong projects
- Keep bullet points short and impact-focused
- Add measurable achievements where possible
- Avoid unnecessary personal details
- Avoid fake internships or fake work experience
- Highlight role-relevant technical skills

### ATS-Friendly Rules

The resume avoids:

- Complex tables
- Heavy graphics
- Images
- Icons
- Text boxes
- Unreadable fonts
- Over-designed layouts

The resume uses:

- Standard headings
- Clean formatting
- Simple bullet points
- Readable font size
- Role-specific keywords
- Proper spacing and margins

---

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | Next.js, React |
| Backend | Node.js, Express.js |
| Authentication | Firebase Authentication |
| AI Engine | Gemini AI |
| Charts | Recharts |
| File Upload | React Dropzone, Multer |
| Resume Parsing | PDF-Parse |
| Styling | Custom CSS, Glassmorphism UI |
| Deployment | Vercel Services (`client` + `server`) |

---

## 📁 Project Structure

```txt
AI-platform/
│
├── client/
│   ├── app/
│   │   ├── analyzer/
│   │   ├── company-match/
│   │   ├── dashboard/
│   │   ├── login/
│   │   ├── profile/
│   │   ├── signup/
│   │   ├── template/
│   │   ├── globals.css
│   │   ├── layout.js
│   │   └── page.js
│   │
│   ├── components/
│   │   ├── ATSCard.jsx
│   │   ├── AuthGuard.jsx
│   │   ├── AuthProvider.jsx
│   │   ├── FAQ.jsx
│   │   ├── Footer.jsx
│   │   ├── Navbar.jsx
│   │   ├── OptimizedResumePreview.jsx
│   │   ├── ResumeBuilderWizard.jsx
│   │   ├── SkillChart.jsx
│   │   └── UploadBox.jsx
│   │
│   ├── data/
│   │   └── companyRoles.js
│   │
│   ├── lib/
│   │   ├── api.js
│   │   └── firebase.js
│   │
│   └── package.json
│
├── server/
│   ├── data/
│   │   └── skills.js
│   │
│   ├── services/
│   │   ├── geminiService.js
│   │   └── resumeBuilderService.js
│   │
│   ├── utils/
│   │   ├── scoreCalculator.js
│   │   └── skillExtractor.js
│   │
│   ├── uploads/
│   ├── index.js
│   └── package.json
│
├── README.md
└── .gitignore
```

---

## ⚙️ Installation & Setup

### 1️⃣ Clone Repository

```bash
git clone https://github.com/Akshithreddy8025/ResumeMind-AI.git
```

```bash
cd ResumeMind-AI
```

---

### 2️⃣ Frontend Setup

```bash
cd client
npm install
npm run dev
```

Frontend runs on:

```txt
http://localhost:3000
```

---

### 3️⃣ Backend Setup

Open another terminal:

```bash
cd server
npm install
npm run dev
```

Backend runs on:

```txt
http://localhost:5000
```

The backend requires Node.js 22 or newer for the selected Firebase Admin SDK.

---

## 🔑 Environment Variables

### Client Environment Variables

Create:

```txt
client/.env.local
```

For local development:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

This variable is used only during local development. In production, browser requests
use same-origin `/api/*` paths and are routed to the backend service by the root
`vercel.json`.

---

### Server Environment Variables

Create:

```txt
server/.env
```

Add:

```env
GEMINI_API_KEY=your_gemini_api_key
PORT=5000
FIREBASE_PROJECT_ID=your_firebase_project_id
FIREBASE_SERVICE_ACCOUNT_JSON=your_service_account_json
CLIENT_ORIGINS=http://localhost:3000,https://resumemind-ai-alpha.vercel.app
AI_RATE_LIMIT_WINDOW_MS=60000
AI_ANALYZE_RATE_LIMIT_MAX=10
AI_RESUME_RATE_LIMIT_MAX=5
```

For Firebase Admin, configure either `FIREBASE_SERVICE_ACCOUNT_JSON` as a secret
or `GOOGLE_APPLICATION_CREDENTIALS` pointing to a mounted service-account file.
On a Google Cloud runtime, Application Default Credentials can be used. The Admin
credential must belong to the same Firebase project as the client sign-in project.
Never commit service-account credentials or put them in a `NEXT_PUBLIC_*` variable.
See `server/.env.example` for placeholder-only settings.

The frontend reads `NEXT_PUBLIC_API_URL` only in development. The Vercel `client`
service has a `BACKEND_INTERNAL_URL` binding, but it is server-only and is not used by
browser code; there are currently no Next.js server-side calls to the backend.
Firebase's browser configuration is currently embedded in
`client/lib/firebase.js`; its web API key is public client configuration, not an
Admin credential. If changing Firebase projects, update the browser configuration
and `FIREBASE_PROJECT_ID` together, and configure appropriate Firebase API key
restrictions, enabled sign-in providers, and authorized domains in Firebase Console.

---

## 🔥 Firebase Configuration

Firebase Authentication is used for login and signup.

Enable these sign-in providers:

- Email/Password
- Google
- Microsoft, if Microsoft sign-in is offered for the deployment; configure its OAuth
  application details in Firebase Authentication.

Add authorized domains:

```txt
localhost
resumemind-ai-alpha.vercel.app
```

If your deployed domain changes, add the new domain in Firebase Authorized Domains.

---

## 🚀 Deployment

Deploy the repository root as **one Vercel project**. The root `vercel.json` defines
two services:

- `client`: Next.js frontend rooted at `client/`, serving public `/`.
- `server`: Express backend rooted at `server/`, receiving public `/api/*`.

The client service has a Vercel service binding named `BACKEND_INTERNAL_URL`. Vercel
provides it for server-side service-to-service calls; do not expose it to browser code
or manually add it to `.env.example`. The current frontend makes its backend requests
from client components, so production uses same-origin `/api/*` instead.

The public health check is:

```txt
https://resumemind-ai-alpha.vercel.app/api/health
```

Configure these backend variables as Vercel service environment settings/secrets:

```env
GEMINI_API_KEY=your_gemini_api_key
FIREBASE_PROJECT_ID=your_firebase_project_id
FIREBASE_SERVICE_ACCOUNT_JSON=store-this-as-a-vercel-secret
CLIENT_ORIGINS=http://localhost:3000,https://resumemind-ai-alpha.vercel.app
```

Set `CLIENT_ORIGINS` to the exact public frontend origin and localhost for development.
Do not use wildcard CORS. Set secrets in Vercel, not in source control.

Firebase Console deployment steps:

1. Confirm Email/Password and Google providers remain enabled in Authentication.
2. Confirm the deployed frontend domain is in Authentication's authorized domains.
3. Create/identify a Firebase Admin service account for the same project and provide
   its credentials to Vercel as `FIREBASE_SERVICE_ACCOUNT_JSON` (or use supported ADC).
4. Do not commit the downloaded credential file or paste its contents into source files.

### Privacy and data handling (source-code observations)

- Firebase Authentication handles sign-in. The browser workspace also stores profile
  metadata, settings, resume records, and analysis/report history in `localStorage`.
  This storage is available to scripts running on the same origin and remains in the
  browser until the user clears it, the browser removes it, or a workspace action removes
  the relevant keys.
- Signing out clears the cached profile/session and the latest-analysis pointers, but
  preserves saved resumes and report history in that browser. Reset Workspace removes the
  workspace records and settings; it does not delete the Firebase account or account
  metadata.
- For analysis, the browser uploads the selected PDF and job-description fields to the
  backend. The backend buffers the PDF in memory, parses text, and sends resume text and
  the supplied role/company/job-description context to Gemini. Optimized-resume generation
  also sends the submitted resume, analysis, and user-entered answers to Gemini.
- The application code does not write uploaded PDF files or analysis results to a server
  database. This does not establish the hosting platform's logs/retention practices or
  Gemini's data handling/retention terms; the service owner must review those provider
  policies and disclose them accurately.
- The Privacy and Terms pages are explicitly draft notices, not published legal documents.
  Obtain owner/legal review and replace or approve that content before public launch.

### Release checklist

1. Use Node.js 22 or newer for the backend (as required by `server/package.json`).
2. Install from lockfiles and verify locally:

   ```bash
   cd client
   npm ci
   npm run build

   cd ../server
   npm ci
   npm test
   npm start
   ```

3. Configure the repository root as a single Vercel project using `vercel.json`.
   It defines the `client` and `server` services, their roots, the internal binding,
   and the public `/api/*` and `/` routes.
4. Configure backend variables listed in `server/.env.example` as Vercel service
   environment settings/secrets. Use Node.js 22 or newer for the server.
5. In Firebase Console, confirm that the browser config and Admin credentials refer to
   the same project; enable only the intended providers, add each deployed frontend
   hostname to Authorized domains, and configure the Microsoft OAuth provider if enabled.
6. Set `CLIENT_ORIGINS` to the exact HTTPS frontend origin, without paths or trailing
   route segments. Set `GEMINI_API_KEY`, `FIREBASE_PROJECT_ID`, and one supported Firebase
   Admin credential source. `PORT` and the AI rate-limit variables are optional; defaults
   are documented in `server/.env.example`.
7. Verify the public `/api/health` endpoint and run an authenticated, non-sensitive
   smoke test after staging is configured. Do not use a real resume for smoke testing.

The browser Firebase configuration is compiled into the frontend today; it is not read
from `NEXT_PUBLIC_FIREBASE_*` environment variables. Treat the web API key as public,
restrict it in Firebase/Google Cloud settings, and never place Firebase Admin service
account credentials in frontend configuration.

The AI limits default to 10 analyses and 5 optimized-resume generations per Firebase UID
per 60 seconds. The limiter is in-memory and per backend process; with multiple server
instances, each instance has its own counter. Use a shared store-backed limiter if strict
cross-instance enforcement is required.

### Protected API Requests

Both AI endpoints require a current Firebase ID token in
the `Authorization` header using the Bearer scheme. The frontend obtains the token from
the signed-in Firebase user; the backend verifies it with Firebase Admin, including
revocation checks.
`GET /` and `GET /api/health` remain public. Missing/invalid tokens receive HTTP 401;
unconfigured Firebase Admin credentials fail closed with HTTP 503.

The analysis endpoint accepts multipart PDF uploads up to 5 MB with a PDF signature,
company/role fields, and a job description up to 20,000 characters. Optimized-resume
requests must be JSON, include an object-valued `userAnswers`, and fit within the global
256 KB JSON limit and the 50 KB `userAnswers` limit.

Run backend regression tests with:

```bash
cd server
npm test
```

Backend CORS should allow:

```txt
http://localhost:3000
https://resumemind-ai-alpha.vercel.app
```

---

## 📡 API Endpoints

### Health Check

```http
GET /api/health
```

Response:

```json
{
  "success": true,
  "message": "Backend health check passed"
}
```

---

### Analyze Resume

```http
POST /api/analyze
```

Form data:

```txt
resume: PDF file
company: selected company
role: selected role
jobDescription: pasted job description
```

Response:

```json
{
  "success": true,
  "analysis": {
    "atsScore": 73,
    "companyMatch": 72,
    "combinedScore": 65,
    "hiringProbability": "Medium"
  }
}
```

---

### Generate Optimized Resume

```http
POST /api/resume/generate-optimized
```

Body:

```json
{
  "oldResumeText": "",
  "analysis": {},
  "userAnswers": {},
  "targetRole": "AI Engineer",
  "targetCompany": "Google",
  "jobDescription": ""
}
```

Response:

```json
{
  "success": true,
  "data": {
    "resumeTitle": "AI Engineer Resume",
    "professionalSummary": "",
    "skills": {},
    "projects": [],
    "education": [],
    "certifications": [],
    "achievements": [],
    "recommendedToLearn": []
  }
}
```

---

## 🧠 How Scoring Works

ResumeMind AI calculates scores using a role-based and keyword-based approach.

### ATS Score

Based on:

- Skill keyword match
- Job description relevance
- Resume readability
- Formatting
- Project relevance
- Measurable achievements

### Company Match Score

Based on:

- Target company role requirements
- Required skills
- Project strength
- Technical stack match
- Resume clarity
- Deployment/tools indicators

### Hiring Probability

Calculated from:

- ATS score
- Company match score
- Missing skills
- Project quality
- Overall resume readiness

---

## 🧪 Example Workflow

1. User signs up or logs in
2. User uploads resume PDF
3. User selects target company and role
4. User pastes job description
5. System analyzes resume
6. User receives ATS score and company match score
7. User views missing skills and improvement suggestions
8. User creates an optimized resume
9. User downloads a one-page ATS-friendly resume PDF

---

## 📸 Screenshots

### 🏠 Home Page

Add screenshot here

### 📊 Dashboard

Add screenshot here

### 📄 Resume Analyzer

Add screenshot here

### 🧾 Optimized Resume Builder

Add screenshot here

---

## 🔐 Security

- Firebase Authentication
- Protected dashboard routes
- Environment variables are not pushed to GitHub
- PDF-only uploads
- File size limits
- Backend CORS protection
- Secure Gemini API integration

Recommended `.gitignore` entries:

```txt
node_modules
.env
.env.local
client/.env.local
server/.env
.next
dist
build
uploads
```

---

## 🎯 Future Enhancements

- AI Cover Letter Generator
- DOCX Resume Export
- Backend PDF Generation
- LinkedIn Profile Analyzer
- AI Interview Question Generator
- Resume Templates Marketplace
- User History Dashboard
- Subscription Plans
- Multi-language Support
- Company-specific resume recommendations

---

## 👨‍💻 Author

**Akshith Reddy**

AI/ML Engineer & Full Stack Developer

Passionate about AI-powered SaaS applications, Machine Learning, Full Stack Development, and Product Engineering.

GitHub:

```txt
https://github.com/Akshithreddy8025
```

---

## ⭐ Support

If you like this project:

- ⭐ Star the repository
- 🍴 Fork the project
- 🚀 Share with others

---

## 📜 License

This project is developed for educational and portfolio purposes.
