# Assinaturas / Angular

[Read in English](./README.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE) ![Free](https://img.shields.io/badge/price-free-brightgreen)

Plataforma de assinaturas/membership em Angular 19 + Tailwind: planos mensal/anual, checkout de assinatura, conteúdo exclusivo por plano, e gestão (assinantes, planos, faturas, conteúdo) com dashboard MRR/churn e relatórios. i18n pt-BR/en/es, PWA, dark mode.

## Destaques

- Planos mensal/anual + checkout de assinatura
- Conteúdo exclusivo liberado por plano
- Assinantes, faturas e cobranças
- Dashboard: MRR, churn, LTV + relatórios
- i18n pt-BR/en/es, PWA, dark mode

## Telas em destaque

- Planos: Mensal/anual
- Conteúdo: Exclusivo por plano
- Assinantes: Faturas e LTV
- Dashboard: MRR e churn

## Stack

- Angular 19
- TypeScript
- Tailwind CSS v4
- Transloco
- ApexCharts
- RxJS

## Requisitos

- Node.js 20 ou mais novo, com npm

## Como rodar

```bash
npm install
npm run dev
```

O servidor de desenvolvimento mostra a URL local para abrir.

Conta de demonstração:

- `admin@membros.com` / `demo123`

## Build de produção

```bash
npm run build
```

Gera o pacote de produção em `dist/`; para conferir localmente, `npm run preview`. Qualquer hospedagem estática serve; para as rotas no cliente, redirecione caminhos desconhecidos para `index.html`.

## Estrutura do projeto

```
src/app/
├── components/  app, layout, mb, ui
├── core/  guards, services
├── data/
├── lib/
├── pages/  app, public
```

## Outras tecnologias

Este template também existe em outras 4 tecnologias, com as mesmas telas e a mesma identidade visual. Todas são gratuitas:

- React 19: https://github.com/danilo62x/membership-react
- Vue 3: https://github.com/danilo62x/membership-vue3
- Laravel 11: https://github.com/danilo62x/membership-laravel
- HTML estático: https://github.com/danilo62x/membership-html

Mais templates gratuitos (painéis admin, sistemas por segmento e apps Flutter): https://github.com/danilo62x?tab=repositories

## Licença

[MIT](./LICENSE), copyright 2026 Danilo Quinelato.
