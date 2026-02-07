-- Script de inicialização do banco de dados

-- Usuários
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  nome TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Categorias (compartilhadas entre usuários)
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY,
  nome TEXT NOT NULL,
  tipo TEXT CHECK(tipo IN ('despesa', 'receita')),
  cor TEXT,
  icon TEXT,
  orcamento_padrao REAL DEFAULT 0
);

-- Orçamentos personalizados por usuário
CREATE TABLE IF NOT EXISTS user_budgets (
  user_id INTEGER NOT NULL,
  categoria_id INTEGER NOT NULL,
  valor REAL NOT NULL,
  PRIMARY KEY (user_id, categoria_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (categoria_id) REFERENCES categories(id)
);

-- Transações
CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  tipo TEXT CHECK(tipo IN ('receita', 'despesa')) NOT NULL,
  valor REAL NOT NULL,
  categoria TEXT NOT NULL,
  descricao TEXT,
  data DATE NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_transactions_user_date 
  ON transactions(user_id, data DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_user_month 
  ON transactions(user_id, strftime('%Y-%m', data));

-- Metas financeiras
CREATE TABLE IF NOT EXISTS goals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  categoria TEXT NOT NULL,
  valor_meta REAL NOT NULL,
  deadline DATE NOT NULL,
  criada_em DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Alertas de gasto
CREATE TABLE IF NOT EXISTS alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  tipo TEXT NOT NULL,
  mensagem TEXT NOT NULL,
  lido BOOLEAN DEFAULT 0,
  criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Índices para goals e alerts
CREATE INDEX IF NOT EXISTS idx_goals_user ON goals(user_id);
CREATE INDEX IF NOT EXISTS idx_alerts_user ON alerts(user_id, lido);

-- Sugestões de transações (IA Agent)
CREATE TABLE IF NOT EXISTS suggestions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  document_id INTEGER,
  tipo TEXT CHECK(tipo IN ('receita', 'despesa')) NOT NULL,
  valor REAL NOT NULL,
  categoria TEXT NOT NULL,
  descricao TEXT NOT NULL,
  confianca REAL DEFAULT 0.5,
  status TEXT DEFAULT 'pendente' CHECK(status IN ('pendente', 'aprovado', 'rejeitado', 'duplicado')),
  dados_originais TEXT NOT NULL,
  motivo_rejeicao TEXT,
  criada_em DATETIME DEFAULT CURRENT_TIMESTAMP,
  processada_em DATETIME,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Padrões de aprendizado (IA Agent)
CREATE TABLE IF NOT EXISTS learning_patterns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  categoria TEXT NOT NULL,
  chave_padrao TEXT NOT NULL,
  padroes_json TEXT NOT NULL,
  frequencia INTEGER DEFAULT 1,
  acuracia REAL DEFAULT 0.5,
  ultima_atualizacao DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE(user_id, categoria, chave_padrao)
);

-- Uploads de documentos (IA Agent)
CREATE TABLE IF NOT EXISTS document_uploads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  nome_arquivo TEXT NOT NULL,
  tipo_documento TEXT NOT NULL,
  caminho_arquivo TEXT NOT NULL,
  status TEXT DEFAULT 'processando' CHECK(status IN ('processando', 'sucesso', 'erro')),
  sugestoes_geradas INTEGER DEFAULT 0,
  mensagem_erro TEXT,
  criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_suggestions_user ON suggestions(user_id, status);
CREATE INDEX IF NOT EXISTS idx_suggestions_document ON suggestions(document_id);
CREATE INDEX IF NOT EXISTS idx_learning_patterns_user ON learning_patterns(user_id, categoria);
CREATE INDEX IF NOT EXISTS idx_document_uploads_user ON document_uploads(user_id);

-- Seed categorias padrão
INSERT OR IGNORE INTO categories (id, nome, tipo, cor, icon, orcamento_padrao) VALUES
  (1, 'Moradia', 'despesa', '#8B5CF6', '🏠', 2000),
  (2, 'Alimentação', 'despesa', '#EF4444', '🍔', 1000),
  (3, 'Transporte', 'despesa', '#3B82F6', '🚗', 500),
  (4, 'Saúde', 'despesa', '#10B981', '💊', 300),
  (5, 'Lazer', 'despesa', '#F59E0B', '🎮', 400),
  (6, 'Outros', 'despesa', '#6B7280', '📦', 300),
  (7, 'Salário', 'receita', '#22C55E', '💵', 0),
  (8, 'Freelance', 'receita', '#14B8A6', '💼', 0);

-- Usuário de teste (senha: 123456)
-- Hash bcrypt de '123456' com salt 10
INSERT OR IGNORE INTO users (id, email, password, nome) VALUES
  (1, 'teste@teste.com', '$2a$10$rKvvJZu8p0CzKMEJEhRGHORKc7YZ1lqHxV6EhVZN0fW8JRv1J3hS.', 'Usuário Teste');

-- Transações de exemplo para o usuário de teste
INSERT OR IGNORE INTO transactions (user_id, tipo, valor, categoria, descricao, data) VALUES
  (1, 'despesa', 850.00, 'Alimentação', 'Mercado mensal', '2025-02-01'),
  (1, 'despesa', 2000.00, 'Moradia', 'Aluguel fevereiro', '2025-02-01'),
  (1, 'receita', 5000.00, 'Salário', 'Salário fevereiro', '2025-02-05'),
  (1, 'despesa', 45.00, 'Transporte', 'Uber centro', '2025-02-06'),
  (1, 'despesa', 120.00, 'Lazer', 'Cinema IMAX', '2025-02-06'),
  (1, 'despesa', 180.00, 'Moradia', 'Conta de luz', '2025-02-03'),
  (1, 'despesa', 350.00, 'Alimentação', 'Restaurante', '2025-02-04');
