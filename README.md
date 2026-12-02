# HoldBox — loja de sneakers

Projeto de portfólio que simula uma experiência de e-commerce de tênis, com interface responsiva e autenticação local demonstrativa.

![Página inicial da HoldBox](docs/interface.png)

> **Versão original (2023):** [acesse o código preservado na branch `versao-original-2023`](https://github.com/tiago220403/projeto-loja-tenis/tree/versao-original-2023). O histórico original está intacto.

## Funcionalidades

- Catálogo de 15 modelos com busca, filtro por marca e ordenação de preço.
- Detalhes individuais, seleção de numeração e adição ao carrinho.
- Carrinho persistente no navegador, quantidades, remoção e cálculo em centavos.
- Cadastro, login, sessão e logout com backend Node.js e SQLite.

## Executar localmente

Requer Node.js 22.13 ou superior (SQLite integrado). Não precisa de instalar dependências.

```sh
git clone https://github.com/tiago220403/projeto-loja-tenis.git
cd projeto-loja-tenis
npm start
```

Abra http://localhost:3000. Para rodar os testes automatizados: `npm test`.

### Validação

Os testes existentes verificam catálogo e cálculo em centavos, além de cadastro, sessão, logout e login persistente. Execute-os após qualquer alteração. Para uma verificação manual, explore o catálogo, selecione uma numeração, adicione itens à sacola e confira as quantidades e o total.

## Estrutura

- `public/` — interface, catálogo, estilos e imagens.
- `src/` — servidor HTTP, autenticação e banco SQLite.
- `tests/` — testes automatizados de catálogo e autenticação.
- `legacy/` — fontes HTML, CSS e JS originais preservadas para referência histórica; a versão ativa está em `public/`.
- `data/` — banco local gerado automaticamente e ignorado pelo Git.

## Segurança e escopo

Senhas são derivadas no servidor com scrypt e salt individual, nunca armazenadas em texto puro ou no navegador. Sessões aleatórias são armazenadas no banco por hash e entregues em cookies HttpOnly e SameSite. O servidor limita tentativas de autenticação e usa consultas parametrizadas. O carrinho guarda somente identificadores, numerações e quantidades no localStorage.

É um ambiente educacional, sem pagamentos, pedidos ou envio. Use credenciais exclusivas de teste. Para publicar com autenticação, é necessário hospedar o servidor com HTTPS, definir `NODE_ENV=production` (cookies Secure), usar armazenamento persistente e configurar proteção operacional. GitHub Pages sozinho não executa este backend.

