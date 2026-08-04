# Changelog

Todas as mudanças relevantes serão registradas neste arquivo. O formato segue [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o projeto adota [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [1.0.0] - 2026-08-04

### Adicionado

- Instalação self-hosted com Docker Compose e armazenamento SQLite persistente.
- Migrations, health check, configuração da instância e primeiro usuário administrador.
- Exportação e importação de tarefas em JSON.
- Testes de integração para autenticação, tarefas e proteções de requisição.
- CI, licença MIT e arquivos para colaboração open source.

### Alterado

- Backend modularizado mantendo o servidor HTTP nativo do Node.js.
- Segurança de sessão, validação, CSRF, rate limiting e cabeçalhos HTTP reforçados.
- Interface refinada com feedbacks, confirmação de exclusão e melhorias de acessibilidade.

### Segurança

- Tokens CSRF, verificação de `Origin` e `Host`, limite global de corpo e limpeza periódica de sessões.
- Metadados de tarefas passam a ser gerados exclusivamente no servidor.
