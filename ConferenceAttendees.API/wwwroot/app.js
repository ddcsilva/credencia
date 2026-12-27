import { icon } from "./icons.js";
import { pages, catalogs, displayName, normalize, request, loadRegistry, exportCSV } from "./registry.js";
import { untouchedExamples, addExamples, removeExamples } from "./examples.js";

const $ = (selector) => document.querySelector(selector);
function node(tag, text, cls) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}
function button(label, handler, cls, glyph, compact = false) {
  const b = node("button", compact ? undefined : label, cls);
  b.type = "button";
  if (glyph) b.prepend(icon(glyph));
  if (compact) {
    b.title = label;
    b.setAttribute("aria-label", label);
  }
  b.onclick = handler;
  return b;
}
for (const el of document.querySelectorAll("[data-icon]")) el.prepend(icon(el.dataset.icon));
const perPage = 8;
let current = pages.participantes,
  registry,
  filtered = [],
  page = 1,
  reverse = false,
  saving = false,
  timer;
const dialog = $("dialog");
const isPeople = () => current === pages.participantes;
const name = (row) => (isPeople() ? displayName(row) : row.label);
const createTitle = () => (current === pages.origens ? "Nova " : "Novo ") + current.singular;

function message(text) {
  $("#toast").textContent = text;
  clearTimeout(timer);
  timer = setTimeout(() => ($("#toast").textContent = ""), 4500);
}
function menu(show) {
  $("#settings").hidden = !show;
  $("#options").setAttribute("aria-expanded", show);
}
$("#options").onclick = () => menu($("#settings").hidden);
document.addEventListener("click", (event) => {
  if (!event.target.closest("#options")) menu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !$("#settings").hidden) {
    menu(false);
    $("#options").focus();
  }
});
$("#help").onclick = () => {
  openDialog("Como usar o Credencia");
  for (const info of [
    "Em Participantes, use Novo participante para registrar uma inscrição. Clique no nome para abrir a ficha e imprimir o crachá.",
    "Em Cargos, Gêneros e Origens, você pode ajustar as opções do formulário. Para excluir uma opção em uso, altere primeiro os cadastros vinculados.",
    "A exportação inclui todos os resultados da busca e dos filtros, mesmo em outras páginas.",
    "Esta versão é para testes locais. Use apenas dados fictícios. Com a lista vazia, é possível carregar exemplos. Remova os exemplos sem alterações em Opções, no mesmo navegador.",
  ])
    $("#body").append(node("p", info));
  $("#actions").append(button("Entendi", closeDialog, "primary"));
};
$("#reload").onclick = () => refresh(false);
$("#query").oninput = () => {
  page = 1;
  render();
};
$("#previous").onclick = () => goTo(page - 1);
$("#next").onclick = () => goTo(page + 1);
$("#export").onclick = () => exportCSV(filtered);
$("#clear").onclick = resetFilters;
$("#add").onclick = () => edit();
$("#close").onclick = closeDialog;
dialog.oncancel = (e) => {
  if (saving) e.preventDefault();
};
window.onhashchange = () => {
  if (!saving) route();
};

