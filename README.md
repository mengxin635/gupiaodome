# 🚀 AI 股票分析面板

AI 驱动的全栈股票数据分析应用，支持美股和 A 股市场，集成 LLM 智能分析。**面试项目 — 48 小时完成。**

## 🎯 在线访问

> 部署后更新此链接

**在线地址**: `https://affix-shelve-handiness.ngrok-free.dev`

## 🛠 技术栈

| 层 | 技术 |
|---|------|
| 前端 | React 18 + Vite + TypeScript + Tailwind CSS + ECharts |
| 后端 | Python FastAPI（异步） |
| 数据库 | **Supabase**（PostgreSQL） |
| LLM | OpenAI GPT-4o / Anthropic Claude（可切换） |
| 数据源 | 新浪财经 API（美股 + A股，国内直连） |
| 部署 | ngrok 内网穿透 / Render.com |

## ✨ 功能

- 🔍 股票搜索（美股 + A股）
- 📊 K线图 + 技术指标叠加（MA / MACD / RSI / BOLL / KDJ）
- 🤖 **AI 智能分析报告** — LLM 返回严格 JSON：summary、sentiment（Bullish/Neutral/Bearish）、risk_level
- 💬 AI 流式对话问答（SSE）
- 📈 多股对比
- ⭐ 自选股管理（Supabase 存储）
- 🌓 暗色/亮色主题切换

## 🏗 快速开始

### 1. 后端

```bash
cd backend
pip install -r requirements.txt
cp .env.example .env  # 编辑 .env 填入你的 API Key
uvicorn app.main:app --reload --port 8000
```

### 2. 前端

```bash
cd frontend
npm install
npm run dev
```

访问 `http://localhost:5173`

### 3. Supabase 设置

