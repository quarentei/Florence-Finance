# PRB.md - Assistente Financeiro Pessoal com IA

## 1. Visão Geral

Aplicação web de controle financeiro pessoal com IA proativa que processa mensagens naturais e arquivos, gerando insights automáticos e ajudando o usuário a dominar suas finanças domésticas através de uma interface simples e poderosa.

## 2. Problema

Pessoas perdem controle financeiro por falta de tempo/disciplina para registrar gastos detalhadamente. Planilhas são complexas, apps tradicionais exigem categorização manual e múltiplos cliques.

## 3. Solução

Chat conversacional onde você simplesmente joga informações financeiras (texto, foto de nota, extrato PDF) e a IA:
- Extrai e categoriza automaticamente
- Alerta sobre gastos excessivos
- Sugere otimizações proativamente
- Gera dashboard visual em tempo real

## 4. Funcionalidades Core

### 4.1 Input Flexível
- **Chat por texto**: "Paguei 850 no mercado hoje"
- **Upload de arquivos**: Foto de nota fiscal, PDF de extrato bancário, print de pagamento
- **Mensagens batch**: "Janeiro: aluguel 2000, luz 180, internet 120"

### 4.2 IA Proativa
- Extração automática de dados (valores, datas, categorias)
- Categorização inteligente com aprendizado de padrões do usuário
- Alertas contextuais: "Seu gasto com delivery subiu 40% este mês"
- Sugestões: "Considere cancelar assinatura X (não usada em 3 meses)"
- Previsões: "No ritmo atual, você vai estourar R$500 do orçamento"

### 4.3 Dashboard Visual
- **Visão Mensal**: Receitas vs Despesas, saldo disponível
- **Centro de Custo**: Gráfico pizza com % por categoria (moradia, alimentação, transporte, etc)
- **Timeline**: Gastos diários com tags visuais
- **Comparativo**: Mês atual vs mês anterior
- **Metas**: Progresso visual de objetivos (ex: economizar R$1000)

### 4.4 Gestão de Categorias
- Categorias padrão (customizáveis)
- Subcategorias automáticas
- Tags flexíveis
- Regras de categorização ("Uber" → sempre Transporte)

## 5. Fluxo de Uso Típico

```
1. Usuário entra no app → Vê dashboard resumido
2. Clica no chat → "Gastei 45 reais no posto Ipiranga"
3. IA responde: "✓ Registrado: R$45 em Transporte/Combustível"
4. IA sugere: "💡 Você abasteceu 3x esta semana. Considere apps de carona."
5. Dashboard atualiza em tempo real
```

## 6. Arquitetura Técnica

### 6.1 Stack
```
Frontend: Next.js 15 + Tailwind
Backend: Next.js API Routes
Database: SQLite (better-sqlite3)
Auth: JWT + bcrypt
IA: Claude 3.5 Haiku via API
Deploy: Replit
```

### 6.2 Estrutura de Dados

```typescript
// Transação
{
  id: number
  user_id: number
  tipo: 'receita' | 'despesa'
  valor: number
  categoria: string
  descricao: string
  data: string // YYYY-MM-DD
  created_at: string
}

// Categoria
{
  id: number
  nome: string
  tipo: 'despesa' | 'receita'
  cor: string
  icon: string
  orcamento_padrao: number
}

// Resumo
{
  receitas: number
  despesas: number
  saldo: number
  por_categoria: {
    nome: string
    total: number
    percentual: number
    cor: string
    icon: string
  }[]
}
```

### 6.3 Prompt do Agente IA

```markdown
Extraia transações financeiras da mensagem em português do Brasil.

CATEGORIAS DISPONÍVEIS:
Moradia, Alimentação, Transporte, Saúde, Lazer, Outros, Salário, Freelance

REGRAS DE EXTRAÇÃO:
1. Valor: sempre em reais (aceitar vírgula ou ponto como decimal)
2. Data:
   - "hoje" = [data_atual]
   - "ontem" = [data_atual - 1]
   - "dia X" = [usar dia mencionado do mês/ano atual]
   - Se não mencionado = [data_atual]
3. Tipo: 
   - Verbos de gasto (paguei, gastei, comprei) = "despesa"
   - Verbos de ganho (recebi, ganhei) = "receita"
4. Categoria: mapear para uma das categorias disponíveis
5. Descrição: resumir em máx 4 palavras

FORMATO DE SAÍDA (JSON):
{
  "transacoes": [
    {
      "tipo": "despesa",
      "valor": 850.00,
      "categoria": "Alimentação",
      "descricao": "Compra mercado",
      "data": "2025-02-06"
    }
  ],
  "mensagem": "✓ Registrado: R$ 850 em Alimentação"
}
```

## 7. Interface (Wireframe Mental)

```
┌─────────────────────────────────────┐
│ 💰 Fevereiro 2025        [Perfil]   │
├─────────────────────────────────────┤
│ Saldo Mensal: R$ 1.245,00          │
│ ━━━━━━━━━━━━━━━━━░░░░░  75% gasto  │
│                                     │
│ 📊 Gastos por Categoria             │
│  🏠 Moradia........... R$ 2.500 40% │
│  🍔 Alimentação....... R$ 1.200 19% │
│  🚗 Transporte........ R$ 800  13%  │
│  💳 Outros............ R$ 1.750 28% │
│                                     │
│ 💬 [Escreva ou envie arquivo...]    │
│    "Paguei 180 na conta de luz"    │
│                         [Enviar] 📎 │
└─────────────────────────────────────┘
```

