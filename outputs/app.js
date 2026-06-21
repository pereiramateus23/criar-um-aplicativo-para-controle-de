const STORAGE_KEY = "fluxoclaro-state-v1";

const seedState = {
  session: null,
  nav: "dashboard",
  txFilter: { q: "", type: "all" },
  users: [
    {
      id: "u-admin",
      name: "Marina Admin",
      email: "admin@fluxoclaro.com",
      password: "admin123",
      role: "admin",
      active: true,
      createdAt: "2026-01-08"
    },
    {
      id: "u-ana",
      name: "Ana Ribeiro",
      email: "ana@fluxoclaro.com",
      password: "123456",
      role: "user",
      active: true,
      createdAt: "2026-02-14"
    },
    {
      id: "u-lucas",
      name: "Lucas Nascimento",
      email: "lucas@fluxoclaro.com",
      password: "123456",
      role: "user",
      active: true,
      createdAt: "2026-03-02"
    },
    {
      id: "u-bia",
      name: "Beatriz Lima",
      email: "bia@fluxoclaro.com",
      password: "123456",
      role: "user",
      active: false,
      createdAt: "2026-03-19"
    }
  ],
  categories: [
    { id: "c-salario", name: "Salário", type: "income", active: true },
    { id: "c-freela", name: "Freelance", type: "income", active: true },
    { id: "c-rend", name: "Rendimentos", type: "income", active: true },
    { id: "c-moradia", name: "Moradia", type: "expense", active: true },
    { id: "c-mercado", name: "Mercado", type: "expense", active: true },
    { id: "c-transporte", name: "Transporte", type: "expense", active: true },
    { id: "c-saude", name: "Saúde", type: "expense", active: true },
    { id: "c-lazer", name: "Lazer", type: "expense", active: true }
  ],
  transactions: [
    { id: "t1", userId: "u-ana", type: "income", categoryId: "c-salario", amount: 7200, date: "2026-06-01", description: "Salário mensal" },
    { id: "t2", userId: "u-ana", type: "expense", categoryId: "c-moradia", amount: 2100, date: "2026-06-03", description: "Aluguel" },
    { id: "t3", userId: "u-ana", type: "expense", categoryId: "c-mercado", amount: 486.72, date: "2026-06-04", description: "Compras da semana" },
    { id: "t4", userId: "u-ana", type: "expense", categoryId: "c-transporte", amount: 186.4, date: "2026-06-05", description: "Combustível" },
    { id: "t5", userId: "u-ana", type: "income", categoryId: "c-freela", amount: 1350, date: "2026-05-24", description: "Projeto de consultoria" },
    { id: "t6", userId: "u-lucas", type: "income", categoryId: "c-salario", amount: 5800, date: "2026-06-01", description: "Salário" },
    { id: "t7", userId: "u-lucas", type: "expense", categoryId: "c-mercado", amount: 622.1, date: "2026-06-02", description: "Supermercado" },
    { id: "t8", userId: "u-lucas", type: "expense", categoryId: "c-lazer", amount: 310, date: "2026-06-04", description: "Restaurantes" },
    { id: "t9", userId: "u-bia", type: "income", categoryId: "c-rend", amount: 940, date: "2026-05-28", description: "Dividendos" },
    { id: "t10", userId: "u-bia", type: "expense", categoryId: "c-saude", amount: 420, date: "2026-06-01", description: "Consultas" }
  ]
};

let state = loadState();
let draftTransaction = null;
let selectedUserId = null;
let toastTimer = null;

