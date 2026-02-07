const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

console.log('🔧 Inicializando banco de dados...');

try {
  // Criar/abrir banco de dados
  const db = new Database('database.db');
  
  // Ler e executar SQL
  const sql = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8');
  db.exec(sql);
  
  console.log('✅ Banco de dados inicializado com sucesso!');
  console.log('📝 Usuário de teste criado:');
  console.log('   Email: teste@teste.com');
  console.log('   Senha: 123456');
  
  db.close();
} catch (error) {
  console.error('❌ Erro ao inicializar banco:', error.message);
  process.exit(1);
}
