"use strict";

const lookup = document.querySelector("#lookup");
const surname = document.querySelector("#surname");
const status = document.querySelector("#status");
const matches = document.querySelector("#matches");

function normalizeName(name) {
  return name.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "")
    .replace(/ł/g, "l").replace(/ø/g, "o").replace(/đ/g, "d")
    .replace(/ß/g, "ss").replace(/æ/g, "ae").replace(/œ/g, "oe")
    .replace(/[^\p{L}]/gu, "");
}

function element(tag, value, className) {
  const node = document.createElement(tag);
  if (value) node.textContent = value;
  if (className) node.className = className;
  return node;
}

function link(label, url) {
  const node = element("a", label);
  node.href = url;
  return node;
}

function renderStudy(study, episodes, key) {
  const card = element("article", null, "match");
  const title = element("h3");
  title.append(link(study.title, study.url));
  const matchedAuthors = study.authors
    .filter((author) => normalizeName(author.surname) === key)
    .map((author) => author.name);
  const authorLine = element("p", matchedAuthors.join(" · "), "authors");
  const appearances = element("ul");
  for (const id of study.episodes) {
    const episode = episodes[id];
    const row = element("li");
    row.append(link(`Listen · ${episode.title}`, episode.audio));
    if (episode.review) row.append(" · ", link("Source review", episode.review));
    appearances.append(row);
  }
  card.append(title, authorLine, appearances);
  return card;
}

surname.addEventListener("input", () => {
  surname.setCustomValidity("");
  matches.replaceChildren();
  status.textContent = "";
});

lookup.addEventListener("submit", (event) => {
  event.preventDefault();
  const key = normalizeName(surname.value);
  if (!key) {
    surname.setCustomValidity("Enter an author’s last name.");
    surname.reportValidity();
    return;
  }
  const catalog = window.aedPosterCatalog;
  if (!catalog) {
    status.textContent = "The study index is unavailable. Please reload and try again.";
    return;
  }
  const found = catalog.studies.filter((study) =>
    study.authors.some((author) => normalizeName(author.surname) === key));
  status.textContent = found.length
    ? `${found.length} ${found.length === 1 ? "study" : "studies"} found`
    : `No indexed studies found for “${surname.value.trim()}”. Check the spelling or suggest a study below.`;
  matches.replaceChildren(...found.map((study) => renderStudy(study, catalog.episodes, key)));
});

const suggestion = document.querySelector("#suggestion");
const studyUrl = document.querySelector("#study-url");

studyUrl.addEventListener("input", () => studyUrl.setCustomValidity(""));
suggestion.addEventListener("submit", (event) => {
  event.preventDefault();
  let url;
  try {
    url = new URL(studyUrl.value.trim());
  } catch {
    url = null;
  }
  if (!url || !["https:", "http:"].includes(url.protocol) || !url.hostname || url.username || url.password) {
    studyUrl.setCustomValidity("Enter a public study link starting with https:// or http://.");
    studyUrl.reportValidity();
    return;
  }
  const subject = encodeURIComponent("AED study suggestion");
  const body = encodeURIComponent(`I'd like to suggest this study for Audio Epilepsy Digest:\n\n${url.href}\n`);
  window.location.href = `mailto:audioepilepsydigest@gmail.com?subject=${subject}&body=${body}`;
});