const app = document.querySelector("#app");
const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const dateFmt = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" });
// O código a seguir é responsável por gerenciar o estado da aplicação, renderizar as telas e lidar com as interações do usuário. Ele utiliza armazenamento local para persistência e manipula os dados de usuários, categorias e transações conforme as ações realizadas.
function clone(value) {
  return JSON.parse(JSON.stringify(value));
}
// Carrega o estado salvo no localStorage ou retorna o estado inicial se não houver nada salvo ou se ocorrer um erro ao carregar.
function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return clone(seedState);
  try {
    return { ...clone(seedState), ...JSON.parse(saved) };
  } catch {
    return clone(seedState);
  }
}
// Salva o estado atual no localStorage como uma string JSON.
function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
// Gera um identificador único para novos registros, combinando um prefixo, o timestamp atual e uma parte aleatória.
function id(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function money(value) {
  return brl.format(Number(value || 0));
}

function formatDate(date) {
  return dateFmt.format(new Date(`${date}T00:00:00Z`));
}

function currentUser() {
  return state.users.find((user) => user.id === state.session?.userId) || null;
}

function categories(type, activeOnly = false) {
  return state.categories
    .filter((category) => category.type === type && (!activeOnly || category.active))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

function categoryName(categoryId) {
  return state.categories.find((category) => category.id === categoryId)?.name || "Categoria removida";
}

function userTransactions(userId = currentUser()?.id) {
  return state.transactions
    .filter((transaction) => transaction.userId === userId)
    .sort((a, b) => b.date.localeCompare(a.date));
}

function sumTransactions(transactions, type) {
  return transactions
    .filter((transaction) => transaction.type === type)
    .reduce((sum, transaction) => sum + Number(transaction.amount), 0);
}

function groupedByCategory(type, transactions = state.transactions) {
  return categories(type)
    .map((category) => ({
      ...category,
      total: transactions
        .filter((transaction) => transaction.type === type && transaction.categoryId === category.id)
        .reduce((sum, transaction) => sum + Number(transaction.amount), 0)
    }))
    .filter((category) => category.total > 0)
    .sort((a, b) => b.total - a.total);
}

function setNav(nav) {
  state.nav = nav;
  saveState();
  render();
}

function showToast(text) {
  let toast = document.querySelector(".toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "toast";
    document.body.appendChild(toast);
  }
  toast.textContent = text;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function render() {
  const user = currentUser();
  if (!user) {
    renderAuth();
    return;
  }
  renderShell(user);
  queueCharts();
}

function renderAuth(mode = "login") {
  app.innerHTML = `
    <main class="auth-shell">
      <section class="auth-panel">
        <div class="brand"><span class="brand-mark">FC</span><span>FluxoClaro</span></div>
        <div class="auth-copy">
          <h1>Controle financeiro com visão limpa.</h1>
          <p>Registre receitas e despesas, acompanhe indicadores pessoais e administre categorias, usuários e volumes globais em um painel profissional.</p>
        </div>
        <form class="auth-form" data-auth-form>
          ${authFormTemplate(mode)}
        </form>
        <div class="demo-box">
          <strong>Acessos de demonstração</strong><br />
          Usuário: ana@fluxoclaro.com / 123456<br />
          Administrador: admin@fluxoclaro.com / admin123
          <div class="install-note">No celular, abra pelo navegador e use a opção de instalar/adicionar à tela inicial.</div>
        </div>
      </section>
      <section class="auth-visual" aria-hidden="true">
        <div class="visual-board">
          <div class="visual-panel">
            <h2>Panorama mensal</h2>
            <div class="bar-stack">
              <div class="bar-line"><span>Receitas</span><div class="bar-track"><div class="bar-fill" style="width: 88%"></div></div><strong>R$ 8,5k</strong></div>
              <div class="bar-line"><span>Despesas</span><div class="bar-track"><div class="bar-fill expense" style="width: 54%"></div></div><strong>R$ 3,1k</strong></div>
              <div class="bar-line"><span>Saldo</span><div class="bar-track"><div class="bar-fill" style="width: 64%; background: var(--blue)"></div></div><strong>R$ 5,4k</strong></div>
            </div>
          </div>
          <div class="finance-strip">
            <div class="visual-panel mini-ledger">
              <div class="mini-item"><span>Salário</span><strong>+ R$ 7.200</strong></div>
              <div class="mini-item"><span>Moradia</span><strong>- R$ 2.100</strong></div>
              <div class="mini-item"><span>Freelance</span><strong>+ R$ 1.350</strong></div>
            </div>
            <div class="visual-panel">
              <h2>Categorias ativas</h2>
              <div class="bar-stack">
                <div class="bar-line"><span>Mercado</span><div class="bar-track"><div class="bar-fill expense" style="width: 70%"></div></div><strong>31%</strong></div>
                <div class="bar-line"><span>Lazer</span><div class="bar-track"><div class="bar-fill expense" style="width: 39%"></div></div><strong>17%</strong></div>
                <div class="bar-line"><span>Saúde</span><div class="bar-track"><div class="bar-fill expense" style="width: 24%"></div></div><strong>9%</strong></div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  `;

  document.querySelector("[data-auth-form]").addEventListener("submit", (event) => {
    event.preventDefault();
    if (mode === "reset") handleReset(event.currentTarget);
    if (mode === "signup") handleSignup(event.currentTarget);
    if (mode === "login") handleLogin(event.currentTarget);
  });
  document.querySelectorAll("[data-auth-mode]").forEach((button) => {
    button.addEventListener("click", () => renderAuth(button.dataset.authMode));
  });
}

function authFormTemplate(mode) {
  if (mode === "reset") return resetFormTemplate();
  if (mode === "signup") return signupFormTemplate();
  return loginFormTemplate();
}

function loginFormTemplate() {
  return `
    <label class="field"><span>E-mail</span><input name="email" type="email" autocomplete="email" required value="ana@fluxoclaro.com" /></label>
    <label class="field"><span>Senha</span><input name="password" type="password" autocomplete="current-password" required value="123456" /></label>
    <div class="message" data-message></div>
    <div class="auth-actions">
      <button class="btn primary" type="submit">Entrar</button>
      <button class="btn" type="button" data-auth-mode="signup">Criar conta</button>
      <button class="btn ghost" type="button" data-auth-mode="reset">Redefinir senha</button>
    </div>
  `;
}

function signupFormTemplate() {
  return `
    <label class="field"><span>Nome completo</span><input name="name" autocomplete="name" required maxlength="70" /></label>
    <label class="field"><span>E-mail</span><input name="email" type="email" autocomplete="email" required /></label>
    <label class="field"><span>Senha</span><input name="password" type="password" minlength="6" autocomplete="new-password" required /></label>
    <label class="field"><span>Confirmar senha</span><input name="confirmPassword" type="password" minlength="6" autocomplete="new-password" required /></label>
    <div class="message" data-message></div>
    <div class="auth-actions">
      <button class="btn primary" type="submit">Criar conta gratuita</button>
      <button class="btn ghost" type="button" data-auth-mode="login">Já tenho acesso</button>
    </div>
  `;
}

function resetFormTemplate() {
  return `
    <label class="field"><span>E-mail cadastrado</span><input name="email" type="email" autocomplete="email" required /></label>
    <label class="field"><span>Nova senha</span><input name="password" type="password" minlength="6" autocomplete="new-password" required /></label>
    <div class="message" data-message></div>
    <div class="auth-actions">
      <button class="btn primary" type="submit">Salvar nova senha</button>
      <button class="btn ghost" type="button" data-auth-mode="login">Voltar ao login</button>
    </div>
  `;
}

function handleLogin(form) {
  const data = new FormData(form);
  const email = String(data.get("email")).trim().toLowerCase();
  const password = String(data.get("password"));
  const user = state.users.find((item) => item.email.toLowerCase() === email && item.password === password);
  const message = form.querySelector("[data-message]");

  if (!user) {
    message.textContent = "E-mail ou senha inválidos.";
    return;
  }
  if (!user.active) {
    message.textContent = "Esta conta está bloqueada. Fale com o administrador.";
    return;
  }

  state.session = { userId: user.id };
  state.nav = user.role === "admin" ? "admin-dashboard" : "dashboard";
  saveState();
  render();
}

function handleReset(form) {
  const data = new FormData(form);
  const email = String(data.get("email")).trim().toLowerCase();
  const user = state.users.find((item) => item.email.toLowerCase() === email);
  const message = form.querySelector("[data-message]");

  if (!user) {
    message.classList.remove("ok");
    message.textContent = "Nenhuma conta encontrada para este e-mail.";
    return;
  }

  user.password = String(data.get("password"));
  saveState();
  message.classList.add("ok");
  message.textContent = "Senha atualizada. Você já pode entrar.";
}

function handleSignup(form) {
  const data = new FormData(form);
  const name = String(data.get("name")).trim();
  const email = String(data.get("email")).trim().toLowerCase();
  const password = String(data.get("password"));
  const confirmPassword = String(data.get("confirmPassword"));
  const message = form.querySelector("[data-message]");

  if (password !== confirmPassword) {
    message.textContent = "As senhas precisam ser iguais.";
    return;
  }
  if (state.users.some((user) => user.email.toLowerCase() === email)) {
    message.textContent = "Este e-mail já está cadastrado.";
    return;
  }

  const user = {
    id: id("u"),
    name,
    email,
    password,
    role: "user",
    active: true,
    createdAt: new Date().toISOString().slice(0, 10)
  };

  state.users.push(user);
  state.session = { userId: user.id };
  state.nav = "dashboard";
  saveState();
  render();
  showToast("Conta criada com sucesso.");
}

function renderShell(user) {
  const isAdmin = user.role === "admin";
  const navItems = isAdmin
    ? [
        ["admin-dashboard", "⌁", "Visão global"],
        ["categories", "+", "Categorias"],
        ["users", "◎", "Usuários"]
      ]
    : [
        ["dashboard", "⌁", "Dashboard"],
        ["transaction", "+", "Novo lançamento"],
        ["history", "≡", "Histórico"]
      ];

  app.innerHTML = `
    <div class="mobile-top">
      <button class="btn icon" data-menu aria-label="Abrir menu">☰</button>
      <div class="brand"><span class="brand-mark">FC</span><span>FluxoClaro</span></div>
    </div>
    <main class="app-shell">
      <aside class="sidebar" data-sidebar>
        <div class="brand"><span class="brand-mark">FC</span><span>FluxoClaro</span></div>
        <nav class="nav">
          ${navItems.map(([key, icon, label]) => `<button class="${state.nav === key ? "active" : ""}" data-nav="${key}"><span>${icon}</span>${label}</button>`).join("")}
        </nav>
        <div class="account-box">
          <div>
            <div class="account-name">${escapeHtml(user.name)}</div>
            <div class="account-role">${isAdmin ? "Administrador" : "Usuário final"}</div>
          </div>
          <button class="btn" data-logout>Sair</button>
        </div>
      </aside>
      <section class="content">
        ${isAdmin ? renderAdminContent() : renderUserContent()}
      </section>
    </main>
    <div class="modal" data-modal></div>
  `;

  document.querySelectorAll("[data-nav]").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelector("[data-sidebar]")?.classList.remove("open");
      setNav(button.dataset.nav);
    });
  });
  document.querySelector("[data-menu]")?.addEventListener("click", () => document.querySelector("[data-sidebar]")?.classList.toggle("open"));
  document.querySelector("[data-logout]").addEventListener("click", () => {
    state.session = null;
    saveState();
    render();
  });

  bindContentEvents();
}