function goTo(number) {
  page = number;
  render();
  $("#registry").scrollIntoView({ block: "start" });
}
function resetFilters() {
  $("#query").value = "";
  for (const field of $("#facets").children) field.value = "";
  page = 1;
  render();
}
function selectBox(catalog, placeholder, selected) {
  const sel = node("select");
  sel.name = catalog.key;
  sel.add(new Option(placeholder, ""));
  for (const item of registry[catalog.api]) sel.add(new Option(item.label, item.id));
  sel.value = selected ?? "";
  return sel;
}
function route() {
  closeDialog();
  const key = Object.hasOwn(pages, location.hash.slice(1)) ? location.hash.slice(1) : "participantes";
  current = pages[key];
  for (const link of document.querySelectorAll("nav a")) {
    if (link.hash === "#" + key) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  document.title = "Credencia · " + current.title;
  $("#title").textContent = current.title;
  $("#subtitle").textContent = current.subtitle;
  $("#add span").textContent = createTitle();
  $("#export").hidden = !isPeople();
  $("#query").placeholder = isPeople() ? "Buscar nome, e-mail ou empresa" : "Buscar por nome";
  $("#query").value = "";
  reverse = false;
  page = 1;
  window.scrollTo(0, 0);
  if (registry) setup();
}
function setup() {
  const previous = Object.fromEntries(Array.from($("#facets").children, (sel) => [sel.name, sel.value]));
  $("#facets").replaceChildren();
  if (isPeople()) {
    for (const [catalog, placeholder] of [
      [pages.cargos, "Todos os cargos"],
      [pages.origens, "Todas as origens"],
    ]) {
      const select = selectBox(catalog, placeholder, previous[catalog.key]);
      if (select.selectedIndex < 0) select.selectedIndex = 0;
      select.setAttribute("aria-label", "Filtrar por " + catalog.singular);
      select.onchange = () => {
        page = 1;
        render();
      };
      $("#facets").append(select);
    }
  }
  $("#add").disabled = false;
  $("#query").disabled = false;
  const sampleButton = $("#samples");
  const count = untouchedExamples(registry.Attendees).length;
  sampleButton.hidden = registry.Attendees.length > 0 && !count;
  sampleButton.replaceChildren(icon("people"), count ? "Remover exemplos" : "Carregar exemplos");
  render();
}

async function refresh(reset = true) {
  $("#reload").disabled = true;
  try {
    registry = await loadRegistry();
    if (reset) route();
    else setup();
  } catch (err) {
    registry = null;
    $("#list").replaceChildren(
      emptyState(
        "Não foi possível carregar os dados",
        err.message,
        button("Tentar novamente", () => refresh(), "primary"),
      ),
    );
    $("#query").disabled = $("#add").disabled = $("#export").disabled = true;
    $("#facets").replaceChildren();
    $("#samples").hidden = $("footer").hidden = true;
  } finally {
    $("#reload").disabled = false;
  }
}

function emptyState(title, info, action) {
  const empty = node("div", undefined, "empty");
  empty.append(icon("badge"), node("h2", title), node("p", info), action);
  return empty;
}

function render() {
  if (!registry) return;
  const rows = registry[current.api];
  const query = normalize($("#query").value);
  const filters = Array.from($("#facets").children).filter((f) => f.value);
  const searching = Boolean(query || filters.length);
  filtered = rows
    .filter((row) => {
      if (!filters.every((f) => row[f.name] === f.value)) return false;
      const haystack = isPeople()
        ? [name(row), row.companyName, row.emailAddress, row.phoneNumber].join(" ")
        : name(row);
      return normalize(haystack).includes(query);
    })
    .sort((a, b) => name(a).localeCompare(name(b), "pt-BR") * (reverse ? -1 : 1));
  $("#title").replaceChildren(current.title, node("span", rows.length));
  $("#export").disabled = !filtered.length;
  $("#clear").hidden = !searching;
  $("footer").hidden = !filtered.length;
  const list = $("#list");
  if (!filtered.length) {
    if (searching)
      list.replaceChildren(
        emptyState(
          "Nenhum resultado",
          "Confira o texto da busca ou remova os filtros.",
          button("Limpar filtros", resetFilters, "primary"),
        ),
      );
    else if (isPeople())
      list.replaceChildren(
        emptyState(
          "Quem vai participar?",
          "Cadastre a primeira pessoa em Novo participante ou experimente com 12 inscrições fictícias.",
          button("Carregar exemplos", samples, undefined, "people"),
        ),
      );
    else
      list.replaceChildren(
        emptyState(
          "Nenhum registro",
          "Crie a primeira opção para usá-la no cadastro de participantes.",
          button(createTitle(), () => edit(), "primary", "plus"),
        ),
      );
    return;
  }
  const totalPages = Math.ceil(filtered.length / perPage);
  page = Math.min(Math.max(1, page), totalPages);
  const start = (page - 1) * perPage;
  const table = node("table", undefined, isPeople() ? "attendees" : "catalog");
  const head = table.createTHead().insertRow();
  const column = node("th");
  const sort = button(
    isPeople() ? "Participante" : "Nome",
    () => {
      reverse = !reverse;
      page = 1;
      render();
      $(".sort").focus();
    },
    "sort",
  );
  sort.append(icon("sort"));
  sort.title = reverse ? "Ordenar de A a Z" : "Ordenar de Z a A";
  column.setAttribute("aria-sort", reverse ? "descending" : "ascending");
  column.append(sort);
  head.append(column);
  if (isPeople())
    head.append(node("th", "Empresa"), node("th", "Cargo", "role"), node("th", "Origem", "source"));
  else head.append(node("th", "Participantes vinculados"));
  head.append(node("th", "Ações"));
  const body = table.createTBody();
  for (const r of filtered.slice(start, start + perPage)) renderRow(body.insertRow(), r);
  list.replaceChildren(table);
  $("#total").textContent =
    start + 1 + "–" + Math.min(start + perPage, filtered.length) + " de " + filtered.length;
  $("#page").textContent = "Página " + page + " de " + totalPages;
  $("#previous").disabled = page === 1;
  $("#next").disabled = page === totalPages;
}

function renderRow(tr, row) {
  const cell = tr.insertCell();
  const actions = node("div", undefined, "actions");
  if (isPeople()) {
    const initials = (row.firstName[0] + row.lastName[0]).toUpperCase();
    const title = button("", () => detail(row), "person");
    const text = node("span", name(row));
    text.append(node("small", row.emailAddress));
    const avatar = node("span", initials, "avatar v" + (row.firstName.charCodeAt(0) % 6));
    avatar.setAttribute("aria-hidden", "true");
    title.append(avatar, text);
    cell.append(title);
    const company = tr.insertCell();
    company.className = "company";
    company.textContent = row.companyName;
    const role = tr.insertCell();
    role.className = "role";
    const tone = registry.JobRoles.findIndex((item) => item.id === row.jobRoleId) % 6;
    role.append(node("span", row.JobRoles, "tag v" + tone));
    const source = tr.insertCell();
    source.className = "source";
    const textSource = node("span", row.ReferralSources, "sourceText");
    textSource.prepend(icon(row.sourceIcon));
    source.append(textSource);
    const passButton = button("Ver crachá de " + name(row), () => detail(row), "quiet", "badge", true);
    passButton.dataset.action = "badge";
    actions.append(passButton);
  } else {
    cell.append(button(name(row), () => edit(row), "person catalogName"));
    const usage = tr.insertCell();
    usage.className = "usage";
    usage.textContent = row.count + (row.count === 1 ? " participante" : " participantes");
  }
  actions.append(
    button("Editar " + name(row), () => edit(row), "quiet", "edit", true),
    button("Excluir " + name(row), () => remove(row), "quiet remove", "trash", true),
  );
  tr.insertCell().append(actions);
}

function openDialog(title) {
  $("#dialogTitle").textContent = title;
  $("#error").hidden = true;
  $("#body").replaceChildren();
  $("#actions").replaceChildren();
  $("form").onsubmit = (e) => e.preventDefault();
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  $("#close").focus();
}
function closeDialog() {
  if (!saving && dialog.open) dialog.close();
}
function detail(person) {
  openDialog("Ficha do participante");
  const card = node("div", undefined, "pass");
  const logo = node("div", "Credencia", "brand");
  const mark = node("img");
  mark.src = "symbol.svg";
  mark.width = 28;
  mark.alt = "";
  logo.prepend(mark);
  card.append(
    logo,
    node("h2", displayName(person)),
    node("span", person.JobRoles + " · " + person.companyName),
  );
  const list = node("dl");
  for (const [key, value] of [
    ["E-mail", person.emailAddress],
    ["Telefone", person.phoneNumber],
    ["Gênero", person.Genders],
    ["Origem", person.ReferralSources],
  ]) {
    const item = node("div");
    item.append(node("dt", key), node("dd", value));
    list.append(item);
  }
  $("#body").append(card, list);
  $("#actions").append(
    button("Editar", () => edit(person), undefined, "edit"),
    button("Imprimir crachá", () => window.print(), "primary", "print"),
  );
}
function submit(label, save, success, danger = false) {
  const confirm = node("button", label, danger ? "danger" : "primary");
  confirm.type = "submit";
  $("#actions").append(button("Cancelar", closeDialog), confirm);
  $("form").onsubmit = async (event) => {
    event.preventDefault();
    if (saving) return;
    $("#error").hidden = true;
    const fields = Object.fromEntries(new FormData(event.target));
    for (const [key, value] of Object.entries(fields)) fields[key] = value.trim();
    const original = current;
    saving = true;
    $("form").inert = true;
    $("#close").disabled = true;
    confirm.textContent = "Aguarde…";
    try {
      const savedId = await save(fields);
      dialog.close();
      message(success);
      await refresh(false);
      if (registry && savedId) {
        const index = filtered.findIndex((r) => r.id === savedId);
        if (index >= 0) page = Math.floor(index / perPage) + 1;
        render();
      }
    } catch (err) {
      $("#error").textContent = err.message;
      $("#error").hidden = false;
      $("#error").scrollIntoView({ block: "nearest" });
    } finally {
      saving = false;
      $("form").inert = false;
      $("#close").disabled = false;
      confirm.textContent = label;
      if ((pages[location.hash.slice(1)] ?? pages.participantes) !== original) route();
    }
  };
}
function edit(row) {
  const person = isPeople();
  openDialog(row ? "Editar " + current.singular : createTitle());
  const fields = node("div", undefined, "fields");
  $("#body").append(fields);
  function add(label, key, max = 50, type = "text", wide = false) {
    const box = node("label", label, wide ? "wide" : "");
    const input = node("input");
    input.name = key;
    input.type = type;
    input.maxLength = max;
    input.required = true;
    input.value = row?.[key] ?? "";
    input.oninput = () =>
      input.setCustomValidity(input.value && !input.value.trim() ? "Preencha este campo." : "");
    box.append(input);
    fields.append(box);
    return input;
  }
  if (person) {
    const missing = catalogs.find((c) => !registry[c.api].length);
    if (missing) {
      $("#body").append(node("p", "Cadastre uma opção em " + missing.title + " para continuar."));
      const link = node("a", "Abrir " + missing.title);
      link.href = "#" + Object.keys(pages).find((k) => pages[k] === missing);
      $("#actions").append(link);
      return;
    }
    add("Nome", "firstName");
    add("Sobrenome", "lastName");
    add("E-mail", "emailAddress", 150, "email");
    const phone = add("Telefone", "phoneNumber", 14, "tel");
    phone.placeholder = "11955550101";
    phone.pattern = ".*[0-9].*";
    phone.title = "Informe o telefone com DDD e até 14 caracteres.";
    add("Empresa", "companyName", 150);
    for (const field of catalogs) {
      const box = node(
        "label",
        field === pages.origens
          ? "Como conheceu a conferência?"
          : field === pages.cargos
            ? "Cargo"
            : "Gênero",
      );
      const select = selectBox(field, "Selecione", row?.[field.key]);
      select.required = true;
      box.append(select);
      fields.append(box);
    }
  } else {
    const input = add("Nome", "name", 50, "text", true);
    input.value = row?.label ?? "";
  }
  const api = current.api;
  submit(
    row ? "Salvar alterações" : "Cadastrar",
    async (data) => {
      if (
        !person &&
        registry[api].some((r) => r.id !== row?.id && normalize(r.label) === normalize(data.name))
      )
        throw Error("Já existe uma opção com esse nome.");
      if (!person && row && row.label === data.name) return;
      const saved = await request(api + (row ? "/" + row.id : ""), row ? "PUT" : "POST", data);
      if (!row) resetFilters();
      return row?.id ?? saved.id;
    },
    row ? "Alterações salvas." : "Cadastro concluído.",
  );
  fields.querySelector("input").focus();
}
function remove(row) {
  openDialog("Excluir " + current.singular + "?");
  if (row.count) {
    $("#body").append(
      node("p", name(row) + " está em uso. Altere os participantes vinculados antes de excluir esta opção."),
    );
    $("#actions").append(button("Entendi", closeDialog, "primary"));
    return;
  }
  $("#body").append(
    node("p", "O registro de “" + name(row) + "” será excluído. Esta ação não pode ser desfeita."),
  );
  const api = current.api;
  submit("Excluir", () => request(api + "/" + row.id, "DELETE"), "Registro excluído.", true);
}
function samples() {
  const examples = untouchedExamples(registry.Attendees);
  const removing = examples.length > 0;
  openDialog(removing ? "Remover exemplos?" : "Carregar exemplos?");
  $("#body").append(
    node(
      "p",
      removing
        ? "Serão removidos apenas os exemplos sem alterações (" +
            examples.length +
            "). Seus cadastros e os exemplos editados serão mantidos."
        : "Serão criados 12 participantes fictícios na base atual. Você poderá remover os exemplos sem alterações pelo menu Opções neste navegador.",
    ),
  );
  submit(
    removing ? "Remover exemplos" : "Carregar exemplos",
    async () => {
      try {
        if (removing) await removeExamples(examples);
        else await addExamples(registry);
      } catch (err) {
        await refresh(false);
        throw err;
      }
    },
    removing ? "Exemplos removidos." : "Exemplos carregados.",
    removing,
  );
}
$("#samples").onclick = samples;
route();
refresh();
