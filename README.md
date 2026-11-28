# OLIVINE
## AI-Powered Business Operating System
> **Your business. Your language. Your AI.**

OLIVINE is a production-oriented, AI-powered business database entry and management operating system. It allows business users to describe activities in everyday conversational language (e.g., *"Sharma ji ordered 2 lamps and a mirror, deliver Friday, paid half"*), automatically structures the business plan, verifies referential constraints, asks for human approval, and executes ACID-compliant database operations without exposing users to SQL, foreign keys, or database tables.

---

## 💎 Design System: 3D Liquid Glass

OLIVINE features a **Premium 3D Liquid Glass** interface designed in dark mode:
- **Midnight Navy:** `#071426`
- **Deep Ocean:** `#0B1F3A`
- **Glass Blue:** `#153B65`
- **Electric Blue:** `#398BFF`
- **Ice Cyan:** `#72D9F8`
- **Soft White:** `#EAF3FF`
- **Translucent surfaces**, layered z-indexes, fine borders, soft ambient glows, and hover depth.

---

## 🏗️ Architecture & Technology Stack

- **Frontend:** Next.js (App Router), React 19, TypeScript, Tailwind CSS, Lucide Icons, Recharts, Framer Motion.
- **Backend:** Python, FastAPI, SQLAlchemy 2, Pydantic v2, Uvicorn.
- **Database:** MySQL 8 (with fallback to SQLite for local zero-dependency developer mode while retaining identical models and constraints).
- **AI Agent Pipeline:** Independent modular pipeline:
  1. Intent Classifier
  2. Entity Extractor
  3. Live Schema Reader
  4. Entity Resolver (Fuzzy & Exact Match)
  5. Operation Planner
  6. Business Validation Engine
  7. Human-in-the-Loop Approval
  8. Coordinated Transactional Execution Engine
  9. Post-Execution Verification Engine
  10. Conversational Response Generator & Audit Logger

---

## 🚀 Quickstart & Running Locally

### 1. Backend Setup
```bash
# Navigate to project root
cd OLIVINE

# Create local-only configuration and set a strong administrator password.
# Do not commit this file.
cp .env.example .env

# Install python dependencies
pip install -r backend/requirements.txt

# Run database seed (Seeds Sharma ji, Lamp ₹1,000, Mirror ₹1,500)
python backend/seed_data.py

# Start FastAPI backend server
uvicorn backend.main:app --host 127.0.0.1 --port 9200 --reload
```
API docs available at: `http://127.0.0.1:9200/docs`

### 2. Frontend Setup
```bash
# In another terminal:
cd frontend-app

# Run development server
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### macOS notes

Install [Node.js](https://nodejs.org/) and Python 3 first. Use `python3` and
`pip3` in place of `python` and `pip` in the commands above. Copy
`.env.example` to `.env`, set an administrator email and password, then start
the backend and frontend in two Terminal windows.

---

## 🐳 Docker Compose Deployment
```bash
docker-compose up --build
```
This boots up:
- MySQL 8 container with health check on port 3306
- FastAPI backend on port 8000
- Next.js production frontend on port 3000

For hosted deployment and required environment variables, read [DEPLOYMENT.md](DEPLOYMENT.md).

---

## 🧪 Acceptance Test Verification
The mandatory acceptance scenario is fully implemented and automated:
- **Preconditions:** Customer `Sharma ji` exists. Product `Lamp` (₹1,000) and `Mirror` (₹1,500) exist.
- **Prompt:** `"Sharma ji ordered 2 lamps and a mirror, deliver Friday, paid half."`
- **Result:**
  - Total Order Amount: ₹3,500 (2 × ₹1,000 + 1 × ₹1,500)
  - Payment: ₹1,750 (50%)
  - Balance: ₹1,750
  - Delivery: Scheduled for upcoming Friday (Asia/Kolkata timezone)
  - Transaction: All records (Orders, OrderItems, Payments, Deliveries, ActivityLogs) committed in one coordinated transaction.

To run the automated test suite:
```bash
pytest backend/tests/test_acceptance.py -v
```
All tests pass with 100% verification.