function renderUserContent() {
  if (state.nav === "transaction") return renderTransactionView();
  if (state.nav === "history") return renderHistoryView();
  return renderUserDashboard();
}

function renderAdminContent() {
  if (state.nav === "categories") return renderCategoriesView();
  if (state.nav === "users") return renderUsersView();
  return renderAdminDashboard();
}

function topbar(title, subtitle, action = "") {
  return `
    <header class="topbar">
      <div><h1>${title}</h1><p>${subtitle}</p></div>
      ${action ? `<div class="top-actions">${action}</div>` : ""}
    </header>
  `;
}

function renderUserDashboard() {
  const transactions = userTransactions();
  const income = sumTransactions(transactions, "income");
  const expense = sumTransactions(transactions, "expense");
  const balance = income - expense;
  const latest = transactions.slice(0, 5);

  return `
    ${topbar("Dashboard pessoal", "Indicadores claros para acompanhar seu mês financeiro.", `<button class="btn primary" data-go="transaction">+ Novo lançamento</button>`)}
    <section class="grid metrics">
      ${metric("Receitas", money(income), `${transactions.filter((t) => t.type === "income").length} entradas`, "income")}
      ${metric("Despesas", money(expense), `${transactions.filter((t) => t.type === "expense").length} saídas`, "expense")}
      ${metric("Saldo atual", money(balance), balance >= 0 ? "Resultado positivo" : "Atenção ao orçamento", "balance")}
      ${metric("Categorias usadas", new Set(transactions.map((t) => t.categoryId)).size, "No histórico pessoal", "categories")}
    </section>
    <section class="grid layout-2" style="margin-top: 16px">
      <div class="panel">
        <div class="panel-title"><div><h2>Evolução mensal</h2><p>Receitas e despesas por mês.</p></div></div>
        <canvas class="chart" data-chart="monthly-user"></canvas>
      </div>
      <div class="panel">
        <div class="panel-title"><div><h2>Resumo por categoria</h2><p>Principais grupos do usuário logado.</p></div></div>
        <div class="summary-list">
          ${categorySummary(groupedByCategory("expense", transactions), "expense")}
          ${categorySummary(groupedByCategory("income", transactions), "income")}
        </div>
      </div>
    </section>
    <section class="panel" style="margin-top: 16px">
      <div class="panel-title"><div><h2>Últimos lançamentos</h2><p>Registros mais recentes com acesso rápido ao histórico.</p></div><button class="btn" data-go="history">Ver histórico</button></div>
      ${transactionsTable(latest, true)}
    </section>
  `;
}

