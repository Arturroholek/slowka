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
    "pl": "wieżowiec",
    "en": ["skyscraper", "tower block"],
    "cat": "Rodzaje domów"
  },
  {
    "pl": "ostrożny/nieostrożny",
    "en": ["careful/careless"],
    "cat": "Cechy charakteru"
  },
  {
    "pl": "retuszować/edytować zdjęcia",
    "en": ["touch up photos", "edit photos"],
    "cat": "Technologia"
  },
  {
    "pl": "być",
    "en": ["be, was, been", "be, were, been"],
    "cat": "Czasowniki nieregularne"
  }
]
```

Pola:
- "pl"  - to, co pokazuje się użytkownikowi (po polsku).
- "en"  - ZAWSZE tablica. Każdy element to osobna, PEŁNA odpowiedź, którą można wpisać
          i która zostanie uznana za poprawną. Nawet jeśli jest jedna wersja: ["ball"].
          (Nazwa pola to "en" również dla niemieckiego - wtedy wpisujesz po niemiecku.)
- "cat" - kategoria / temat (słówka z tą samą nazwą "cat" są w jednej grupie).
          Jeśli na zdjęciu są nagłówki/podtematy - użyj ich jako kategorii.

Zasady dla "en":
- Synonimy (po polsku jedno znaczenie, po angielsku kilka słów) -> każda wersja osobno:
    "piwnica" -> ["basement", "cellar"]
- Gdy wersja z "/" dotyczy części wyrażenia - rozpisz każdą PEŁNĄ wersję:
    "touch up/edit photos" -> ["touch up photos", "edit photos"]
    (NIE ["touch up", "edit photos"])
- Para / zestaw (po polsku też są dwie rzeczy przez "/", np. "ostrożny/nieostrożny")
    -> jedna odpowiedź z "/", bez spacji wokół ukośnika: ["careful/careless"]
- Czasowniki nieregularne -> formy po przecinku, każda kombinacja osobno:
    ["burn, burned, burned", "burn, burnt, burnt", "burn, burned, burnt", "burn, burnt, burned"]
- Nawiasy z dopiskami typu (n, v), (BrE), (AmE) usuń, a opcjonalne fragmenty rozpisz:
    "comply (with sth)" -> ["comply", "comply with", "comply with sth"]
    "sb/sth" -> ["be a fan of sb/sth", "be a fan of somebody/something", "be a fan of"]
- Wielkość liter, przecinki i ukośniki nie mają znaczenia przy sprawdzaniu,
  więc nie dodawaj wersji różniących się tylko tym.
- Dla niemieckiego rzeczowniki z rodzajnikiem: ["die Bäckerei"].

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
- "id"       - unikalny, małe litery, myślniki, bez polskich znaków.
- "name"     - nazwa widoczna w aplikacji.
- "emoji"    - jedno emoji pasujące do tematu.
- "desc"     - krótki opis (kilka słów).
- "file"     - ścieżka do pliku z punktu 1 (ta sama nazwa co plik).
- "lang"     - "en" dla angielskiego, "de" dla niemieckiego.
- "question" - "Przetłumacz na angielski" / "Przetłumacz na niemiecki"
               (dla czasowników nieregularnych: "Wpisz 3 formy").

**Nazwa działu / temat:** [WPISZ TUTAJ, albo wymyśl na podstawie zdjęcia]
