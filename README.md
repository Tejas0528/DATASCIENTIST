# LiveBoard AI

AI-Powered Business Intelligence, Analytics, Predictive Forecasting & Reporting Platform.

## Features

- **Authentication & Data Isolation**: JWT authentication (`HS256`), bcrypt password hashing, token revocation on logout, and strict per-user dataset/report/insight isolation.
- **Data Ingestion & Non-Destructive Cleaning**: Upload `.csv`, `.xlsx`, or `.xls` datasets (up to 25 MB) or load the built-in synthetic **DEMO DATA** retail & SaaS dataset. Automatic schema/type detection, semantic column mapping, data quality scoring, and guided preprocessing into a separate cleaned copy (original file always preserved).
- **Executive Dashboard & Analytics**: Dynamic KPI cards with period-over-period comparisons, area/line/bar/pie/scatter charts, day-of-week activity heatmaps, descriptive statistics, time-series trends & seasonality, Pearson correlations, and IQR/Z-score anomaly diagnostics.
- **AI Intelligence & Assistant**: Grounded business insights, prioritized actionable recommendations (`Pending` / `Applied` / `Dismissed`), and an interactive AI Business Assistant that runs live analytics on the active dataset (with optional OpenAI-compatible or Gemini LLM enhancement and deterministic fallback).
- **Predictive Forecasting**: Auto model selection across Moving Average, Linear Regression, Holt Exponential Smoothing, and ARIMA(1,1,1) with 7–90 day (or custom up to 365 day) horizons and holdout evaluation (`MAE`, `RMSE`, `MAPE`).
- **Executive Reporting**: Generate and download multi-section PDF reports (ReportLab), multi-sheet Excel workbooks (`.xlsx`), and CSV exports.
- **Workspace Personalization**: Light/Dark theme, display currency (`USD`, `EUR`, `GBP`, `INR`), and default forecast horizon preferences.

## Tech Stack

- **Backend**: Python 3.10+, FastAPI, Uvicorn, Pandas, NumPy, Scikit-learn, Statsmodels, ReportLab, OpenPyXL, PyMongo / MongoMock.
- **Frontend**: React 18, Vite 6, Tailwind CSS, Recharts, Lottie React, Lucide Icons, Axios, Vitest + Testing Library.

## Quick Start (Local Development / Presentation)

### 1. Backend Setup

```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

- API runs at `http://localhost:8000`
- Interactive Swagger docs: `http://localhost:8000/api/docs`
- Health check: `http://localhost:8000/api/health`

> **Database & LLM Configuration (`backend/.env`):**
> - Set `USE_MONGOMOCK=True` for zero-setup in-memory presentation/demo runs (data resets when backend restarts), or set `USE_MONGOMOCK=False` and point `MONGODB_URI` to a local MongoDB or MongoDB Atlas instance for persistent storage.
> - Leave `LLM_PROVIDER=none` to use the built-in deterministic analytical AI engine, or configure `LLM_PROVIDER` (`openai`, `openai_compatible`, `groq`, `together`, or `gemini`) and `LLM_API_KEY` in `backend/.env`.

### 2. Frontend Setup

```powershell
cd frontend
npm run dev
```

- Frontend runs at `http://localhost:5173` and proxies `/api/*` requests to `http://localhost:8000`.

### 3. One-Command Presentation Launcher (Windows PowerShell)

From the repository root:

```powershell
.\start-dev.ps1
```

## Running Tests & Production Build

### Backend Tests

```powershell
.\backend\.venv\Scripts\python.exe -m pytest -v
```

### Frontend Tests & Build

```powershell
cd frontend
npm test
npm run build
```

## Project Structure

```text
├── backend/
│   ├── app/
│   │   ├── ai/            # Chatbot engine, insight generator, recommendations, LLM client
│   │   ├── analytics/     # Preprocessing, business metrics, stats, trends, correlations, anomalies
│   │   ├── core/          # Settings, JWT security, auth dependencies
│   │   ├── database/      # MongoDB / mongomock connection & indexes
│   │   ├── forecasting/   # Time-series models, model selector, holdout evaluation
│   │   ├── models/        # Document builders & serializers
│   │   ├── routers/       # FastAPI REST endpoints
│   │   ├── schemas/       # Pydantic request/response schemas
│   │   └── services/      # Business services & ReportLab/Excel/CSV report generation
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── ai/            # ChatWindow, AIInsights, ForecastPanel, RecommendationCard
│       ├── charts/        # Recharts wrappers & Activity HeatMap
│       ├── components/    # Common UI, layout, dashboard, and dataset components
│       ├── context/       # Auth, Dataset, and Theme providers
│       ├── pages/         # Route pages (Landing, Dashboard, Upload, Datasets, Analytics, etc.)
│       └── __tests__/     # Vitest unit & component tests
└── tests/
    └── backend/           # End-to-end API workflow & isolation tests
```