function metric(label, value, note, kind) {
  return `
    <article class="metric-card">
      <div class="metric-label">${label}</div>
      <div class="metric-value ${kind === "income" ? "amount income" : kind === "expense" ? "amount expense" : ""}">${value}</div>
      <div class="metric-note">${note}</div>
    </article>
  `;
}

function categorySummary(items, type) {
  if (!items.length) return `<div class="empty">Sem ${type === "income" ? "receitas" : "despesas"} registradas.</div>`;
  return items
    .slice(0, 5)
    .map((item) => `
      <div class="summary-row">
        <div><strong>${escapeHtml(item.name)}</strong><div class="metric-note">${type === "income" ? "Receita" : "Despesa"}</div></div>
        <span class="pill ${type === "expense" ? "expense" : ""}">${money(item.total)}</span>
      </div>
    `)
    .join("");
}

function renderTransactionView(editing = null) {
  const transaction = editing || draftTransaction;
  const type = transaction?.type || "expense";
  return `
    ${topbar(editing ? "Editar lançamento" : "Novo lançamento", "Cadastre receitas e despesas vinculadas às categorias sistêmicas.")}
    <section class="grid layout-2">
      <div class="panel">
        <div class="panel-title"><div><h2>${editing ? "Atualizar registro" : "Dados do lançamento"}</h2><p>Categoria, valor e data são obrigatórios.</p></div></div>
        ${transactionForm(transaction)}
      </div>
      <aside class="panel">
        <div class="panel-title"><div><h2>Categorias disponíveis</h2><p>A seleção muda conforme o tipo escolhido.</p></div></div>
        <div class="category-list">
          ${categories(type, true).map((category) => `<div class="category-row"><strong>${escapeHtml(category.name)}</strong><span class="pill ${type === "expense" ? "expense" : ""}">${type === "income" ? "Receita" : "Despesa"}</span></div>`).join("")}
        </div>
      </aside>
    </section>
  `;
}