1. 在 [supabase.com](https://supabase.com) 创建项目
2. 在 SQL Editor 中执行 `supabase_setup.sql`
3. 将 `SUPABASE_URL` 和 `SUPABASE_KEY` 填入 `backend/.env`

### 4. LLM 配置

编辑 `backend/.env`：

```bash
LLM_PROVIDER=openai
OPENAI_API_KEY=sk-your-key-here
OPENAI_MODEL=gpt-4o
```

## 📡 API 接口

| Method | Path | 说明 |
|--------|------|------|
| GET | `/api/stocks/search?q=` | 搜索股票 |
| GET | `/api/stocks/{symbol}` | 股票概览 |
| GET | `/api/stocks/{symbol}/history` | 历史K线 |
| GET | `/api/stocks/{symbol}/indicators` | 技术指标 |
| POST | `/api/analysis/{symbol}` | **AI分析报告**（JSON输出） |
| POST | `/api/chat` | AI对话（SSE流式） |
| POST | `/api/compare` | 多股对比 |
| GET/POST/DELETE | `/api/favorites` | 自选股管理 |

---

## 📋 面试交付物

### 1. Prompt 工程：强制 LLM 输出严格 JSON

LLM 容易在 JSON 前后加解释性文字，导致解析失败。解决方案：**System Prompt 硬约束 + OpenAI JSON Mode 双重保障**。

**System Prompt**（`backend/app/services/llm/prompts.py`）：

```
你是一位专业的金融分析师。根据提供的股票数据和技术指标，生成一份全面的分析报告。

输出必须严格按照以下 JSON 格式，不允许包含任何其他文字：

{
  "summary": "用中文撰写150-300字的综合分析总结...",
  "sentiment": "Bullish|Neutral|Bearish",
  "risk_level": "low|medium|high"
}

要求：
- sentiment 必须为 Bullish、Neutral 或 Bearish 之一
- risk_level 必须为 low、medium 或 high 之一
- 仅输出 JSON，不要有任何解释性文字
```

**JSON Mode 启用**（`backend/app/api/routes/analysis.py`）：

```python
ANALYSIS_SCHEMA = {
    "type": "object",
    "properties": {
        "summary": {"type": "string"},
        "sentiment": {"type": "string", "enum": ["Bullish", "Neutral", "Bearish"]},
        "risk_level": {"type": "string", "enum": ["low", "medium", "high"]},
    },
    "required": ["summary", "sentiment", "risk_level"],
}

result = await llm.chat_structured(messages, output_schema=ANALYSIS_SCHEMA)
```

`chat_structured` 内部设置 `response_format: {"type": "json_object"}` 强制 OpenAI 输出合法 JSON。

> **Prompt 截图**：见仓库 `screenshots/prompt.png`（待补充）

### 2. Debug 记录：JSON 解析错误修复

**问题**：分析接口间歇性返回 `JSONDecodeError`。

**排查过程**：
1. 查看后端日志，发现 LLM 偶尔在 JSON 前加 "这是分析报告：" 等中文前缀
2. 定位到 `openai_provider.py` 的 `chat_structured` 方法，直接用 `json.loads(content)` 解析
3. 当 LLM 不严格遵守指令时，`json.loads` 直接抛异常

**修复方案**：在 `AnthropicProvider` 中已实现容错逻辑（`backend/app/services/llm/anthropic_provider.py` 第 53-57 行）：

```python
try:
    return json.loads(text)
except json.JSONDecodeError:
    # 容错：从文本中提取第一个完整 JSON 对象
    start = text.find("{")
    end = text.rfind("}") + 1
    if start != -1 and end > start:
        return json.loads(text[start:end])
    return {"error": "Failed to parse JSON", "raw": text}
```

同样将次逻辑也同步到 `OpenAIProvider` 的 `chat_structured` 中作为兜底。

**附加措施**：启用 OpenAI JSON Mode（`response_format: json_object`）从根本上防止 LLM 输出非 JSON 内容。

---

## 🐛 踩坑记录与解决方案

| # | 问题 | 原因 | 解决方案 |
|---|------|------|---------|
| 1 | Render 部署强制绑信用卡 | Render Free 套餐防滥用机制 | 改用 **ngrok 内网穿透**，免费不绑卡 |
| 2 | yfinance 从 WSL 连不上美股 | WSL 网络受限 | 放弃 yfinance，改用**新浪财经 API**（国内直连） |
| 3 | akshare `stock_zh_a_spot_em()` 超时 | 东方财富 API 被墙/限速 | A股数据源切换到**新浪财经 hq.sinajs.cn** |
| 4 | 前端模型切换下拉框不显示 | `availableModels.length > 1` — 只配 1 个模型时隐藏 | 改为 `> 0`，有模型就显示 |
| 5 | WSL 构建前端报 `rolldown/binding` 缺失 | node_modules 在 Windows 安装，原生模块不兼容 WSL | 从 **Windows CMD 构建前端**，WSL 只跑后端 |
| 6 | 搜索超时/返回空 | akshare 加载 5500+ 股票列表耗时 7s+，ngrok 超时 | 6 位代码精确搜索走 **Sina API 直查**（100ms），模糊搜索再走 akshare |
| 7 | 并发请求导致重复加载股票列表 | `_load_cn_stock_list()` 无并发保护 | 加 `_CN_STOCK_LIST_LOADING` 锁，加载中返回空，加载完共享缓存 |

### 调试截图

![Supabase 数据验证](screenshots/debug-supabase.png)

---

## 📦 部署

### ngrok 内网穿透（推荐，免费不绑卡）

```bash
# 本地启动后端
cd backend && uvicorn app.main:app --host 0.0.0.0 --port 8000

# 另开终端启动 ngrok
ngrok http 8000
# → 获得 https://xxxx.ngrok-free.dev 公网地址
```

### Render.com（需绑信用卡验证身份）

1. Fork 此仓库到你的 GitHub
2. 在 Render 中新建 Web Service，连接 GitHub 仓库
3. Build Command: `pip install -r backend/requirements.txt`
4. Start Command: `cd backend && uvicorn app.main:app --host 0.0.0.0 --port $PORT`
5. 设置环境变量：`OPENAI_API_KEY`、`SUPABASE_URL`、`SUPABASE_KEY`

---

## 📂 项目结构

```
gupiaodome/
├── backend/
│   ├── app/
│   │   ├── api/routes/       # stocks, analysis, chat, compare, favorites
│   │   ├── core/config.py    # 配置管理
│   │   ├── db/               # SQLite + Supabase 客户端
│   │   ├── models/           # SQLAlchemy 模型（本地）
│   │   ├── schemas/          # Pydantic 请求/响应模型
│   │   └── services/
│   │       ├── llm/          # OpenAI + Anthropic Provider
│   │       ├── stock_service.py
│   │       └── indicator_service.py  # MA/MACD/RSI/BOLL/KDJ
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── pages/            # Dashboard, StockDetail, Compare, Watchlist
│       ├── components/       # K线图, AI对话, 指标面板...
│       ├── hooks/            # useStockData, useAIChat
│       └── types/            # TypeScript 类型定义
├── supabase_setup.sql        # Supabase 建表 SQL
└── README.md
```
