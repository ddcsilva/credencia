import { icon } from "./icons.js";

const $ = (selector) => document.querySelector(selector);
const el = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
};
for (const item of document.querySelectorAll("[data-icon]")) item.prepend(icon(item.dataset.icon));

const resources = {
  Attendees: ["Participantes", "participante", "people"],
  JobRoles: ["Cargos", "cargo", "bag"],
  Genders: ["Gêneros", "gênero", "gender"],
  ReferralSources: ["Origens de indicação", "origem", "source"],
  Home: ["Início", "serviço", "home"],
};
const actions = {
  list: ["GET", "Listar"],
  get: ["GET", "Consultar"],
  create: ["POST", "Cadastrar"],
  edit: ["PUT", "Editar"],
  remove: ["DELETE", "Excluir"],
  home: ["GET", "Identificar"],
};
const labels = {
  id: "ID",
  name: "Nome",
  firstName: "Nome",
  lastName: "Sobrenome",
  emailAddress: "E-mail",
  phoneNumber: "Telefone",
  companyName: "Empresa",
  genderId: "Gênero",
  jobRoleId: "Cargo",
  referralSourceId: "Origem de indicação",
};
const catalogs = { genderId: "Genders", jobRoleId: "JobRoles", referralSourceId: "ReferralSources" };
const example = {
  firstName: "Ana",
  lastName: "Costa",
  emailAddress: "ana@example.org",
  phoneNumber: "11955550101",
  companyName: "Exemplo",
};
const endpoints = new Map();
const form = $("main form");
const dialog = $("dialog");
let current, controller, result, noticeTimer;
const normalize = (text) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

for (const [resource, [name, singular, glyph]] of Object.entries(resources)) {
  const details = el("details");
  details.open = resource === "Attendees" || resource === "JobRoles";
  const summary = el("summary");
  summary.append(icon(glyph), name, icon("down"));
  details.append(summary);
  for (const [action, [method, verb]] of Object.entries(actions)) {
    if ((resource === "Home") !== (action === "home")) continue;
    const button = el("button");
    const title = verb + " " + (action === "list" ? name.toLowerCase() : singular);
    const endpoint = {
      resource,
      action,
      method,
      title,
      button,
      details,
      base: "/api/" + resource,
      hasId: ["get", "edit", "remove"].includes(action),
      writes: ["create", "edit"].includes(action),
    };
    endpoints.set(resource + "/" + action, endpoint);
    button.append(el("span", method, "badge " + method), title);
    button.addEventListener("click", () => select(endpoint));
    details.append(button);
  }
  $("nav").append(details);
}
const empty = el("p", "Nenhum endpoint encontrado.");
empty.hidden = true;
$("nav").append(empty);
$("#count").textContent = endpoints.size;
$("#filter").oninput = () => {
  const query = normalize($("#filter").value.trim());
  let count = 0;
  for (const ep of endpoints.values()) {
    const text = [ep.method, ep.base, resources[ep.resource][0], ep.title].join(" ");
    ep.button.hidden = !normalize(text).includes(query);
    if (!ep.button.hidden) count++;
  }
  for (const group of document.querySelectorAll("details")) {
    group.hidden = !group.querySelector("button:not([hidden])");
    if (query) group.open = !group.hidden;
  }
  empty.hidden = count > 0;
  $("#count").textContent = count;
};

function menu(open) {
  $("#sidebar").classList.toggle("open", open);
  $("#shade").hidden = !open;
  $("#menu").setAttribute("aria-expanded", open);
  $("main").inert = open;
  $("header").inert = open;
  if (open) $("#filter").focus();
}
$("#menu").onclick = () => menu(true);
$("#close").onclick = $("#shade").onclick = () => {
  menu(false);
  $("#menu").focus();
};
matchMedia("(max-width:760px)").onchange = () => menu(false);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if ($("#response").classList.contains("full")) toggleFull();
    else if (!$("#shade").hidden) $("#close").click();
  }
});

function recordOption(row) {
  const title = row.name ?? row.firstName + " " + row.lastName + " · " + row.emailAddress;
  return new Option(title, row.id);
}