function transactionForm(transaction) {
  const type = transaction?.type || "expense";
  const activeCategories = categories(type, true);
  return `
    <form data-transaction-form data-id="${transaction?.id || ""}">
      <div class="form-grid">
        <div class="form-row full">
          <span>Tipo</span>
          <div class="segmented">
            <button type="button" data-type="expense" class="${type === "expense" ? "active" : ""}">Despesa</button>
            <button type="button" data-type="income" class="${type === "income" ? "active" : ""}">Receita</button>
          </div>
          <input type="hidden" name="type" value="${type}" />
        </div>
        <label class="form-row"><span>Categoria</span><select name="categoryId" required>
          ${activeCategories.map((category) => `<option value="${category.id}" ${transaction?.categoryId === category.id ? "selected" : ""}>${escapeHtml(category.name)}</option>`).join("")}
        </select></label>
        <label class="form-row"><span>Valor</span><input name="amount" type="number" min="0.01" step="0.01" required value="${transaction?.amount || ""}" /></label>
        <label class="form-row"><span>Data</span><input name="date" type="date" required value="${transaction?.date || new Date().toISOString().slice(0, 10)}" /></label>
        <label class="form-row"><span>Descrição</span><input name="description" maxlength="80" required value="${escapeAttr(transaction?.description || "")}" /></label>
      </div>
      <div class="form-actions" style="margin-top: 16px">
        <button class="btn primary" type="submit">${transaction?.id ? "Salvar alterações" : "Registrar lançamento"}</button>
        ${transaction?.id ? `<button class="btn" type="button" data-cancel-edit>Cancelar</button>` : `<button class="btn" type="reset">Limpar</button>`}
      </div>
    </form>
  `;
}

function renderHistoryView() {
  const q = state.txFilter.q.toLowerCase();
  const type = state.txFilter.type;
  const transactions = userTransactions().filter((transaction) => {
    const matchesType = type === "all" || transaction.type === type;
    const haystack = `${transaction.description} ${categoryName(transaction.categoryId)}`.toLowerCase();
    return matchesType && haystack.includes(q);
  });

  return `
    ${topbar("Histórico de transações", "Edite ou exclua seus próprios lançamentos.")}
    <section class="panel">
      <div class="toolbar">
        <div class="filters">
          <input data-filter-q placeholder="Buscar por descrição ou categoria" value="${escapeAttr(state.txFilter.q)}" />
          <select data-filter-type>
            <option value="all" ${type === "all" ? "selected" : ""}>Todos os tipos</option>
            <option value="income" ${type === "income" ? "selected" : ""}>Receitas</option>
            <option value="expense" ${type === "expense" ? "selected" : ""}>Despesas</option>
          </select>
        </div>
        <button class="btn primary" data-go="transaction">+ Novo lançamento</button>
      </div>
      ${transactionsTable(transactions, true)}
    </section>
  `;
}

function transactionsTable(transactions, editable) {
  if (!transactions.length) return `<div class="empty">Nenhum lançamento encontrado.</div>`;
  return `
    <div class="table-wrap">
      <table>
        <thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Tipo</th><th>Valor</th>${editable ? "<th>Ações</th>" : ""}</tr></thead>
        <tbody>
          ${transactions.map((transaction) => `
            <tr>
              <td>${formatDate(transaction.date)}</td>
              <td><strong>${escapeHtml(transaction.description)}</strong></td>
              <td>${escapeHtml(categoryName(transaction.categoryId))}</td>
              <td><span class="pill ${transaction.type === "expense" ? "expense" : ""}">${transaction.type === "income" ? "Receita" : "Despesa"}</span></td>
              <td class="amount ${transaction.type}">${transaction.type === "income" ? "+" : "-"} ${money(transaction.amount)}</td>
              ${editable ? `<td><div class="table-actions"><button class="btn icon" data-edit-tx="${transaction.id}" aria-label="Editar">✎</button><button class="btn icon" data-delete-tx="${transaction.id}" aria-label="Excluir">×</button></div></td>` : ""}
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;
}

function renderAdminDashboard() {
  const users = state.users.filter((user) => user.role === "user");
  const activeUsers = users.filter((user) => user.active).length;
  const income = sumTransactions(state.transactions, "income");
  const expense = sumTransactions(state.transactions, "expense");

  return `
    ${topbar("Dashboard global", "Visão administrativa da plataforma em tempo real.", `<button class="btn" data-reset-demo>Restaurar demo</button>`)}
    <section class="grid metrics">
      ${metric("Usuários cadastrados", users.length, `${activeUsers} ativos`, "users")}
      ${metric("Usuários ativos", activeUsers, `${users.length - activeUsers} bloqueados`, "active")}
      ${metric("Receitas globais", money(income), "Todas as contas", "income")}
      ${metric("Despesas globais", money(expense), "Todas as contas", "expense")}
    </section>
    <section class="grid layout-admin" style="margin-top: 16px">
      <div class="panel">
        <div class="panel-title"><div><h2>Despesas por categoria</h2><p>Volume total agrupado em toda a base.</p></div></div>
        <canvas class="chart" data-chart="admin-expenses"></canvas>
      </div>
      <div class="panel">
        <div class="panel-title"><div><h2>Receitas por categoria</h2><p>Entradas consolidadas por categoria sistêmica.</p></div></div>
        <canvas class="chart" data-chart="admin-income"></canvas>
      </div>
    </section>
  `;
}

