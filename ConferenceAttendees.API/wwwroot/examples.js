import { request } from "./registry.js";

const fixture = [
  ["Ana", "Martins", "Aurora Studio", 0, 0, 0],
  ["Bruno", "Ferreira", "Nexo Digital", 1, 2, 1],
  ["Camila", "Rocha", "Ponto Norte", 0, 1, 2],
  ["Daniel", "Alves", "Órbita Labs", 1, 3, 0],
  ["Elisa", "Moreira", "Vento Sul", 0, 0, 3],
  ["Felipe", "Duarte", "Nexo Digital", 1, 1, 1],
  ["Gabriela", "Nunes", "Estúdio Prisma", 0, 3, 2],
  ["Henrique", "Costa", "Aurora Studio", 1, 2, 0],
  ["Isabela", "Machado", "Vento Sul", 0, 1, 3],
  ["João", "Barros", "Ponto Norte", 1, 3, 0],
  ["Laura", "Teixeira", "Estúdio Prisma", 0, 0, 1],
  ["Mateus", "Pinto", "Órbita Labs", 1, 2, 2],
];
const storageKey = "credencia.examples.v1";
function saved() {
  try {
    return JSON.parse(localStorage.getItem(storageKey) ?? "{}") ?? {};
  } catch {
    return {};
  }
}
function same(entry, person) {
  return entry && Object.entries(entry).every(([key, value]) => person[key] === value);
}

export function untouchedExamples(people) {
  const ids = saved();
  return people.filter((person) => same(ids[person.id], person));
}

export async function addExamples({ Genders, JobRoles, ReferralSources }) {
  if (!Genders.length || !JobRoles.length || !ReferralSources.length)
    throw Error("Cadastre pelo menos uma opção em cada catálogo.");
  const ids = {};
  localStorage.setItem(storageKey, "{}");
  for (const [i, [firstName, lastName, companyName, g, j, r]] of fixture.entries()) {
    const body = {
      firstName,
      lastName,
      companyName,
      phoneNumber: "110000" + String(1000 + i),
      emailAddress:
        firstName
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "") +
        "." +
        lastName.toLowerCase() +
        "@example.org",
      genderId: Genders[g % Genders.length].id,
      jobRoleId: JobRoles[j % JobRoles.length].id,
      referralSourceId: ReferralSources[r % ReferralSources.length].id,
    };
    const entry = await request("Attendees", "POST", body);
    ids[entry.id] = body;
    localStorage.setItem(storageKey, JSON.stringify(ids));
  }
}
export async function removeExamples(people) {
  const ids = saved();
  for (const { id } of people) {
    const current = await request("Attendees/" + id);
    if (same(ids[id], current)) await request("Attendees/" + id, "DELETE");
  }
  localStorage.removeItem(storageKey);
}