function field(parent, key, name, value = "", options) {
  const label = el("label", name);
  const input = el(options ? "select" : "input");
  input.name = key;
  if (options) {
    input.add(new Option("Selecione…", ""));
    for (const row of options) input.add(recordOption(row));
  }
  input.value = value;
  label.append(input);
  parent.append(label);
  return input;
}

function path() {
  let url = current.base;
  if (current.hasId) url += "/" + (form.elements.recordId.value.trim() || "{id}");
  if (form.elements.page)
    url +=
      "?" +
      new URLSearchParams({
        page: form.elements.page.value,
        pageSize: form.elements.pageSize.value,
      });
  return url;
}

function preview() {
  $("#url").replaceChildren(el("span", location.origin), path());
}

function error(message) {
  $("#error").hidden = !message;
  $("#error").textContent = message;
}

async function read(url, signal) {
  const response = await fetch(url, { signal }).catch((err) => {
    if (!signal.aborted) connection(false);
    throw err;
  });
  connection(true);
  if (!response.ok) throw Error("Falha ao consultar " + url + " (HTTP " + response.status + ").");
  return response.json();
}

async function select(endpoint, row) {
  controller?.abort();
  form.inert = false;
  controller = new AbortController();
  const { signal } = controller;
  menu(false);
  if ($("#response").classList.contains("full")) toggleFull();
  current?.button.removeAttribute("aria-current");
  current = endpoint;
  const { resource, action, method, title, button, details, hasId, writes, base } = endpoint;
  form.inert = true;
  if (button.hidden) {
    $("#filter").value = "";
    $("#filter").oninput();
  }
  button.setAttribute("aria-current", "page");
  details.open = true;
  const [name, , glyph] = resources[resource];
  $("#resource").replaceChildren(icon(glyph), name);
  $("h1").textContent = title;
  document.title = title + " · Conference Attendees";
  $("#method").className = "badge " + method;
  $("#method").textContent = method;
  $("#send").classList.toggle("danger", method === "DELETE");
  $("#send").disabled = true;
  $("#params").replaceChildren();
  $("#fields").replaceChildren();
  $("#payload").hidden = !writes;
  setRaw(false);
  error("");
  resetOutput("Envie a requisição para ver a resposta.");
  window.scrollTo(0, 0);
  if (action === "list" && resource === "Attendees") {
    const page = field($("#params"), "page", "Página", 1);
    const size = field($("#params"), "pageSize", "Por página", 25);
    page.type = size.type = "number";
    page.min = size.min = 1;
    size.max = 100;
  }
  if (hasId) {
    const pick = field(
      $("#params"),
      "pick",
      resource === "Attendees" ? "Participantes (até 100)" : name,
      "",
      [],
    );
    const id = field($("#params"), "recordId", "ID do registro", row?.id);
    id.placeholder = "Digite ou selecione um ID";
    pick.onchange = () => {
      id.value = pick.value;
      preview();
      if (action === "edit") loadRecord(pick.value, signal);
    };
    id.oninput = () => {
      const value = id.value.trim();
      pick.value = value;
      if (action === "edit") loadRecord(value, signal);
    };
  }
  preview();
  try {
    const options = writes && resource === "Attendees" ? Object.values(catalogs) : [];
    const data = await Promise.all([
      ...options.map((r) => read("/api/" + r, signal)),
      hasId ? read(base + (resource === "Attendees" ? "?pageSize=100" : ""), signal) : [],
    ]);
    if (signal.aborted) return;
    const records = data.pop();
    if (hasId) {
      const pick = form.elements.pick;
      for (const entry of records) pick.add(recordOption(entry));
      pick.value = row?.id ?? "";
    }
    if (writes && resource === "Attendees") {
      for (const [key, value] of Object.entries(example))
        field($("#fields"), key, labels[key], row?.[key] ?? (action === "create" ? value : ""));
      Object.keys(catalogs).forEach((key, index) => {
        const choices = data[index];
        field(
          $("#fields"),
          key,
          labels[key],
          row?.[key] ?? (action === "create" ? choices[0]?.id : ""),
          choices,
        );
      });
    } else if (writes) {
      field($("#fields"), "name", "Nome", row?.name ?? "");
    }
    form.inert = false;
    $("#send").disabled = action === "edit" && !row;
    if ((!hasId && method === "GET") || (action === "get" && row)) await send(false);
  } catch (err) {
    if (!signal.aborted) {
      form.inert = false;
      error(err.message + " Selecione novamente o endpoint para tentar de novo.");
    }
  }
}

