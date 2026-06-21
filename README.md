# FluxoClaro

Aplicativo web de controle financeiro pessoal e administrativo, com painel de receitas, despesas, categorias, usuários e transações.

## Visão geral

- SPA estático em HTML/CSS/JavaScript
- PWA leve com service worker para caching básico
- Armazena dados no `localStorage`
- Inclui telas de login, cadastro e redefinição de senha
- Permite distinção entre usuário comum e administrador

## Recursos

- Login com contas de demonstração
- Painel de controle financeiro pessoal
- Gestão de categorias e transações
- Filtro de transações por tipo
- Persistência de dados no navegador
- Suporte a deploy em hosts de sites estáticos

## Estrutura do projeto

- `outputs/` — conteúdo final do app publicado
- `outputs/index.html` — página principal
- `outputs/app.js` — lógica da aplicação
- `outputs/styles.css` — estilos visuais
- `outputs/sw.js` — service worker
- `render.yaml` — configuração para deploy no Render
- `work/static-server.js` — servidor local simples para testar o app

## Instalação e execução local

### Usando um servidor estático simples

1. Abra o terminal na pasta do projeto.
2. Execute:

```powershell
node work/static-server.js
```

3. Acesse `http://127.0.0.1:4173`

### Apenas abrindo localmente

Você também pode abrir `outputs/index.html` diretamente no navegador, mas alguns recursos de PWA podem não funcionar corretamente devido a restrições de `file://`.

## Deploy

### Render

O projeto já inclui `render.yaml` configurado para publicar o conteúdo de `outputs` como site estático.

- Build Command: vazio
- Publish Directory: `outputs`

### Netlify

- Selecione este projeto no Netlify ou arraste a pasta `outputs`
- Use `outputs` como diretório público

O arquivo `_redirects` já está presente para manter o roteamento interno funcionando corretamente.

## Contas de demonstração

- Usuário comum: `ana@fluxoclaro.com` / `123456`
- Administrador: `admin@fluxoclaro.com` / `admin123`

## Observações

- Os dados são carregados a partir de um estado inicial (`seedState`) em `outputs/app.js`
- As alterações feitas na aplicação são salvas no `localStorage` do navegador
- Para limpar os dados, remova a chave `fluxoclaro-state-v1` do `localStorage`
