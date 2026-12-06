const items = [
  ["oppervlakken", "Oppervlakken en zijden", "Gaat het om dezelfde kozijnen, deuren of wanden? Aan welke zijden wordt gewerkt?"],
  ["afdekken", "Afdekken en afplakken", "Wie beschermt vloeren, meubels, glas en omliggende delen?"],
  ["voorbereiding", "Reinigen en schuren", "Welke voorbereiding en reparaties zijn opgenomen voordat de eerste verflaag erop gaat?"],
  ["houtrot", "Houtrotherstel", "Is houtrotherstel begroot, en hoe wordt extra herstel vooraf afgesproken?"],
  ["verfsysteem", "Grondverf en aflak", "Welke producten en hoeveel lagen staan in de offerte? Geldt dat per onderdeel?"],
  ["materiaal", "Verf en verbruiksmateriaal", "Zijn verf, kit en andere verbruiksmaterialen bij de totaalprijs inbegrepen?"],
  ["bereikbaarheid", "Steiger of hoogwerker", "Is de benodigde steiger of hoogwerker inbegrepen, inclusief op- en afbouw?"],
  ["oplevering", "Oplevering en herstelpunten", "Hoe worden opleverpunten gemeld en binnen welke termijn worden ze afgehandeld?"],
];

const statuses = [
  ["", "Kies status"],
  ["included", "Inbegrepen"],
  ["excluded", "Uitgesloten"],
  ["unclear", "Onduidelijk"],
  ["irrelevant", "Niet van toepassing"],
];

const statusText = new Map(statuses);
const form = document.querySelector("#offer-form");
const priceFields = [document.querySelector("#price-a"), document.querySelector("#price-b")];
const priceHelp = document.querySelector("#price-help");
const priceResult = document.querySelector("#price-result");
const reviewIntro = document.querySelector("#review-intro");
const reviewList = document.querySelector("#review-list");
const storageKey = "skilled-schilderoffertes-v1";
const euro = new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" });

function priceInCents(value) {
  const clean = value.trim().replace(/^€\s*/, "").replace(/[\s\u00a0\u202f]/g, "");
  if (!clean) return null;
  let normalized;
  if (/^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(clean)) {
    normalized = clean.replaceAll(".", "").replace(",", ".");
  } else if (/^\d+(?:[,.]\d{1,2})?$/.test(clean)) {
    normalized = clean.replace(",", ".");
  } else {
    return NaN;
  }
  const [whole, fraction = ""] = normalized.split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(cents) ? cents : NaN;
}

function readSaved() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) ?? {};
  } catch {
    return {};
  }
}

const saved = readSaved();
const rows = items.map(([id, label, question]) => {
  const row = document.createElement("tr");
  const heading = document.createElement("th");
  heading.scope = "row";
  heading.textContent = label;
  row.append(heading);
  const fields = ["A", "B"].map((letter) => {
    const field = document.createElement("select");
    field.name = id + "-" + letter.toLowerCase();
    field.setAttribute("aria-label", label + ", offerte " + letter);
    for (const [value, text] of statuses) field.add(new Option(text, value));
    if (statusText.has(saved[field.name])) field.value = saved[field.name];
    const cell = document.createElement("td");
    cell.append(field);
    row.append(cell);
    return field;
  });
  document.querySelector("#offer-items").append(row);
  return { label, question, fields };
});

for (const field of priceFields) {
  if (typeof saved[field.name] === "string") field.value = saved[field.name];
}

function updatePrices() {
  const prices = priceFields.map((field) => priceInCents(field.value));
  prices.forEach((value, index) => {
    priceFields[index].setAttribute("aria-invalid", String(Number.isNaN(value)));
  });
  const invalid = prices.some(Number.isNaN);
  priceHelp.textContent = invalid
    ? "Gebruik een bedrag zoals 12.500,00 of 12500."
    : "Laat het bedrag leeg als het totaal inclusief btw ontbreekt.";
  priceHelp.classList.toggle("error", invalid);

  const [a, b] = prices;
  if (invalid || a === null || b === null) {
    priceResult.textContent = "Vul beide totaalprijzen in.";
  } else if (a === b) {
    priceResult.textContent = "De totaalprijzen zijn gelijk.";
  } else {
    const lowest = a < b ? "A" : "B";
    priceResult.textContent = "Offerte " + lowest + " is " + euro.format(Math.abs(a - b) / 100) + " lager.";
  }
}

function updateQuestions() {
  const questions = [];
  let remaining = 0;
  let answered = 0;
  for (const { label, question, fields } of rows) {
    const [a, b] = fields.map((field) => field.value);
    answered += Number(Boolean(a)) + Number(Boolean(b));
    if (!a || !b) remaining++;
    if (a === "unclear" || b === "unclear" || (a && b && a !== b)) {
      const entry = document.createElement("li");
      const title = document.createElement("strong");
      title.textContent = label + " · A: " + (a ? statusText.get(a).toLowerCase() : "niet ingevuld") +
        " · B: " + (b ? statusText.get(b).toLowerCase() : "niet ingevuld");
      entry.append(title, document.createTextNode(question));
      questions.push(entry);
    }
  }

  reviewList.replaceChildren(...questions);
  reviewList.hidden = questions.length === 0;
  if (!answered) {
    reviewIntro.textContent = "Kies per post wat er in beide offertes staat.";
  } else if (remaining > 0) {
    reviewIntro.textContent = remaining === 1
      ? "Voor 1 post ontbreekt nog een keuze."
      : "Voor " + remaining + " posten ontbreekt nog een keuze.";
  } else {
    reviewIntro.textContent = questions.length
      ? "Laat onderstaande posten schriftelijk bevestigen."
      : "De ingevulde statussen komen overeen. Controleer ook de omschrijvingen in beide offertes.";
  }
}

function update(save = true) {
  updatePrices();
  updateQuestions();
  if (save) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(new FormData(form))));
    } catch {
      document.querySelector(".local-note").textContent = "Opslaan is geblokkeerd in deze browser. Je kunt je vergelijking afdrukken.";
    }
  }
}

form.addEventListener("input", update);
form.addEventListener("submit", (event) => event.preventDefault());
document.querySelector("#print").addEventListener("click", () => window.print());
document.querySelector("#reset").addEventListener("click", () => {
  for (const field of form.querySelectorAll("input, select")) field.value = "";
  update();
  priceFields[0].focus();
});
update(false);