async function loadRecord(id, signal) {
  const input = form.elements.recordId;
  error("");
  setRaw(false);
  for (const field of $("#fields").querySelectorAll("input,select")) field.value = "";
  $("#send").disabled = true;
  if (!id) return;
  if (!isGuid(id)) return error("Informe um ID no formato UUID.");
  try {
    const row = await read(current.base + "/" + id, signal);
    if (input.value.trim() !== id) return;
    for (const field of $("#fields").querySelectorAll("input,select")) field.value = row[field.name];
  } catch (err) {
    if (!signal.aborted && input.value.trim() === id) error(err.message);
  } finally {
    if (!signal.aborted && input.value.trim() === id) $("#send").disabled = false;
  }
}

function fieldsBody() {
  return Object.fromEntries(
    Array.from($("#fields").querySelectorAll("input,select"), (f) => [f.name, f.value]),
  );
}
function setRaw(raw) {
  $("#fieldsMode").setAttribute("aria-pressed", !raw);
  $("#rawMode").setAttribute("aria-pressed", raw);
  $("#fields").hidden = raw;
  $("#json").hidden = !raw;
}
$("#rawMode").onclick = () => {
  if ($("#json").hidden) $("#json").value = JSON.stringify(fieldsBody(), null, 2);
  setRaw(true);
};
$("#fieldsMode").onclick = () => {
  if ($("#json").hidden) return;
  try {
    const data = JSON.parse($("#json").value);
    for (const field of $("#fields").querySelectorAll("input,select")) field.value = data[field.name] ?? "";
    error("");
    setRaw(false);
  } catch {
    error("Corrija o JSON antes de voltar ao formulário.");
  }
};
form.oninput = preview;
const isGuid = (id) => /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id);
form.onsubmit = (event) => {
  event.preventDefault();
  if ($("#send").disabled) return;
  if (current.hasId && !isGuid(form.elements.recordId.value.trim()))
    return error("Selecione um registro ou informe um ID no formato UUID.");
  if (current.method === "DELETE") {
    const pick = form.elements.pick;
    $("dialog p").textContent =
      (pick.value ? pick.selectedOptions[0].text + " · " : "") +
      form.elements.recordId.value.trim() +
      ". Esta ação não pode ser desfeita.";
    dialog.returnValue = "";
    dialog.showModal();
  } else send();
};
dialog.onclose = () => {
  if (dialog.returnValue === "delete") send();
};

function connection(online) {
  $("#connection").className = online ? "online" : "offline";
  $("#connection").textContent = online ? "API online" : "API indisponível";
}
async function send(reveal = true) {
  const { signal } = controller;
  const { method, writes } = current;
  const url = path();
  error("");
  $("#send").disabled = true;
  resetOutput("Enviando…");
  form.inert = true;
  const init = { method, signal };
  if (writes) {
    init.headers = { "Content-Type": "application/json" };
    init.body = $("#json").hidden ? JSON.stringify(fieldsBody()) : $("#json").value;
  }
  try {
    const start = performance.now();
    const response = await fetch(url, init);
    const text = await response.text();
    if (signal.aborted) return;
    const time = Math.round(performance.now() - start);
    connection(true);
    const json = response.headers.get("content-type")?.includes("json") ?? false;
    const data = json ? JSON.parse(text) : text;
    const rows = response.ok && json ? (Array.isArray(data) ? data : [data]) : null;
    result = { rows, data, json, headers: Object.fromEntries(response.headers) };
    $("#meta").replaceChildren(
      el("b", response.status + " " + response.statusText, response.ok ? "success" : "failure"),
      el("span", time + " ms"),
    );
    $("#headersTab").disabled = false;
    $("#tableTab").disabled = !rows;
    show("body");
    if (reveal && $("#response").getBoundingClientRect().top > window.innerHeight * 0.55)
      $("#response").scrollIntoView({ block: "start" });
  } catch {
    if (!signal.aborted) {
      connection(false);
      resetOutput("Não foi possível obter a resposta. Confira se a API está em execução.");
    }
  } finally {
    if (!signal.aborted) {
      $("#send").disabled = false;
      form.inert = false;
    }
  }
}

