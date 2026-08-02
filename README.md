# Todovist

Aplicação de gerenciamento de tarefas com contas de usuário. O projeto reúne uma interface React e um servidor Node.js com persistência em SQLite.

> Este é um projeto de estudo em revisão. Ainda não há deploy público nem garantia de uso em produção.

## Problema resolvido

O Todovist centraliza tarefas pessoais e permite que cada conta mantenha seus próprios dados, prioridades, categorias e datas de vencimento.

## Demonstração

Ainda não há uma aplicação publicada ou captura de tela versionada. Para avaliar a interface, execute o projeto localmente seguindo as instruções abaixo.

## Funcionalidades

- cadastro, login e logout;
- sessões armazenadas em cookie `HttpOnly`;
- tarefas separadas por usuário;
- criação, edição, conclusão e exclusão de tarefas;
- busca por título, descrição ou categoria;
- filtros para hoje, próximas e concluídas;
- prioridades, categorias e datas de vencimento;
- tema claro e escuro;
- interface responsiva.

## Tecnologias

- React;
- TypeScript;
- Vite;
- Node.js;
- SQLite;
- HTML e CSS.

## Estrutura básica

```text
.
├── server/
│   └── server.js      # API, autenticação, persistência e arquivos estáticos
├── src/
│   ├── App.tsx        # interface e estado principal
│   ├── api.ts         # comunicação com a API
│   ├── icons.tsx      # ícones da interface
│   ├── index.css      # estilos
│   └── types.ts       # tipos compartilhados no frontend
├── package.json
└── vite.config.ts
```

## Como executar

Requer Node.js 24 ou superior.

```bash
npm install
npm run dev:server
```

Em outro terminal:

```bash
npm run dev
```

O frontend será servido pelo Vite e encaminhará as requisições `/api` para o servidor na porta 3001.

## Build local

```bash
npm run build
npm run server
```

O banco é criado automaticamente em `server/data/todovist.db`.

## Verificações disponíveis

```bash
npm run lint
npm run build
```

O projeto ainda não possui testes automatizados. Portanto, autenticação, sessões e operações de tarefas também precisam de verificação manual.

## Decisões técnicas

- As senhas são derivadas com `scrypt`, usando salt individual.
- O token de sessão é aleatório e apenas seu hash é armazenado no banco.
- O cookie de sessão usa `HttpOnly` e `SameSite=Lax`.
- As consultas SQLite usam parâmetros para evitar concatenação de dados do usuário.
- O frontend e o servidor ficam no mesmo repositório para simplificar o estudo e a execução local.

## Limitações atuais

- não há proteção contra tentativas repetidas de login;
- não há recuperação de senha ou confirmação de e-mail;
- não há testes automatizados;
- `server.js`, `App.tsx` e `index.css` concentram responsabilidades;
- não existe deploy público mantido;
- o projeto não deve ser apresentado como pronto para produção.

## Aspectos estudados

O código permite revisar formulários, estado em React, consumo de API, autenticação baseada em sessão, hashing de senha, persistência relacional e separação de dados por usuário.

## Melhorias futuras

- adicionar testes de autenticação, validação e operações de tarefas;
- dividir servidor e interface em módulos menores;
- melhorar mensagens de erro e acessibilidade;
- adicionar limitação de tentativas de login;
- documentar uma estratégia de deploy;
- incluir uma captura de tela real.

## Autor

Ryan Siqueira — [GitHub](https://github.com/ryan-siqueira-dev)