## 8. Diferenciais

✅ **Zero fricção**: Joga texto/arquivo e pronto  
✅ **IA que pensa por você**: Não precisa lembrar de categorizar  
✅ **Proativa**: Te alerta antes de estourar orçamento  
✅ **Simples mas completa**: Um lugar para TODA gestão financeira  
✅ **Privacidade**: Dados criptografados, IA não treina com seus dados  
✅ **Low budget**: Custo ~R$0,02/mês por usuário

## 9. MVP - Fase 1 (2-3 semanas)

**Escopo mínimo viável:**
- [x] Autenticação (email/senha)
- [x] Chat funcional com Claude API
- [x] Extração de transação por texto simples
- [x] CRUD de transações (API completa)
- [x] 8 categorias padrão
- [ ] Dashboard com: total mês, gráfico pizza, lista de transações
- [ ] Responsivo mobile-first

**Fora do MVP:**
- Upload de arquivos (Fase 2)
- Metas financeiras (Fase 2)
- Alertas proativos complexos (Fase 2)
- Recorrências automáticas (Fase 3)

## 10. Métricas de Sucesso

- Tempo médio de registro: < 10 segundos
- Acurácia da IA em categorização: > 85%
- Usuário registra gastos ≥ 5x/semana
- NPS > 50 após 1 mês de uso

## 11. Riscos e Mitigações

| Risco | Mitigação |
|-------|-----------|
| IA categorizar errado | Permitir edição rápida + aprendizado |
| Custo da API Claude | Cache de respostas + modelo Haiku (10x mais barato) |
| Usuário não engajar | Lembretes suaves + insights motivadores |
| Segurança de dados | JWT + bcrypt + SQLite local |

## 12. Roadmap Futuro

**Fase 2 (1-2 meses):**
- OCR de notas fiscais
- Metas e objetivos
- Relatórios mensais PDF
- Compartilhamento familiar

**Fase 3 (3-6 meses):**
- Recorrências inteligentes (contas fixas)
- Exportação de dados (CSV, Excel)
- Multi-moeda para viagens
- Modo offline com sincronização

---

## 13. Tecnologia Implementada

### Stack Final
- **Runtime**: Node.js 20
- **Framework**: Next.js 15 (App Router)
- **UI**: Tailwind CSS (sem bibliotecas extras)
- **Database**: SQLite (better-sqlite3)
- **Auth**: JWT (jose) + bcrypt
- **IA**: Claude 3.5 Haiku (Anthropic API)
- **Dev**: VSCode local
- **Prod**: Replit

### APIs Implementadas

**Autenticação:**
- `POST /api/auth/login` - Login
- `POST /api/auth/register` - Registro
- `POST /api/auth/logout` - Logout

**Transações:**
- `GET /api/transactions?month=YYYY-MM` - Listar + resumo
- `POST /api/transactions` - Criar
- `PATCH /api/transactions` - Atualizar
- `DELETE /api/transactions?id=X` - Deletar

**Chat IA:**
- `POST /api/chat` - Processar mensagem natural

### Banco de Dados

**Tabelas:**
- `users` - Usuários
- `categories` - Categorias (8 padrão)
- `transactions` - Transações
- `user_budgets` - Orçamentos personalizados

**Categorias Padrão:**
1. 🏠 Moradia (R$ 2.000)
2. 🍔 Alimentação (R$ 1.000)
3. 🚗 Transporte (R$ 500)
4. 💊 Saúde (R$ 300)
5. 🎮 Lazer (R$ 400)
6. 📦 Outros (R$ 300)
7. 💵 Salário (receita)
8. 💼 Freelance (receita)

## 14. Estimativa de Custos (Replit)

### Replit
- **Assinatura**: Grátis (você já tem)
- **Always-on**: Incluído

### Anthropic API
**Por usuário (100 transações/mês):**
- Input: 250 tokens × 100 = 25k tokens = $0.00075
- Output: 150 tokens × 100 = 15k tokens = $0.00225
- **Total**: $0.003/mês = R$ 0,015/mês

**Para 10 usuários ativos:** R$ 0,15/mês  
**Para 100 usuários:** R$ 1,50/mês

## 15. Próximos Passos Imediatos

**Status Atual:**
- ✅ Backend completo (API + DB + Auth + IA)
- ✅ Documentação (README + DEPLOY)
- ⏳ **Falta: Frontend (páginas + componentes)**

**A fazer:**
1. Página de Login (`src/app/login/page.tsx`)
2. Página de Registro (`src/app/register/page.tsx`)
3. Dashboard (`src/app/dashboard/page.tsx`)
4. Componentes:
   - Chat interface
   - Cards de resumo
   - Gráfico de pizza (CSS puro)
   - Lista de transações

**Tempo estimado:** 1-2 dias

---

**Desenvolvido para ser simples, poderoso e ultra low-budget!** 💰✨