function renderCategoriesView() {
  return `
    ${topbar("Gestão de categorias", "Crie, edite e inative categorias de receitas e despesas.")}
    <section class="grid layout-2">
      <div class="panel">
        <div class="panel-title"><div><h2>Cadastrar categoria</h2><p>Novas categorias ficam disponíveis para os usuários.</p></div></div>
        <form data-category-form>
          <div class="form-grid">
            <label class="form-row"><span>Nome</span><input name="name" required maxlength="40" /></label>
            <label class="form-row"><span>Grupo</span><select name="type"><option value="expense">Despesas</option><option value="income">Receitas</option></select></label>
          </div>
          <div class="form-actions" style="margin-top: 16px"><button class="btn primary" type="submit">+ Criar categoria</button></div>
        </form>
      </div>
      <div class="panel">
        <div class="panel-title"><div><h2>Categorias sistêmicas</h2><p>Itens inativos não aparecem nos formulários do usuário.</p></div></div>
        <div class="category-list">
          ${state.categories.map((category) => categoryManagementRow(category)).join("")}
        </div>
      </div>
    </section>
  `;
}

function categoryManagementRow(category) {
  return `
    <div class="category-row ${category.active ? "" : "inactive"}">
      <div>
        <strong>${escapeHtml(category.name)}</strong>
        <div class="metric-note">${category.type === "income" ? "Receitas" : "Despesas"} · ${category.active ? "Ativa" : "Inativa"}</div>
      </div>
      <div class="table-actions">
        <button class="btn icon" data-edit-category="${category.id}" aria-label="Editar">✎</button>
        <button class="btn icon" data-toggle-category="${category.id}" aria-label="Ativar ou inativar">${category.active ? "−" : "+"}</button>
      </div>
    </div>
  `;
}

