# 💰 Financeiro IA

Aplicação web de controle financeiro pessoal com inteligência artificial. Registre suas transações através de chat natural e receba insights proativos sobre seus gastos.

## 🚀 Tecnologias

- **Next.js 15** - Framework React
- **TypeScript** - Tipagem estática
- **Tailwind CSS** - Estilização
- **SQLite** - Banco de dados
- **Claude 3.5 Haiku** - IA para processamento de linguagem natural
- **JWT + bcrypt** - Autenticação

## 📦 Instalação

### 1. Clonar o repositório

```bash
git clone <seu-repo>
cd financeiro-ia
```

### 2. Instalar dependências

```bash
npm install
```

### 3. Configurar variáveis de ambiente

Copie o arquivo `.env.example` para `.env.local`:

```bash
cp .env.example .env.local
```

Edite `.env.local` e adicione suas chaves:

```env
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxx
JWT_SECRET=sua-chave-secreta-aleatoria-minimo-32-caracteres
NODE_ENV=development
```

**Como obter a API Key da Anthropic:**
1. Acesse https://console.anthropic.com/
2. Crie uma conta ou faça login
3. Vá em "API Keys"
4. Clique em "Create Key"
5. Copie a chave que começa com `sk-ant-`

### 4. Inicializar banco de dados

```bash
npm run db:init
```

Isso criará o arquivo `database.db` com:
- Estrutura de tabelas
- Categorias padrão
- Usuário de teste (email: `teste@teste.com`, senha: `123456`)
- Transações de exemplo

### 5. Rodar em desenvolvimento

```bash
npm run dev
```

Abra http://localhost:3000

## 🎯 Como usar

### Fazer login

Use o usuário de teste:
- Email: `teste@teste.com`
- Senha: `123456`

Ou crie uma nova conta.

### Registrar transações via chat

Digite mensagens naturais como:

- `"Paguei 850 no mercado hoje"`
- `"Recebi 5000 de salário dia 5"`
- `"Gastei 45 de uber ontem"`
- `"Aluguel 2000, luz 180, internet 120"` (múltiplas transações)

A IA irá:
1. Extrair valor, data, categoria
2. Salvar automaticamente
3. Atualizar o dashboard em tempo real
4. Dar insights se necessário

### Editar transações

Clique em qualquer transação na lista para editá-la inline.

### Ver resumo financeiro

O dashboard mostra:
- Total de receitas e despesas do mês
- Saldo disponível
- Gráfico de pizza por categoria
- Lista de transações recentes

## 📁 Estrutura do Projeto

```
financeiro-ia/
├── scripts/
│   ├── seed.sql          # Schema do banco
│   └── init-db.js        # Script de inicialização
├── src/
│   ├── app/
│   │   ├── api/          # Rotas de API
│   │   ├── login/        # Página de login
│   │   ├── register/     # Página de registro
│   │   ├── dashboard/    # Dashboard principal
│   │   └── layout.tsx    # Layout raiz
│   ├── components/       # Componentes React
│   ├── lib/
│   │   ├── db.ts         # Helper do SQLite
│   │   ├── auth.ts       # Helper de autenticação
│   │   ├── ai.ts         # Helper da IA
│   │   └── utils.ts      # Utilitários
│   ├── types/
│   │   └── index.ts      # Tipos TypeScript
│   └── middleware.ts     # Middleware de auth
├── .env.example          # Exemplo de variáveis
├── package.json
└── README.md
```

## 🔑 Variáveis de Ambiente

| Variável | Descrição | Obrigatório |
|----------|-----------|-------------|
| `ANTHROPIC_API_KEY` | Chave da API da Anthropic | Sim |
| `JWT_SECRET` | Segredo para assinar JWT (min 32 chars) | Sim |
| `NODE_ENV` | Ambiente (development/production) | Não |

## 🧪 Scripts Disponíveis

```bash
npm run dev      # Rodar em desenvolvimento
npm run build    # Build para produção
npm run start    # Rodar build de produção
npm run lint     # Rodar linter
npm run db:init  # Inicializar/resetar banco de dados
```

## 🐛 Troubleshooting

### Erro: "ANTHROPIC_API_KEY not found"

Certifique-se de:
1. Ter criado o arquivo `.env.local`
2. Ter copiado a chave corretamente (começa com `sk-ant-`)
3. Reiniciar o servidor após adicionar a variável

### Erro: "Cannot find module 'better-sqlite3'"

```bash
npm install
```

### Banco de dados corrompido

```bash
rm database.db
npm run db:init
```

### Erro de JWT

Gere um novo secret aleatório:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copie o resultado para `JWT_SECRET` no `.env.local`

## 📝 Próximos Passos

Para deploy no Replit, veja o arquivo `DEPLOY.md`.

## 💰 Estimativa de Custos

**Desenvolvimento (local):** R$ 0

**Produção (100 transações/mês por usuário):**
- Claude Haiku API: ~$0.003/mês por usuário
- Replit: Grátis (se você tem assinatura)

**Total:** ~R$ 0,02/mês (praticamente zero!)

## 📄 Licença

MIT
