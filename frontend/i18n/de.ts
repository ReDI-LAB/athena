import type { en } from "./en";

export const de: typeof en = {
  header: {
    findRepair: "Reparatur finden",
    howItWorks: "So funktioniert's",
    openMenu: "Menü öffnen",
    closeMenu: "Menü schließen",
    selectLanguage: "Sprache auswählen",
  },
  hero: {
    eyebrow: "München · Reparieren statt Wegwerfen",
    title: "Reparieren statt Wegwerfen.",
    description:
      "Sag uns, was kaputt ist, und wir finden eine passende Reparaturwerkstatt in deiner Nähe.",
  },
  search: {
    label: "Was muss repariert werden?",
    placeholder: "z. B. Kaputte Kaffeemaschine",
    clearSearch: "Suche löschen",
    analyzing: "Deine Reparaturanfrage wird analysiert...",
    preferences: "Was ist dir am wichtigsten?",
    optional: "OPTIONAL",
    nearest: "In meiner Nähe",
    soonest: "Frühester Termin",
    lowestCost: "Geringste Kosten",
    loading: "Wird geladen...",
    submit: "Reparaturmöglichkeit finden",
    footerNote: "Kein Konto erforderlich · Sofort passende Ergebnisse",
  },
  categories: {
    all: "Alle Kategorien",
    searchEverything: "Alles durchsuchen",
    selectCategory: "Kategorie auswählen",
    loading: "Kategorien werden geladen...",
    loadError: "Kategorien konnten nicht geladen werden",
    descriptions: {
      textiles: "Kleidung, Taschen, Schuhe",
      electronics: "Handys, Küchengeräte, Lampen",
    },
  },
  districts: {
    label: "Wo?",
    placeholder: "z. B. Maxvorstadt oder 80333",
    clearDistrict: "Standort löschen",
    currentLocation: "Meinen aktuellen Standort verwenden",
    districtList: "Stadtteile",
    noResults: "Keine Stadtteile gefunden",
  },
  errors: {
    parseFailed:
      "Deine Suchanfrage konnte nicht analysiert werden. Bitte versuche es erneut.",
    incompleteSearch:
      "Deine Reparaturanfrage konnte nicht vollständig erkannt werden. Beschreibe bitte, welcher Gegenstand kaputt ist und was repariert werden muss, zum Beispiel: 'Der Reißverschluss meiner Jeans ist kaputt'.",
    requestFailed:
      "Die Reparaturergebnisse konnten nicht geladen werden. Bitte versuche es erneut.",
    unexpectedError:
      "Ein unerwarteter Fehler ist aufgetreten. Bitte versuche es erneut.",
  },
  howItWorks: {
    title: "So funktioniert's",
    description: "Demnächst verfügbar! Wir arbeiten noch an diesem Bereich.",
  },
};