function renderUsersView() {
  const users = state.users.filter((user) => user.role === "user");
  const selected = state.users.find((user) => user.id === selectedUserId) || users[0];
  selectedUserId = selected?.id || null;
  const transactions = selected ? userTransactions(selected.id) : [];

  return `
    ${topbar("Gestão de usuários", "Visualize detalhes, bloqueie ou exclua contas do aplicativo.")}
    <section class="grid layout-2">
      <div class="panel">
        <div class="panel-title"><div><h2>Usuários cadastrados</h2><p>Total de ${users.length} contas de usuário final.</p></div></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Nome</th><th>E-mail</th><th>Status</th><th>Ações</th></tr></thead>
            <tbody>
              ${users.map((user) => `
                <tr>
                  <td><strong>${escapeHtml(user.name)}</strong></td>
                  <td>${escapeHtml(user.email)}</td>
                  <td><span class="pill ${user.active ? "" : "blocked"}">${user.active ? "Ativo" : "Bloqueado"}</span></td>
                  <td><div class="table-actions">
                    <button class="btn icon" data-view-user="${user.id}" aria-label="Detalhes">◎</button>
                    <button class="btn icon" data-toggle-user="${user.id}" aria-label="Bloquear ou desbloquear">${user.active ? "−" : "+"}</button>
                    <button class="btn icon" data-delete-user="${user.id}" aria-label="Excluir">×</button>
                  </div></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
      <aside class="panel">
        <div class="panel-title"><div><h2>Detalhes da conta</h2><p>Resumo financeiro do usuário selecionado.</p></div></div>
        ${selected ? userDetail(selected, transactions) : `<div class="empty">Nenhum usuário cadastrado.</div>`}
      </aside>
    </section>
  `;
}

function userDetail(user, transactions) {
  const income = sumTransactions(transactions, "income");
  const expense = sumTransactions(transactions, "expense");
  return `
    <div class="user-detail">
      <div class="user-card"><div><strong>${escapeHtml(user.name)}</strong><div class="metric-note">${escapeHtml(user.email)}</div></div><span class="pill ${user.active ? "" : "blocked"}">${user.active ? "Ativo" : "Bloqueado"}</span></div>
      <div class="summary-row"><span>Criado em</span><strong>${formatDate(user.createdAt)}</strong></div>
      <div class="summary-row"><span>Receitas</span><strong class="amount income">${money(income)}</strong></div>
      <div class="summary-row"><span>Despesas</span><strong class="amount expense">${money(expense)}</strong></div>
      <div class="summary-row"><span>Saldo</span><strong>${money(income - expense)}</strong></div>
    </div>
  `;
}

function bindContentEvents() {
  document.querySelectorAll("[data-go]").forEach((button) => button.addEventListener("click", () => setNav(button.dataset.go)));
  document.querySelector("[data-transaction-form]")?.addEventListener("submit", saveTransaction);
  document.querySelectorAll("[data-type]").forEach((button) => button.addEventListener("click", () => changeTransactionType(button.dataset.type)));
  document.querySelector("[data-cancel-edit]")?.addEventListener("click", () => {
    draftTransaction = null;
    setNav("history");
  });
  document.querySelectorAll("[data-edit-tx]").forEach((button) => button.addEventListener("click", () => openTransactionModal(button.dataset.editTx)));
  document.querySelectorAll("[data-delete-tx]").forEach((button) => button.addEventListener("click", () => deleteTransaction(button.dataset.deleteTx)));
  document.querySelector("[data-filter-q]")?.addEventListener("input", (event) => {
    state.txFilter.q = event.target.value;
    saveState();
    render();
  });
  document.querySelector("[data-filter-type]")?.addEventListener("change", (event) => {
    state.txFilter.type = event.target.value;
    saveState();
    render();
  });
  document.querySelector("[data-category-form]")?.addEventListener("submit", saveCategory);
  document.querySelectorAll("[data-edit-category]").forEach((button) => button.addEventListener("click", () => editCategory(button.dataset.editCategory)));
  document.querySelectorAll("[data-toggle-category]").forEach((button) => button.addEventListener("click", () => toggleCategory(button.dataset.toggleCategory)));
  document.querySelectorAll("[data-view-user]").forEach((button) => button.addEventListener("click", () => {
    selectedUserId = button.dataset.viewUser;
    render();
  }));
  document.querySelectorAll("[data-toggle-user]").forEach((button) => button.addEventListener("click", () => toggleUser(button.dataset.toggleUser)));
  document.querySelectorAll("[data-delete-user]").forEach((button) => button.addEventListener("click", () => deleteUser(button.dataset.deleteUser)));
  document.querySelector("[data-reset-demo]")?.addEventListener("click", () => {
    state = clone(seedState);
    saveState();
    render();
    showToast("Dados de demonstração restaurados.");
  });
}

function changeTransactionType(type) {
  const form = document.querySelector("[data-transaction-form]");
  const formData = new FormData(form);
  draftTransaction = Object.fromEntries(formData.entries());
  draftTransaction.id = form.dataset.id;
  draftTransaction.type = type;
  draftTransaction.categoryId = categories(type, true)[0]?.id || "";
  render();
}

function saveTransaction(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form).entries());
  const transaction = {
    id: form.dataset.id || id("tx"),
    userId: currentUser().id,
    type: data.type,
    categoryId: data.categoryId,
    amount: Number(data.amount),
    date: data.date,
    description: data.description.trim()
  };

  if (form.dataset.id) {
    const index = state.transactions.findIndex((item) => item.id === form.dataset.id && item.userId === currentUser().id);
    if (index >= 0) state.transactions[index] = transaction;
    showToast("Lançamento atualizado.");
  } else {
    state.transactions.push(transaction);
    showToast("Lançamento registrado.");
  }

  draftTransaction = null;
  state.nav = "history";
  saveState();
  render();
}

function openTransactionModal(transactionId) {
  const transaction = state.transactions.find((item) => item.id === transactionId && item.userId === currentUser().id);
  if (!transaction) return;
  const modal = document.querySelector("[data-modal]");
  modal.classList.add("open");
  renderTransactionModal(modal, transaction);
}

function renderTransactionModal(modal, transaction) {
  modal.innerHTML = `
    <div class="modal-body">
      <div class="panel-title"><div><h2>Editar lançamento</h2><p>Atualize os dados do registro selecionado.</p></div><button class="btn icon" data-close-modal aria-label="Fechar">×</button></div>
      ${transactionForm(transaction)}
    </div>
  `;
  modal.querySelector("[data-close-modal]").addEventListener("click", closeModal);
  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeModal();
  }, { once: true });
  modal.querySelector("[data-transaction-form]").addEventListener("submit", (event) => {
    saveTransaction(event);
    closeModal();
  });
  modal.querySelectorAll("[data-type]").forEach((button) => button.addEventListener("click", () => {
    const form = modal.querySelector("[data-transaction-form]");
    const data = Object.fromEntries(new FormData(form).entries());
    const nextType = button.dataset.type;
    renderTransactionModal(modal, {
      ...transaction,
      ...data,
      type: nextType,
      categoryId: categories(nextType, true)[0]?.id || ""
    });
  }));
}

function closeModal() {
  const modal = document.querySelector("[data-modal]");
  modal?.classList.remove("open");
  if (modal) modal.innerHTML = "";
}

function deleteTransaction(transactionId) {
  const before = state.transactions.length;
  state.transactions = state.transactions.filter((transaction) => !(transaction.id === transactionId && transaction.userId === currentUser().id));
  if (state.transactions.length !== before) {
    saveState();
    render();
    showToast("Lançamento excluído.");
  }
}

function saveCategory(event) {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.currentTarget).entries());
  state.categories.push({ id: id("cat"), name: data.name.trim(), type: data.type, active: true });
  saveState();
  render();
  showToast("Categoria criada.");
}

function editCategory(categoryId) {
  const category = state.categories.find((item) => item.id === categoryId);
  if (!category) return;
  const nextName = prompt("Nome da categoria", category.name);
  if (!nextName?.trim()) return;
  category.name = nextName.trim();
  saveState();
  render();
  showToast("Categoria atualizada.");
}

function toggleCategory(categoryId) {
  const category = state.categories.find((item) => item.id === categoryId);
  if (!category) return;
  category.active = !category.active;
  saveState();
  render();
  showToast(category.active ? "Categoria ativada." : "Categoria inativada.");
}

function toggleUser(userId) {
  const user = state.users.find((item) => item.id === userId && item.role === "user");
  if (!user) return;
  user.active = !user.active;
  saveState();
  render();
  showToast(user.active ? "Usuário desbloqueado." : "Usuário bloqueado.");
}

function deleteUser(userId) {
  const user = state.users.find((item) => item.id === userId && item.role === "user");
  if (!user) return;
  if (!confirm(`Excluir a conta de ${user.name}? Os lançamentos também serão removidos.`)) return;
  state.users = state.users.filter((item) => item.id !== userId);
  state.transactions = state.transactions.filter((transaction) => transaction.userId !== userId);
  selectedUserId = null;
  saveState();
  render();
  showToast("Usuário excluído.");
}

function queueCharts() {
  requestAnimationFrame(() => {
    document.querySelectorAll("canvas[data-chart]").forEach((canvas) => {
      if (canvas.dataset.chart === "monthly-user") drawMonthlyChart(canvas);
      if (canvas.dataset.chart === "admin-expenses") drawCategoryChart(canvas, groupedByCategory("expense"), "expense");
      if (canvas.dataset.chart === "admin-income") drawCategoryChart(canvas, groupedByCategory("income"), "income");
    });
  });
}

function setupCanvas(canvas) {
  const rect = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.floor(rect.width * ratio));
  canvas.height = Math.max(260, Math.floor(rect.height * ratio));
  const ctx = canvas.getContext("2d");
  ctx.scale(ratio, ratio);
  return { ctx, width: rect.width, height: canvas.height / ratio };
}

function drawMonthlyChart(canvas) {
  const { ctx, width, height } = setupCanvas(canvas);
  const months = ["Fev", "Mar", "Abr", "Mai", "Jun"];
  const transactions = userTransactions();
  const data = months.map((label, index) => {
    const month = String(index + 2).padStart(2, "0");
    const scoped = transactions.filter((transaction) => transaction.date.slice(5, 7) === month);
    return { label, income: sumTransactions(scoped, "income"), expense: sumTransactions(scoped, "expense") };
  });
  drawGroupedBars(ctx, width, height, data, "income", "expense");
}

function drawCategoryChart(canvas, items, type) {
  const { ctx, width, height } = setupCanvas(canvas);
  const data = items.slice(0, 6).map((item) => ({ label: item.name, value: item.total }));
  drawHorizontalBars(ctx, width, height, data, type);
}

function drawGroupedBars(ctx, width, height, data, keyA, keyB) {
  ctx.clearRect(0, 0, width, height);
  const pad = { top: 16, right: 18, bottom: 38, left: 44 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const max = Math.max(1, ...data.flatMap((item) => [item[keyA], item[keyB]]));
  drawGrid(ctx, pad, plotW, plotH, max);
  const groupW = plotW / data.length;
  const barW = Math.min(24, groupW / 4);

  data.forEach((item, index) => {
    const x = pad.left + index * groupW + groupW / 2;
    const hA = (item[keyA] / max) * plotH;
    const hB = (item[keyB] / max) * plotH;
    ctx.fillStyle = "#14796d";
    ctx.fillRect(x - barW - 2, pad.top + plotH - hA, barW, hA);
    ctx.fillStyle = "#e76f51";
    ctx.fillRect(x + 2, pad.top + plotH - hB, barW, hB);
    ctx.fillStyle = "#65706a";
    ctx.font = "12px system-ui";
    ctx.textAlign = "center";
    ctx.fillText(item.label, x, height - 12);
  });
}

function drawHorizontalBars(ctx, width, height, data, type) {
  ctx.clearRect(0, 0, width, height);
  if (!data.length) {
    ctx.fillStyle = "#65706a";
    ctx.font = "14px system-ui";
    ctx.fillText("Sem dados para exibir.", 18, 34);
    return;
  }
  const max = Math.max(...data.map((item) => item.value), 1);
  const rowH = Math.min(38, (height - 24) / data.length);
  data.forEach((item, index) => {
    const y = 18 + index * rowH;
    const label = item.label.length > 15 ? `${item.label.slice(0, 14)}.` : item.label;
    const barW = ((width - 190) * item.value) / max;
    ctx.fillStyle = "#65706a";
    ctx.font = "12px system-ui";
    ctx.textAlign = "left";
    ctx.fillText(label, 0, y + 18);
    ctx.fillStyle = "#eef3ef";
    ctx.fillRect(96, y + 5, width - 190, 12);
    ctx.fillStyle = type === "expense" ? "#e76f51" : "#14796d";
    ctx.fillRect(96, y + 5, barW, 12);
    ctx.fillStyle = "#202326";
    ctx.textAlign = "right";
    ctx.font = "700 12px system-ui";
    ctx.fillText(money(item.value), width - 2, y + 18);
  });
}

function drawGrid(ctx, pad, plotW, plotH, max) {
  ctx.strokeStyle = "#dce3dc";
  ctx.lineWidth = 1;
  ctx.fillStyle = "#65706a";
  ctx.font = "11px system-ui";
  ctx.textAlign = "right";
  for (let i = 0; i <= 4; i += 1) {
    const y = pad.top + (plotH / 4) * i;
    const value = max - (max / 4) * i;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + plotW, y);
    ctx.stroke();
    ctx.fillText(Math.round(value / 1000) + "k", pad.left - 8, y + 4);
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttr(value) {
  return escapeHtml(value);
}

window.addEventListener("resize", () => queueCharts());
render();
