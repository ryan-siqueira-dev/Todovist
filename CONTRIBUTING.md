# Contribuindo com o Todovist

Obrigado por dedicar tempo ao projeto. Mudanças pequenas, bem justificadas e cobertas por testes são mais fáceis de revisar.

## Preparar o ambiente

Requisitos: Git, Node.js 24 ou superior e npm.

```bash
git clone https://github.com/ryan-siqueira-dev/Todovist.git
cd Todovist
npm ci
cp .env.example .env
npm run db:migrate
```

Em dois terminais, execute `npm run dev:server` e `npm run dev`. O frontend estará em `http://localhost:5173` e usará o proxy local para a API.

## Branches e commits

Crie uma branch a partir da branch padrão atualizada:

```bash
git switch master
git pull --ff-only
git switch -c feat/minha-mudanca
```

Use commits curtos no padrão Conventional Commits, por exemplo: `feat: add task export`, `fix: reject invalid due date`, `docs: clarify backup steps` ou `test: cover expired sessions`.

## Verificações obrigatórias

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Use `npm run test:watch` durante o desenvolvimento e `npm run test:coverage` para inspecionar cobertura. Testes de backend devem criar um banco temporário e nunca apontar para `server/data` ou `data`.

## Pull requests

Antes de abrir o PR:

- mantenha o escopo focado e explique a motivação;
- atualize testes e documentação afetados;
- descreva impactos em segurança e persistência;
- inclua passos reproduzíveis e screenshots quando houver mudança visual;
- não inclua segredos, bancos SQLite, logs ou arquivos `.env`.

Ao contribuir, você concorda em seguir o [Código de Conduta](CODE_OF_CONDUCT.md). Questões de segurança devem seguir [SECURITY.md](SECURITY.md), nunca uma issue pública.
