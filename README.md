# 股票数据分析系统

AI驱动的全栈股票数据分析应用，支持美国股票和A股市场，集成LLM智能分析。

## 技术栈

- **前端**: React 18 + Vite + TypeScript + Tailwind CSS + ECharts
- **后端**: Python FastAPI (异步)
- **数据库**: SQLite
- **LLM**: OpenAI GPT-4o / Anthropic Claude
- **数据源**: yfinance (美股) + akshare (A股)

## 快速开始

### 1. 启动后端

```bash
cd backend
pip install -r requirements.txt
cp .env.example .env  # 编辑 .env 填入你的 API Key
uvicorn app.main:app --reload --port 8000
```

### 2. 启动前端

```bash
cd frontend
npm install
npm run dev
```

访问 `http://localhost:5173`

### 3. 配置 LLM

编辑 `backend/.env`:

```bash
# 使用 OpenAI
LLM_PROVIDER=openai
OPENAI_API_KEY=sk-your-key-here

# 或使用 Anthropic Claude
# LLM_PROVIDER=anthropic
# ANTHROPIC_API_KEY=sk-ant-your-key-here
```

## 功能

- 股票搜索（美股 + A股）
- K线图 + 技术指标叠加（MA/MACD/RSI/BOLL/KDJ）
- AI 智能分析报告
- AI 流式对话问答
- 多股对比
- 自选股管理
- 暗色/亮色主题切换

## API 接口

| Method | Path | 说明 |
|--------|------|------|
| GET | `/api/stocks/search?q=&market=` | 搜索股票 |
| GET | `/api/stocks/{symbol}` | 股票概览 |
| GET | `/api/stocks/{symbol}/history` | 历史K线 |
| GET | `/api/stocks/{symbol}/indicators` | 技术指标 |
| POST | `/api/analysis/{symbol}` | AI分析报告 |
| POST | `/api/chat` | AI对话(SSE) |
| POST | `/api/compare` | 多股对比 |
| GET/POST/DELETE | `/api/favorites` | 自选股管理 |
