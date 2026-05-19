-- Supabase 建表 SQL（在 Supabase Dashboard → SQL Editor 中执行）

-- 自选股表
CREATE TABLE IF NOT EXISTS favorites (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  stock_symbol VARCHAR(20) NOT NULL,
  stock_name VARCHAR(200) NOT NULL,
  market VARCHAR(10) DEFAULT 'us',
  notes VARCHAR(500),
  price_alert_high DOUBLE PRECISION,
  price_alert_low DOUBLE PRECISION,
  added_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_favorites_symbol ON favorites(stock_symbol);

-- 分析历史表
CREATE TABLE IF NOT EXISTS analysis_history (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  stock_symbol VARCHAR(20) NOT NULL,
  analysis_type VARCHAR(50) DEFAULT 'full',
  content TEXT NOT NULL,
  provider VARCHAR(20) DEFAULT 'openai',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analysis_symbol ON analysis_history(stock_symbol);
