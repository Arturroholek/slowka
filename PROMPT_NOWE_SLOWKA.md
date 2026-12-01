# Prompt: nowe słówka ze zdjęcia

Na zdjęciu są słówka do mojej aplikacji do nauki. Przepisz WSZYSTKIE słówka ze zdjęcia i zrób z nich dwie rzeczy:

1) cały nowy plik z danymi (JSON),
2) jeden nowy element do pliku subjects.json.

Każdą z nich daj w osobnym bloku kodu, żebym mógł łatwo skopiować.

## 1) Plik z danymi (np. `data/angielski-nazwa-dzialu.json`)

To tablica obiektów. Każde słówko wygląda tak:

```json
[
  {
    "pl": "piwnica",
    "display": "basement / cellar",
    "en": ["basement", "cellar"],
    "cat": "Rodzaje domów"
  },
  {
    "pl": "ostrożny/nieostrożny",
    "display": "careful / careless",
    "en": ["careful", "careless"],
    "cat": "Cechy charakteru"
  },
  {
    "pl": "retuszować/edytować zdjęcia",
    "display": "touch up/edit photos",
    "en": ["touch up photos", "edit photos"],
    "cat": "Technologia"
  },
  {
    "pl": "włożyć/wymienić baterię/pojemnik z tuszem",
    "display": "insert/replace batteries/the ink cartridge",
    "en": [
      "insert batteries",
      "insert the ink cartridge",
      "replace batteries",
      "replace the ink cartridge"
    ],
    "cat": "Technologia"
  },
  {
    "pl": "palić",
    "display": "burn, burned/burnt, burned/burnt",
    "en": [
      "burn, burned, burned",
      "burn, burned, burnt",
      "burn, burnt, burned",
      "burn, burnt, burnt"
    ],
    "cat": "Czasowniki nieregularne"
  },
  {
    "pl": "piłka",
    "display": "ball",
    "en": ["ball"],
    "cat": "Sport"
  }
]
```

Pola:
- `"pl"` - pytanie, które widzi użytkownik (po polsku).
- `"display"` - tekst pokazywany użytkownikowi PO odpowiedzi, czyli „poprawna odpowiedź”.
  Może być zwięzły, z ukośnikami, tak jak w podręczniku: `"touch up/edit photos"`.
- `"en"` - ZAWSZE tablica. Każdy element to JEDNA osobna, pełna odpowiedź, którą użytkownik
  może wpisać i która zostanie uznana za poprawną. Program akceptuje TYLKO to, co jest w tej tablicy.
  Nawet jeśli jest jedna wersja: `["ball"]`. Dla niemieckiego pole też nazywa się `"en"`.
- `"cat"` - kategoria / temat (słówka z tą samą nazwą `"cat"` są w jednej grupie).
  Jeśli na zdjęciu są nagłówki/podtematy - użyj ich jako kategorii.

Zasady dla `"en"`:
- W elementach tablicy NIE MA ukośników „/” ani nawiasów z dopiskami - każda wersja rozpisana osobno.
- Każde „/” rozpisz na osobne pełne odpowiedzi, także jeśli po polsku są dwie rzeczy:
  `"careful / careless"` -> `["careful", "careless"]`
- Gdy alternatywy są w kilku miejscach zdania - rozpisz WSZYSTKIE kombinacje:
  `"insert/replace batteries/the ink cartridge"` -> 4 elementy (patrz przykład wyżej).
- Uważaj, czego dotyczy ukośnik - zawsze pełne zdanie:
  `"touch up/edit photos"` -> `["touch up photos", "edit photos"]` (NIE `["touch up", "edit photos"]`).
- Opcjonalne fragmenty w nawiasach - wersja z nimi i bez nich:
  `"comply (with sth)"` -> `["comply", "comply with", "comply with sth", "comply with something"]`
- `sb/sth` -> `["be a fan of", "be a fan of sb", "be a fan of sth", "be a fan of somebody", "be a fan of something"]`
- Dopiski typu `(n, v)`, `(BrE)`, `(AmE)` usuń.
- Czasowniki nieregularne: trzy formy po przecinku, każda kombinacja osobno (przykład „palić” wyżej).
- Wielkość liter i przecinki nie mają znaczenia przy sprawdzaniu - nie dodawaj wersji różniących się tylko tym.
- Dla niemieckiego rzeczowniki z rodzajnikiem: `["die Bäckerei"]`.

## 2) Element do `data/subjects.json`

Jeden obiekt, który dopiszę do tablicy w subjects.json:

```json
{
  "id": "angielski-nazwa-dzialu",
  "name": "Angielski – Nazwa działu",
  "emoji": "📚",
  "desc": "Krótki opis, o czym są słówka",
  "file": "data/angielski-nazwa-dzialu.json",
  "lang": "en",
  "question": "Przetłumacz na angielski"
}
```

Pola:
- `"id"` - unikalny, małe litery, myślniki, bez polskich znaków.
- `"name"` - nazwa widoczna w aplikacji.
- `"emoji"` - jedno emoji pasujące do tematu.
- `"desc"` - krótki opis (kilka słów).
- `"file"` - ścieżka do pliku z punktu 1 (ta sama nazwa co plik).
- `"lang"` - `"en"` dla angielskiego, `"de"` dla niemieckiego.
- `"question"` - `"Przetłumacz na angielski"` / `"Przetłumacz na niemiecki"`
  (dla czasowników nieregularnych: `"Wpisz 3 formy"`).

**Nazwa działu / temat:** [WPISZ TUTAJ, albo wymyśl na podstawie zdjęcia]