let copyText = "";
function resetOutput(message) {
  result = null;
  $("#meta").replaceChildren();
  $("#copy").disabled = $("#headersTab").disabled = $("#tableTab").disabled = true;
  $("#format").textContent = "";
  $("#format").hidden = true;
  $("#output").replaceChildren(el("p", message));
  activeTab("body");
}
function activeTab(tab) {
  for (const button of document.querySelectorAll(".tabs button"))
    button.setAttribute("aria-pressed", button.id === tab + "Tab");
}
function code(text, json) {
  const pre = el("pre");
  for (const part of text.split("\n")) {
    const line = el("span", undefined, "line");
    let index = 0;
    if (json) {
      for (const token of part.matchAll(/"(?:[^"\\]|\\.)*"/g)) {
        const end = token.index + token[0].length;
        line.append(
          part.slice(index, token.index),
          el("span", token[0], part[end] === ":" ? "key" : "value"),
        );
        index = end;
      }
    }
    line.append(part.slice(index));
    pre.append(line);
  }
  return pre;
}
function table(rows) {
  if (!rows.length) return el("p", "Nenhum registro nesta página.");
  const table = el("table");
  const attendee = current.resource === "Attendees";
  const keys = attendee ? ["firstName", "emailAddress", "companyName"] : ["name", "id"];
  const head = table.createTHead().insertRow();
  for (const key of keys) head.append(el("th", labels[key]));
  head.append(el("th", "Ações"));
  const body = table.createTBody();
  for (const record of rows) {
    const row = body.insertRow();
    for (const key of keys)
      row.insertCell().textContent =
        key === "firstName" ? record.firstName + " " + record.lastName : record[key];
    const cell = row.insertCell();
    cell.className = "actions";
    for (const [action, glyph] of [
      ["get", "view"],
      ["edit", "edit"],
      ["remove", "trash"],
    ]) {
      const button = el("button", undefined, "icon");
      button.title = actions[action][1] + " " + (record.name ?? record.firstName + " " + record.lastName);
      button.setAttribute("aria-label", button.title);
      button.append(icon(glyph));
      button.onclick = () => select(endpoints.get(current.resource + "/" + action), record);
      cell.append(button);
    }
  }
  return table;
}
function show(tab) {
  if (!result) return;
  activeTab(tab);
  const { data, json, headers, rows } = result;
  const isHeaders = tab === "headers";
  const isTable = tab === "table";
  copyText = isHeaders
    ? Object.entries(headers)
        .map(([key, value]) => key + ": " + value)
        .join("\n")
    : json
      ? JSON.stringify(data, null, 2)
      : data;
  $("#format").textContent = isHeaders ? "HTTP" : isTable ? String(rows.length) : json ? "JSON" : "Texto";
  $("#format").hidden = !copyText;
  $("#copy").disabled = !copyText;
  $("#output").replaceChildren(
    isTable
      ? table(rows)
      : copyText
        ? code(copyText, json && !isHeaders)
        : el("p", "Operação concluída. A API não retornou conteúdo."),
  );
  $("#output").scrollTo(0, 0);
}
for (const tab of ["body", "headers", "table"]) $("#" + tab + "Tab").onclick = () => show(tab);
$("#copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(copyText);
    $("#notice").textContent = "Resposta copiada";
  } catch {
    $("#notice").textContent = "Permita o acesso à área de transferência.";
  }
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => {
    $("#notice").textContent = "";
  }, 2400);
};
function toggleFull() {
  const full = $("#response").classList.toggle("full");
  const button = $("#expand");
  button.replaceChildren(icon(full ? "shrink" : "expand"));
  button.title = full ? "Restaurar resposta" : "Expandir resposta";
  button.setAttribute("aria-label", button.title);
  for (const other of [$("header"), $("#sidebar"), form]) other.inert = full;
  document.body.style.overflow = full ? "hidden" : "";
}
$("#expand").onclick = toggleFull;
select(endpoints.get("JobRoles/list"));
