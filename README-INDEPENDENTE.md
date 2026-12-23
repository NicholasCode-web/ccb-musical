# CCB Musical — versão independente da Hostinger Horizons

Esta cópia remove a dependência do editor/runtime da Hostinger Horizons e prepara o app para execução própria.

## Stack preservada

- React + TypeScript + React Router + Vite (frontend e servidor Node)
- PocketBase 0.40.4 (API, autenticação e banco SQLite)
- Docker Compose para executar os serviços
- Caddy como proxy reverso e HTTPS automático em domínio público

## O que foi desacoplado

- Runtime, editor visual, sessão e plugins virtuais exclusivos da Horizons
- Rota PocketBase `/hcgi/platform`, substituída por `/pb`
- Scripts e hooks de promoção, dashboard, logs e envio de e-mail exclusivos do ambiente Hostinger foram movidos para `legacy-hostinger-hooks/` (não são carregados pelo PocketBase)
- Imagem de login da CDN Hostinger substituída por `public/login-frame.svg` provisório
- Scripts de instalação e execução atualizados para npm/Docker

## Teste local com Docker

1. Instale Docker Desktop (Windows/macOS) ou Docker Engine + Compose (Linux).
2. Copie `.env.example` para `.env`.
3. Gere uma chave com `openssl rand -hex 16` e preencha `PB_ENCRYPTION_KEY`.
4. Defina `PB_SUPERUSER_EMAIL` e `PB_SUPERUSER_PASSWORD` com uma senha forte.
5. Execute `docker compose up --build -d`.
6. Abra `http://localhost` e o painel PocketBase em `http://localhost/pb/_/`.
7. Crie o superusuário do PocketBase no primeiro acesso, caso ainda não exista.

## Publicação em servidor próprio

1. Contrate um VPS Linux (Ubuntu 24.04 recomendado) e aponte o DNS do domínio para o IP do VPS.
2. Instale Docker Engine e Docker Compose.
3. Envie esta pasta para o VPS, copie `.env.example` para `.env` e configure `DOMAIN` com seu domínio (por exemplo, `ccb.seudominio.com`). O Caddy solicitará e renovará o HTTPS automaticamente quando o DNS estiver apontado corretamente.
4. Execute `docker compose up --build -d`.
5. Confirme o acesso ao site, login, arquivos e painel `/pb/_/` antes de migrar usuários.
6. Configure backups automáticos do volume `pocketbase_data` e teste a restauração.

## IMPORTANTE: dados existentes

O ZIP exportado da Horizons contém código, migrações e hooks, mas não contém o banco de dados de produção (`pb_data`). Portanto, usuários, senhas, registros, fotos e documentos não são migrados apenas com este ZIP.

Antes de cancelar a Hostinger, faça um backup/exportação do PocketBase original, incluindo o banco SQLite e a pasta de arquivos (`storage`), ou use o backup oficial do PocketBase. Restaure esses dados no novo volume somente com o PocketBase parado e com versão compatível. Preserve a chave de criptografia original, se o banco atual tiver sido criado com uma.

## Configuração adicional necessária

- Configure SMTP próprio no painel PocketBase (Settings → Mail) para e-mails de autenticação/recuperação. Atualize também o endereço público da aplicação em Settings → Application para `https://seu-dominio.com/pb`. O mailer de conveniência da Hostinger foi desativado nesta cópia.
- Confira integrações externas, analytics, domínio, políticas de CORS e URLs públicas de arquivos.
- A arte de login `public/login-frame.svg` é provisória; substitua pelo arquivo original da identidade visual, se desejar.

## Desenvolvimento sem Docker (opcional)

- Instale Node.js 22+ e npm.
- Execute `npm install` na raiz.
- Inicie PocketBase 0.40.4 localmente na porta 8090, carregando `apps/pocketbase/pb_migrations` e `apps/pocketbase/pb_hooks`.
- Crie `apps/web/.env` com `VITE_POCKETBASE_URL=http://127.0.0.1:8090` e `POCKETBASE_URL=http://127.0.0.1:8090`.
- Execute `npm run dev` na raiz.

## Segurança

Nunca publique `.env`, `pb_data`, tokens, backups ou credenciais no Git. Não exponha a porta 8090 diretamente à internet; use o proxy HTTPS configurado.
