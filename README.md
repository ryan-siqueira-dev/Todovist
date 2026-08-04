# Todovist

[![CI](https://github.com/ryan-siqueira-dev/Todovist/actions/workflows/ci.yml/badge.svg)](https://github.com/ryan-siqueira-dev/Todovist/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-b42332.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D24-43853d.svg)](package.json)

Aplicação open source e self-hosted para gerenciamento pessoal de tarefas. Simples, rápida e privada: autenticação local, dados em SQLite e instalação com um único `docker compose up -d`.

O Todovist foi pensado para servidor doméstico, VPS, Raspberry Pi e homelab. Não inclui telemetria, analytics, serviços pagos, Redis ou banco externo obrigatório.

![Tela de autenticação do Todovist](docs/screenshots/todovist-login.png)

## Principais recursos

- Cadastro, login e logout com tarefas separadas por usuário.
- Criação, edição, conclusão e exclusão de tarefas.
- Busca por título, descrição ou categoria.
- Filtros para hoje, próximas e concluídas.
- Prioridades, categorias, prazos e indicadores de progresso.
- Temas claro e escuro e layout responsivo.
- Confirmação de exclusão, feedbacks de carregamento/erro e navegação por teclado.
- Nome da instância e abertura/fechamento de novos cadastros.
- Primeiro usuário como administrador, sem painel administrativo complexo.
- Exportação e importação das tarefas do usuário em JSON.
- SQLite persistente, migrations automáticas e health check.

## Demonstração

Não há uma demonstração pública oficial. Execute localmente com Docker e acesse [http://localhost:3001](http://localhost:3001). A primeira conta criada recebe permissão de administrador da instância.

## Tecnologias

- React 19, TypeScript e Vite no frontend.
- HTTP nativo do Node.js 24 no backend.
- `node:sqlite` e SQLite como armazenamento padrão.
- Node Test Runner para testes de integração.
- Docker e Docker Compose para self-hosting.

## Instalação rápida com Docker

Requisitos: Git, Docker Engine e Docker Compose v2.

```bash
git clone https://github.com/ryan-siqueira-dev/Todovist.git
cd Todovist
docker compose up -d
```

Abra `http://localhost:3001`. O frontend é compilado dentro da imagem e o banco é mantido no diretório local `./data`.

Confira o estado:

```bash
docker compose ps
docker compose logs -f todovist
curl http://localhost:3001/api/health
```

Para personalizar antes do primeiro start:

```bash
cp .env.example .env
docker compose up -d --build
```

No Docker Compose, `DATA_DIR` é definido como `/app/data` e ligado a `./data`. Não altere `PORT` interno; para publicar outra porta, ajuste a seção `ports` e defina `APP_URL` com a URL realmente usada pelos navegadores.

## Instalação manual

Requisitos: Node.js 24 ou superior, npm e Git.

```bash
git clone https://github.com/ryan-siqueira-dev/Todovist.git
cd Todovist
npm ci
cp .env.example .env
npm run db:migrate
npm run build
npm start
```

Antes de uma implantação manual pública, altere `NODE_ENV=production` no `.env` e configure `APP_URL` com a origem HTTPS real. A aplicação ficará disponível em `http://localhost:3001` com os valores de exemplo. O script `start` carrega `.env` quando o arquivo existe.

Para desenvolvimento, use dois terminais:

```bash
npm run dev:server
```

```bash
npm run dev
```

O Vite fica em `http://localhost:5173` e encaminha `/api` ao backend na porta 3001.

## Variáveis de ambiente

Consulte [.env.example](.env.example). Nenhuma variável secreta é necessária na configuração padrão.

| Variável | Padrão | Descrição |
| --- | --- | --- |
| `PORT` | `3001` | Porta do servidor Node. |
| `HOST` | `0.0.0.0` | Interface de rede usada pelo servidor. |
| `NODE_ENV` | `development` | Use `production` em implantação. Ativa cookie `Secure`. |
| `DATA_DIR` | `server/data` | Diretório persistente quando `DATABASE_PATH` não é definido. |
| `DATABASE_PATH` | `<DATA_DIR>/todovist.db` | Caminho completo opcional para o arquivo SQLite. |
| `APP_URL` | `http://localhost:<PORT>` | Origem pública canônica, usada na validação de `Origin` e `Host`. |
| `SESSION_DAYS` | `30` | Duração da sessão, entre 1 e 365 dias. |
| `INSTANCE_NAME` | `Todovist` no primeiro start | Sobrescreve e bloqueia o nome na interface quando definida. |
| `ALLOW_REGISTRATION` | `true` no primeiro start | Sobrescreve e bloqueia o controle de cadastros quando definida. |
| `TRUST_PROXY` | `false` | Confia em `X-Forwarded-*`; ative somente atrás de proxy controlado. |
| `ALLOWED_ORIGINS` | vazio | Origens extras separadas por vírgula. |
| `TRUSTED_HOSTS` | vazio | Hosts extras separados por vírgula. |
| `REQUEST_BODY_LIMIT` | `1048576` | Limite global do corpo JSON em bytes. |
| `AUTH_RATE_LIMIT` | `10` | Tentativas de login ou cadastro por janela e IP. |
| `AUTH_RATE_WINDOW_MINUTES` | `15` | Janela do rate limiting em minutos. |

Variáveis `INSTANCE_NAME` e `ALLOW_REGISTRATION` têm precedência sobre o banco. Quando não definidas, o administrador pode alterá-las na interface. Mesmo com cadastros desativados em uma instalação vazia, o primeiro cadastro é permitido para o bootstrap do administrador; os seguintes são bloqueados.

## Persistência de dados

O Compose monta:

```yaml
volumes:
  - ./data:/app/data
```

O arquivo principal é `data/todovist.db`; SQLite também pode criar temporariamente `todovist.db-wal` e `todovist.db-shm`. O diretório é ignorado pelo Git e não é substituído em rebuilds ou redeploys.

Migrations são executadas automaticamente antes de o servidor aceitar conexões. Para aplicá-las manualmente:

```bash
npm run db:migrate
```

## Backup e restauração

Faça backup antes de atualizar. Para garantir uma cópia consistente do banco e do WAL, pare o serviço brevemente:

```bash
docker compose stop todovist
tar -czf "todovist-backup-$(date +%F).tar.gz" data
docker compose start todovist
```

Restaure somente com o container parado e preserve a cópia atual:

```bash
docker compose stop todovist
mv data "data-before-restore-$(date +%s)"
tar -xzf todovist-backup-AAAA-MM-DD.tar.gz
docker compose up -d
```

Depois, valide `docker compose ps`, `docker compose logs todovist` e `/api/health`. Backups contêm nomes, e-mails, hashes de senha e tarefas; trate-os como dados privados e criptografe-os fora do servidor quando apropriado.

Na instalação manual, encerre `npm start` antes de copiar todo o `DATA_DIR`.

## Atualização da aplicação

```bash
docker compose stop todovist
tar -czf "todovist-pre-update-$(date +%F).tar.gz" data
git pull --ff-only
docker compose up -d --build
docker compose ps
```

Não exclua `./data`. Migrations são somente incrementais; restaure o backup se a atualização não for compatível com o ambiente.

## Arquitetura

```text
src/                         React, estado da interface e cliente HTTP
server/
├── app.js                   composição da aplicação
├── app/
│   ├── routes/              tabela de rotas
│   ├── controllers/         tradução HTTP
│   ├── services/            regras de negócio
│   ├── repositories/        queries SQLite parametrizadas
│   ├── middleware/          autenticação, segurança e erros
│   ├── validation/          contratos de entrada
│   └── utils/               utilitários pequenos e reutilizáveis
├── config/                  ambiente e defaults seguros
├── database/                conexão, migrations e executor
└── server.js                processo e encerramento gracioso
test/                        testes com bancos temporários
```

O backend mantém o servidor HTTP nativo porque a API é pequena, não precisa de plugins de framework e se beneficia de zero dependências de runtime no servidor. A separação em rotas, controllers, serviços e repositórios fornece limites claros sem introduzir ORM, injeção de dependência complexa ou abstrações próprias de sistemas maiores.

O acesso SQLite é síncrono. Isso simplifica consistência e reduz dependências para a carga pessoal esperada; workloads intensivos e múltiplas réplicas não são o objetivo desta versão.

## Rotas da API

| Método | Rota | Acesso | Finalidade |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Público | Estado da aplicação, banco e versão. |
| `GET` | `/api/instance` | Público | Nome, versão e disponibilidade de cadastro. |
| `GET` | `/api/auth/csrf` | Público | Emite token CSRF para o cliente web. |
| `POST` | `/api/auth/register` | Público/limitado | Cria usuário quando permitido. |
| `POST` | `/api/auth/login` | Público/limitado | Cria sessão. |
| `POST` | `/api/auth/logout` | Sessão/CSRF | Encerra sessão. |
| `GET` | `/api/auth/me` | Sessão | Retorna usuário atual. |
| `GET` / `POST` | `/api/todos` | Usuário | Lista ou cria tarefas. |
| `PUT` / `DELETE` | `/api/todos/:id` | Dono da tarefa | Atualiza ou exclui tarefa. |
| `GET` | `/api/todos/export` | Usuário | Exporta as próprias tarefas. |
| `POST` | `/api/todos/import` | Usuário/CSRF | Importa até 1000 tarefas. |
| `GET` / `PUT` | `/api/instance/settings` | Administrador | Lê ou altera configurações essenciais. |

Operações mutáveis exigem `Content-Type: application/json`, origem confiável e `X-CSRF-Token`. A interface web gerencia o token automaticamente.

## Segurança

- Senhas com scrypt e salt individual.
- Comparação com `timingSafeEqual` e respostas genéricas de login.
- Tokens de sessão aleatórios; somente SHA-256 do token é armazenado.
- Cookies `HttpOnly`, `SameSite` e `Secure` em produção.
- Token CSRF, validação de `Origin`, `Host` e `Sec-Fetch-Site`.
- Rate limiting em memória para login/cadastro e limite global de corpo.
- Validação estrita, propriedades desconhecidas rejeitadas e queries parametrizadas.
- IDs de tarefas sempre associados ao usuário autenticado.
- Cabeçalhos CSP, frame, MIME, referrer e permissions policy.
- Foreign keys, WAL, índices e limpeza periódica de sessões expiradas.
- Logs em stdout/stderr sem corpo, senha, token, cookie ou cabeçalhos.

Política de senha: 8 a 128 caracteres (máximo de 256 bytes em UTF-8). Recomenda-se uma frase-senha longa e única.

Em reverse proxy, defina `APP_URL` para a URL HTTPS pública. Ative `TRUST_PROXY=true` somente se conexões diretas ao Node estiverem bloqueadas e o proxy remover cabeçalhos encaminhados fornecidos pelo cliente. Adicione origens/hosts extras apenas quando realmente necessários.

O rate limiting é local ao processo e não é compartilhado entre réplicas. A arquitetura v1.0.0 foi desenhada para uma única instância; esta documentação não afirma imunidade a vulnerabilidades nem adequação automática a qualquer ambiente. Consulte [SECURITY.md](SECURITY.md).

## Testes e qualidade

```bash
npm run lint
npm run typecheck
npm test
npm run test:watch
npm run test:coverage
npm run build
```

Os testes iniciam servidores em portas aleatórias e criam SQLite dentro do diretório temporário do sistema. O banco real não é aberto nem modificado.

A CI executa instalação limpa, lint, typecheck, testes e build em pushes e pull requests.

## Roadmap

Possibilidades futuras, sem compromisso de inclusão ou aumento de complexidade da instalação padrão:

- tarefas recorrentes e subtarefas;
- tags;
- compartilhamento opcional de listas;
- PostgreSQL como banco alternativo;
- PWA e notificações;
- API tokens;
- integração CalDAV;
- localização para outros idiomas;
- autenticação por provedores externos.

## Como contribuir

Leia [CONTRIBUTING.md](CONTRIBUTING.md), o [Código de Conduta](CODE_OF_CONDUCT.md) e a [Política de Segurança](SECURITY.md). Bugs, documentação e melhorias pequenas alinhadas a privacidade, simplicidade e self-hosting são bem-vindos.

## Licença

Todovist é distribuído sob a [licença MIT](LICENSE). Copyright © 2026 Ryan Siqueira.
