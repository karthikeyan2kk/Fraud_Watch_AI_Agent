# Fraud Watch — AI-Powered Credit Card Fraud Detection Agent

An AI analytics agent that lets you investigate credit card transaction data in plain English.
Ask a question, and the agent writes and safely executes real Python (pandas) code to answer it —
computing fraud rates, comparing transaction patterns, and generating charts/tables — instead of
just describing what you'd need to do yourself.

Built on the **ReAct** (Reason → Act → Observe) agent pattern: the LLM never answers directly: it
only ever writes code, which is executed in a sandbox, with the result fed back so the agent can
decide whether it has enough information or needs another step.

## Features

- **Natural-language fraud analysis** — ask things like *"What's the overall fraud rate?"* or
  *"Which merchant categories have the highest fraud rate?"* and get a computed, grounded answer
- **Live reasoning trace** — watch the agent's plan, generated code, and results stream in as it works
- **Instant KPI dashboard** — total transactions, fraud count, fraud rate, average transaction/fraud
  amount, computed directly with pandas (no LLM call, no cost, always up to date)
- **Charts, tables, and stat cards** — the agent can publish visualizations inline in its answer
- **Sandboxed code execution** — generated Python runs through [RestrictedPython](https://pypi.org/project/RestrictedPython/),
  blocking file/network access, imports, and other unsafe operations
- **Upload your own data** — add extra CSV/Excel/Parquet files on top of the built-in fraud dataset
  from the sidebar
- **Works with OpenAI or Anthropic** — switch providers via a single environment variable, no code
  changes needed
- **Conversation memory** — follow-up questions understand context from earlier in the session

## Architecture

```
Browser (React dashboard)
   │  HTTP / Server-Sent Events
   ▼
FastAPI backend (api/)
   │
   ▼
Agent core (agent/) ── ReAct loop: LLM writes code → sandbox executes → LLM reviews → answer
```

| Layer | Folder | Responsibility |
|---|---|---|
| Agent runtime | `agent/` | LLM orchestration, sandboxed code execution, tools, prompts — no web/framework code |
| API server | `api/` | FastAPI endpoints, session management, dataset catalog |
| Frontend | `ui/` | React + TypeScript dashboard (Vite, Tailwind, Zustand, Recharts) |
| Data | `data/fraud/` | The transaction dataset the agent queries |
| Tests | `tests/` | Backend test suite (pytest) |

See [`agent/`](agent/) for the core files (`agent.py`, `environment.py`, `sandbox.py`, `tools.py`,
`prompts.py`, `llm.py`, `response.py`, `memory.py`, `events.py`) — each has a module-level docstring
explaining its role.

## Setup

### Prerequisites

- **Python 3.12+**
- **Node.js** (LTS) + npm, for the frontend
- An API key for **either** [OpenAI](https://platform.openai.com/api-keys) or
  [Anthropic](https://console.anthropic.com/settings/keys)

### 1. Clone and enter the project

```bash
cd fraud-detection-agent
```

### 2. Install backend dependencies

```bash
pip install -r requirements.txt
```

(Or, if you prefer `pyproject.toml`-based installs: `pip install -e ".[api,dev]"`.)

### 3. Install frontend dependencies

```bash
cd ui
npm install
cd ..
```

### 4. Configure your API key

```bash
cp .env.sample .env
```

Edit `.env` and fill in **one** provider:

```env
OPENAI_API_KEY=sk-...
# or
CLAUDE_API_KEY=sk-ant-...
LLM_PROVIDER=openai   # or "anthropic" — defaults to anthropic if CLAUDE_API_KEY is set
```

`.env` is git-ignored — your key never gets committed.

## How to run

You need **two terminals** running at the same time.

**Terminal 1 — backend** (from the project root, `fraud-detection-agent/`):

```bash
uvicorn api.main:app --reload --port 8002
```

Wait for `Uvicorn running on http://127.0.0.1:8002`.

**Terminal 2 — frontend** (from `fraud-detection-agent/ui/`):

```bash
npm run dev
```

Wait for `Local: http://localhost:5174/`.

**Then:** open **http://localhost:5174** in your browser. The dashboard loads automatically — no
sign-in, no dataset picker — and the KPI tiles populate instantly. Type a question in the input bar
at the bottom to run the agent, or click one of the suggested questions.

### Running the test suite

```bash
# Backend (from the project root)
pytest

# Frontend (from ui/)
npm test
```

## Dataset

**Included:** `data/fraud/transactions.csv` — 5,000 credit card transactions (22 confirmed fraud
cases, ~0.44% fraud rate), trimmed and cleaned from a larger public dataset for fast iteration.

**Columns:** `trans_date_trans_time`, `merchant`, `category`, `amt`, `gender`, `city`, `state`,
`zip`, `lat`, `long`, `city_pop`, `job`, `unix_time`, `merch_lat`, `merch_long`, `is_fraud`

**Source:** derived from the [Sparkov Credit Card Fraud Detection dataset](https://www.kaggle.com/datasets/kartik2112/fraud-detection)
(synthetic but realistic U.S. transactions). The original dataset is ~1.85M rows across two files
(`fraudTrain.csv`, `fraudTest.csv`, ~485MB combined). PII columns present in the original
(cardholder name, street address, date of birth, card number, transaction UUID) were dropped —
only analytically useful columns were kept.

**To use a larger sample or the full dataset:**
1. Download `fraudTrain.csv` from the Kaggle link above (requires a free Kaggle account) into a
   local folder
2. Adjust the row/column selection to taste, then replace `data/fraud/transactions.csv` with your
   version (keep the same column names, or update `agent/tools.py`'s `fraud_rate` calls and the
   `api/main.py` `/fraud-overview` endpoint, which currently assume `is_fraud` and `amt` columns)
3. Restart the backend — no other code changes needed

**To use a completely different dataset:** update `api/datasets.py`'s `SAMPLE_DATASETS` entry to
point at your file, and adjust `HOME_DATASET_ID`/column assumptions in `ui/src/store.ts` and
`api/main.py` accordingly. Or, simpler: use the **"Add dataset"** button in the sidebar to upload
additional files into the same session without touching any code.

## Requirements files

- [`requirements.txt`](requirements.txt) — flat pip-installable list of all backend dependencies
- [`pyproject.toml`](pyproject.toml) — the same dependencies with version constraints, plus
  optional dependency groups (`api`, `dev`) if you prefer `pip install -e ".[api,dev]"`
- [`ui/package.json`](ui/package.json) — frontend dependencies (installed via `npm install`)

## Security notes

The sandboxed code execution (`agent/sandbox.py`, via RestrictedPython) blocks imports, file I/O,
`eval`/`exec`, and dunder-attribute access — but this is **not** a production-grade isolation
boundary (no OS-level sandboxing, no resource/CPU limits). Treat this as suitable for a trusted,
single-user local demo, not as something to expose to untrusted users on the open internet without
adding real sandboxing (containers, gVisor, a remote code-execution service, etc.).

## Project structure

```
fraud-detection-agent/
├── agent/              # Core agent runtime (LLM-agnostic, framework-agnostic)
│   ├── agent.py            # The ReAct loop
│   ├── environment.py      # Data + workspace + artifacts the code runs against
│   ├── sandbox.py          # RestrictedPython execution sandbox
│   ├── tools.py            # filter/group_by/join/fraud_rate/publish_* actions
│   ├── llm.py               # OpenAI + Anthropic client wrappers
│   ├── prompts.py          # System prompt construction
│   ├── response.py         # Final-answer data model + validation
│   ├── memory.py           # Conversation history
│   ├── events.py           # Streamed event types
│   ├── loaders.py          # CSV/Excel/Parquet loading
│   └── validation.py       # Small shared validation helpers
├── api/                 # FastAPI web server
│   ├── main.py              # HTTP endpoints
│   ├── sessions.py          # In-memory session store, provider selection
│   └── datasets.py          # Sample dataset catalog
├── data/fraud/           # The transactions dataset
├── tests/                # pytest test suite
├── ui/                   # React + TypeScript frontend
│   └── src/
│       ├── App.tsx, store.ts, api.ts, types.ts
│       └── components/       # Sidebar, QuestionCard, TraceSection, chart/table renderers, etc.
├── requirements.txt
├── pyproject.toml
└── .env.sample
```

## Credits

Built as part of the **Build Fellowship: AI-Powered Data Analytics Assistant** program, on top of
the `data-agent` reference implementation (ReAct loop, tool design, coding-agent patterns from the
program's workshops), specialized into a standalone fraud-detection project with its own dataset,
tools, dashboard UI, and bug fixes.
