// Display the original, unchanged seed values in Portuguese without rewriting the catalogs.
const seeds = {
  "c2a3bf8d-4340-4adc-85a3-a0be30d572f2": ["Male", "Masculino"],
  "b66910d4-f789-473d-b997-16efabdcb5d3": ["Female", "Feminino"],
  "e42f1629-367f-42b6-b75c-36a391f7816e": ["Manager", "Gerência"],
  "825e19cc-89e1-4f7e-86a7-776efe3a403e": ["Supervisor", "Supervisão"],
  "0713d4d5-5560-4d36-b1ec-5bca0f52268a": ["Sales", "Vendas"],
  "14c05cd3-7064-46b4-9d61-d003942d4c05": ["Operations", "Operações"],
  "2930ec25-e259-49d6-be38-930b0c5a07dc": ["Internet Advertisement", "Anúncio online", "globe"],
  "5295ecec-bb38-48f0-b6ab-f51ad57d38bd": ["Television", "Televisão", "tv"],
  "1dbdadbb-3175-44bb-a3aa-fc95b6bfd44f": ["Newspaper Article", "Jornal", "paper"],
  "f2118fcd-7413-42f7-b4cc-a2f6089145c4": ["Other", "Outra", "source"],
};
export const pages = {
  participantes: {
    api: "Attendees",
    title: "Participantes",
    singular: "participante",
    subtitle: "Gerencie as inscrições e imprima os crachás da conferência.",
  },
  cargos: {
    api: "JobRoles",
    key: "jobRoleId",
    title: "Cargos",
    singular: "cargo",
    subtitle: "Organize as funções disponíveis no cadastro de participantes.",
  },
  generos: {
    api: "Genders",
    key: "genderId",
    title: "Gêneros",
    singular: "gênero",
    subtitle: "Defina as opções de gênero do formulário de inscrição.",
  },
  origens: {
    api: "ReferralSources",
    key: "referralSourceId",
    title: "Origens",
    singular: "origem",
    subtitle: "Registre como os participantes conheceram a conferência.",
  },
};
export const catalogs = Object.values(pages).filter((p) => p.key);
export const displayName = (person) => person.firstName + " " + person.lastName;
export const normalize = (text) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export async function request(api, method = "GET", payload) {
  let response;
  try {
    response = await fetch("/api/" + api, {
      method,
      headers: payload ? { "Content-Type": "application/json" } : {},
      body: payload ? JSON.stringify(payload) : undefined,
      cache: "no-store",
    });
  } catch {
    throw Error("Sem conexão com o sistema. Confira a conexão e tente novamente.");
  }
  if (response.ok) return response.status === 204 ? null : response.json();
  if (response.status === 404) throw Error("Este registro não existe mais. Atualize os dados em Opções.");
  if (response.status === 409)
    throw Error(
      "Verifique os vínculos deste registro. Antes de excluir uma opção, altere os participantes que a utilizam.",
    );
  if (response.status === 400) {
    const { errors = {} } = await response.json();
    if (errors.PhoneNumber) throw Error("Confira o telefone. Use até 14 caracteres, incluindo o DDD.");
    if (errors.EmailAddress) throw Error("Informe um endereço de e-mail válido.");
    throw Error("Confira os campos e as opções selecionadas antes de salvar.");
  }
  throw Error("O sistema não concluiu a operação. Tente novamente.");
}

// One conference at a time. Walk every API page before filtering or exporting.
async function attendees() {
  const people = [];
  for (let page = 1; ; page++) {
    const rows = await request("Attendees?pageSize=100&page=" + page);
    people.push(...rows);
    if (rows.length < 100) return people;
  }
}
export async function loadRegistry() {
  const [people, ...lists] = await Promise.all([attendees(), ...catalogs.map((c) => request(c.api))]);
  const registry = { Attendees: people };
  catalogs.forEach(({ api, key }, i) => {
    const items = lists[i];
    const byId = new Map();
    for (const entry of items) {
      const seed = seeds[entry.id];
      entry.label = seed && entry.name === seed[0] ? seed[1] : entry.name;
      entry.icon = seed && entry.name === seed[0] ? seed[2] : null;
      entry.count = 0;
      byId.set(entry.id, entry);
    }
    for (const person of people) {
      const item = byId.get(person[key]);
      if (item) item.count++;
      person[api] = item?.label ?? "Indisponível";
      if (api === "ReferralSources") person.sourceIcon = item?.icon ?? "source";
    }
    registry[api] = items.sort((a, b) => a.label.localeCompare(b.label, "pt-BR"));
  });
  return registry;
}

export function exportCSV(rows) {
  const fields = ["Nome", "Sobrenome", "E-mail", "Telefone", "Empresa", "Cargo", "Gênero", "Origem"];
  const records = rows.map((r) => [
    r.firstName,
    r.lastName,
    r.emailAddress,
    r.phoneNumber,
    r.companyName,
    r.JobRoles,
    r.Genders,
    r.ReferralSources,
  ]);
  function quote(value) {
    // Prevent spreadsheet software from treating data as formulas.
    const safe = /^\s*[=+@-]/.test(value) ? "'" + value : value;
    return '"' + safe.replaceAll('"', '""') + '"';
  }
  const csv = [fields, ...records].map((row) => row.map(quote).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "participantes.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
