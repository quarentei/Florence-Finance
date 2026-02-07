# 🚀 Deploy no Replit

Guia passo a passo para fazer deploy do Financeiro IA no Replit.

## Pré-requisitos

✅ Projeto funcionando no VSCode  
✅ Conta Replit com assinatura (você já tem)  
✅ Chave da API Anthropic  

## Passo 1: Preparar o Projeto

Antes de enviar para o Replit, certifique-se de que:

```bash
# 1. Testar localmente
npm run dev

# 2. Fazer build
npm run build

# 3. Verificar se não há erros
npm run lint
```

## Passo 2: Criar Repl

### Opção A: Import from GitHub (Recomendado)

1. Faça push do código para GitHub
2. No Replit, clique em **"Create Repl"**
3. Escolha **"Import from GitHub"**
4. Cole a URL do seu repositório
5. Selecione template **"Node.js"**
6. Clique em **"Import from GitHub"**

### Opção B: Upload Manual

1. No Replit, clique em **"Create Repl"**
2. Escolha template **"Node.js"**
3. Nomeie como `financeiro-ia`
4. No editor, deletar todos os arquivos padrão
5. Fazer upload da pasta completa do projeto

## Passo 3: Configurar Secrets (Variáveis de Ambiente)

No Replit, clique no ícone de **cadeado** (🔒) na sidebar esquerda:

Adicione as seguintes secrets:

```
Key: ANTHROPIC_API_KEY
Value: sk-ant-xxxxxxxxxx

Key: JWT_SECRET
Value: [gere uma string aleatória de 32+ caracteres]

Key: NODE_ENV
Value: production
```

**Para gerar JWT_SECRET:**
```bash
# No terminal do Replit:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Passo 4: Instalar Dependências

No Shell do Replit:

```bash
npm install
```

**Nota:** Se der erro com `better-sqlite3`, tente:

```bash
npm install --build-from-source better-sqlite3
```

## Passo 5: Inicializar Banco de Dados

```bash
npm run db:init
```

Você deve ver:
```
✅ Banco de dados inicializado com sucesso!
📝 Usuário de teste criado:
   Email: teste@teste.com
   Senha: 123456
```

## Passo 6: Configurar .replit

Criar arquivo `.replit` na raiz:

```toml
run = "npm start"
entrypoint = "src/app/page.tsx"

[nix]
channel = "stable-24_05"

[deployment]
run = ["sh", "-c", "npm run build && npm start"]
deploymentTarget = "cloudrun"

[[ports]]
localPort = 3000
externalPort = 80
```

## Passo 7: Build e Start

```bash
# Build
npm run build

# Start
npm start
```

O Replit automaticamente abrirá a URL do seu app.

## Passo 8: Configurar Always On (Opcional)

Se você quer que o app fique online 24/7:

1. Abrir **Settings** (⚙️)
2. Na seção **"Always On"**, clicar em **"Enable"**
3. Confirmar

**Nota:** Always On está incluído na sua assinatura Replit!

## 🌐 URL do App

Seu app ficará disponível em:
```
https://financeiro-ia-seuusername.replit.app
```

Você pode compartilhar essa URL com outros usuários.

## 🐛 Troubleshooting

### Problema: "Cannot find module 'better-sqlite3'"

```bash
# Limpar node_modules e reinstalar
rm -rf node_modules package-lock.json
npm install
```

### Problema: "Database locked"

```bash
# Remover banco e recriar
rm database.db
npm run db:init
```

### Problema: Build falha com erro de memória

Edite `next.config.js` e adicione:

```js
const nextConfig = {
  // ... configs existentes
  experimental: {
    workerThreads: false,
    cpus: 1
  }
}
```

### Problema: "PORT already in use"

No Replit, não precisa configurar porta. O Next.js usa a porta 3000 automaticamente e o Replit faz o proxy.

Se mesmo assim der erro:

```bash
# Matar processos
pkill -f node
npm start
```

### Problema: Secrets não estão sendo lidas

1. Verificar que você usou o painel de Secrets (🔒) e não o arquivo `.env`
2. Reiniciar o Repl (Stop → Run)
3. Verificar no console com:
```bash
node -e "console.log(process.env.ANTHROPIC_API_KEY)"
```

### Problema: Next.js não encontra páginas

```bash
# Rebuild completo
rm -rf .next
npm run build
npm start
```

## 📊 Monitoramento

### Logs

Ver logs em tempo real:
```bash
npm start
```

### Uso de CPU/Memória

No Replit, vá em **"Resources"** para ver métricas.

### Custos da API

Monitorar uso da Anthropic em:
https://console.anthropic.com/settings/usage

## 🔄 Atualizações

Para atualizar o código:

### Se usou GitHub:
1. Push para GitHub
2. No Replit, clicar em **"Pull from GitHub"**
3. Fazer build: `npm run build`
4. Reiniciar: `npm start`

### Se fez upload manual:
1. Fazer upload dos arquivos modificados
2. Fazer build: `npm run build`
3. Reiniciar: `npm start`

## 🔐 Segurança

### Backup do Banco

Fazer backup periódico do `database.db`:

```bash
# No Shell do Replit
cp database.db database.backup.$(date +%Y%m%d).db
```

Para download, clicar com botão direito no arquivo → Download.

### Rotação de Secrets

Trocar secrets periodicamente:

1. Gerar novo JWT_SECRET
2. Atualizar no painel Secrets
3. Reiniciar app

**⚠️ Atenção:** Trocar JWT_SECRET vai deslogar todos os usuários.

## ✅ Checklist Pós-Deploy

- [ ] App carrega em `https://....replit.app`
- [ ] Login funciona com usuário de teste
- [ ] Chat registra transações corretamente
- [ ] Dashboard atualiza em tempo real
- [ ] Responsivo no mobile
- [ ] Secrets configurados corretamente
- [ ] Always On ativado (se necessário)

## 📞 Suporte

Se tiver problemas:

1. Verificar logs no Shell do Replit
2. Testar localmente primeiro (VSCode)
3. Ver documentação oficial: https://docs.replit.com

---

**Pronto!** Seu app de controle financeiro com IA está no ar! 🎉
