# CCB Musical

Sistema de organização musical para aulas de teoria e prática de instrumentos de corda, usado no trabalho voluntário de ensino de música. A ideia é tirar do papel o controle de alunos, aulas, frequência, avaliações e ensaios.

## O que ele faz

- **Alunos e instrutores:** cadastro, ficha do aluno e acompanhamento individual
- **Aulas e frequência:** registro de aulas, histórico e controle de presença com relatórios
- **Avaliações:** aplicação e correção de provas de teoria musical
- **Ensaios regionais:** organização de ensaios e convites
- **Materiais e relatórios:** materiais de estudo, balanço da orquestra e acompanhamento de hinos

## Tecnologias

- **Front-end:** React, TypeScript, React Router, Vite e Tailwind CSS
- **Back-end:** Node.js e PocketBase (API, autenticação e banco SQLite)
- **Infraestrutura:** Docker Compose e Caddy como proxy reverso com HTTPS automático

## Como rodar localmente

Pré-requisitos: Docker Desktop ou Docker Engine com Compose.

```bash
cp .env.example .env
# preencha PB_ENCRYPTION_KEY, PB_SUPERUSER_EMAIL e PB_SUPERUSER_PASSWORD no .env
docker compose up --build -d
```

Depois abra `http://localhost`. O painel do PocketBase fica em `http://localhost/pb/_/`.

Para desenvolvimento sem Docker, veja os detalhes em [README-INDEPENDENTE.md](README-INDEPENDENTE.md).

## Autor

**Nicholas de Britto Zorante** — [LinkedIn](https://www.linkedin.com/in/nicholas-britto-143b04201)
