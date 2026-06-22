# Todovist

Aplicação completa de lista de tarefas feita com React, Vite, TypeScript, Node e SQLite.

Requer Node.js 24 ou superior.

## Recursos

- Criar, editar, concluir e excluir tarefas
- Busca por título, descrição ou categoria
- Filtros para hoje, próximas e concluídas
- Prioridades, categorias e datas de vencimento
- Progresso geral e indicadores
- Tema claro/escuro
- Layout responsivo para desktop e celular
- Preferência de tema salva no navegador
- Cadastro e login com sessão segura em cookie `HttpOnly`
- Banco SQLite com tarefas separadas por usuário

## Executar

```bash
npm install
npm run dev:server
```

Em outro terminal:

```bash
npm run dev
```

## Build de produção

```bash
npm run build
npm run server
```

O banco é criado automaticamente em `server/data/todovist.db`.
