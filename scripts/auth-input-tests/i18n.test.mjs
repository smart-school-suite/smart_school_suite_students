import assert from "node:assert/strict";
import test from "node:test";
import { activationView } from "./accountActivation.mjs";
import { currentLanguage, dateLocale, setCurrentLanguage, t, tn } from "./i18n-t.mjs";
import fr from "./i18n-fr.mjs";

test.afterEach(() => setCurrentLanguage("en"));

test("English is the default and shows the text as written", () => {
  assert.equal(currentLanguage(), "en");
  assert.equal(t("Settings"), "Settings");
  assert.equal(t("Week {0} of {1}", [2, 14]), "Week 2 of 14");
  assert.equal(dateLocale(), "en-GB");
});

test("French uses the dictionary, and falls back to English", () => {
  setCurrentLanguage("fr");
  assert.equal(t("Settings"), "Paramètres");
  assert.equal(t("Week {0} of {1}", [2, 14]), "Semaine 2 sur 14");
  assert.equal(t("A text with no French yet"), "A text with no French yet");
  assert.equal(dateLocale(), "fr-FR");
});

test("plurals: French counts 0 and 1 as singular", () => {
  assert.equal(tn(0, "{0} day left", "{0} days left"), "0 days left");
  assert.equal(tn(1, "{0} day left", "{0} days left"), "1 day left");
  setCurrentLanguage("fr");
  assert.equal(tn(0, "{0} day left", "{0} days left"), "0 jour restant");
  assert.equal(tn(5, "{0} day left", "{0} days left"), "5 jours restants");
});

test("every French text keeps the placeholders of its English", () => {
  const marks = (s) => (s.match(/\{\d+\}/g) ?? []).sort().join();
  for (const [en, text] of Object.entries(fr)) assert.equal(marks(text), marks(en), en);
});

test("utils translate at call time", () => {
  const view = (lang) => {
    setCurrentLanguage(lang);
    return activationView({ active: true, status: "active", days_left: 1 });
  };
  assert.notDeepEqual(view("fr"), view("en"));
});
