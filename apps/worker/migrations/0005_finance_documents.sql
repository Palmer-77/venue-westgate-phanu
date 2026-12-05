CREATE TABLE finance_documents (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  period_label TEXT,
  file_name TEXT NOT NULL,
  object_key TEXT NOT NULL UNIQUE,
  file_size INTEGER NOT NULL,
  uploaded_by TEXT NOT NULL,
  uploaded_at TEXT NOT NULL,
  FOREIGN KEY (uploaded_by) REFERENCES users(id)
);

CREATE INDEX idx_finance_documents_uploaded_at
  ON finance_documents(uploaded_at DESC);
