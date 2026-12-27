# Cardistry lernen

Eine Lern-App fürs Handy und den PC. Sie läuft im Browser, ohne Login. Einstellungen, Lernstand und Kombos bleiben nur auf deinem Gerät.

## Inhalte ändern

Alle Skills stehen in `data/skills.json`. Auf GitHub öffnest du die Datei, tippst auf den Stift und speicherst mit „Commit changes“.

| Feld | Bedeutung |
|---|---|
| `id` | Kurzname ohne Leerzeichen, später nicht mehr ändern |
| `kategorie` | `fundamentals`, `flourishes`, `cuts`, `shuffles`, `wuerfe` oder `einzelkarten` |
| `bewegt` | Steht bei einem Schrittbild auf `true`, wenn die Zeichnung einen Bewegungsablauf enthält (siehe „Bewegte Skizzen“) |
| `nurVideo` | `true`, wenn das Video die Hauptanleitung ist. Es steht dann ganz oben, die Schritte folgen darunter |
| `uebungsweg` | `true`, wenn die Schritte nur zur Grundform führen und die genaue Fingerfolge aus dem Video kommt. Entferne es, sobald du die Schritte vollständig gemacht hast |
| `gruppe` | Freiwillig, zum Beispiel `Riffle` |
| `schwierigkeit`, `effekt` | Zahl von 1 bis 5 |
| `lernzeit` | Geschätzte Übungszeit in Minuten, von und bis, zum Beispiel `[30, 60]`. Gemeint ist die Zeit, bis der Trick zum ersten Mal sauber klappt. Kombos und Lernpfad rechnet die App daraus selbst aus. |
| `geprueft` | Auf `true` setzen, wenn du Wertung oder Erklärung geprüft hast. Dann verschwindet „Entwurf“. |
| `voraussetzungen` | Die `id` anderer Skills |

### Links- und Rechtshänder

Schreibe Texte immer für Rechtshänder und setze Seiten in geschweifte Klammern:

```
Halte das Deck in der {linken} Hand und drehe nach {rechts}.
```

Ist der Schalter „Linkshänder“ an, tauscht die App diese Wörter. Auch `{im Uhrzeigersinn}` und `{gegen den Uhrzeigersinn}` funktionieren.

### Auf andere Skills verlinken

Schreibe die `id` in doppelte eckige Klammern: `[[biddle-grip]]`. Mit eigenem Wort: `[[riffle-bridge|Riffle in der Hand]]`. In der App wird daraus ein Link, und „Zurück“ führt wieder zum Trick, von dem man kam.

Jede Voraussetzung muss auch im Text verlinkt sein. Das Prüfprogramm meldet sich sonst.

### Lexikon

Die Einträge stehen in `data/lexikon.json`. Skills erscheinen dort von selbst.

- `art` ist `griff` oder `begriff`.
- `auch` sind andere Namen. Die Suche findet sie.
- `formen` sind Schreibweisen, die in Texten von selbst zum Link werden, zum Beispiel `"kurzen Kanten"`.
- `siehe` nennt verwandte Einträge oder Skills.

Jeder Begriff wird pro Seite nur einmal verlinkt.

### „Lohnt sich“

Der Filter zeigt Skills mit Schwierigkeit bis 2 und Effekt ab 4. Er richtet sich also nach deinen Wertungen. Passt in einer Kategorie nichts, zeigt er die Vorschläge der anderen Kategorien.

### Krone: Top aller Zeiten

Trägt ein Skill eine Krone, steht bei ihm in `data/skills.json` das Feld `krone` mit einem Satz, warum. Der Satz erscheint auf der Skillseite. Zum Entfernen löschst du das Feld. Der Filter „Top aller Zeiten“ zeigt alle Skills mit Krone, die Suche findet sie mit „Krone“ oder „Top“.

### Noch offen

Fehlt zu einem Skill eine verlässliche Quelle, erklärt das Feld `offen`, was noch fehlt. Mit `offen` darf ein Video-Trick auch ohne Eintrag bei `tutorials` stehen. Hast du ein passendes Video, trage es ein und lösche `offen`.

### Übergänge

Sie stehen in `data/uebergaenge.json`. `von` und `nach` sind die beiden Skills. Jeder Schritt sagt, was die linke und die rechte Hand machen (`linke`, `rechte`) und was die Karten gerade hält (`halt`). Schreibe auch hier für Rechtshänder, die App tauscht die Hände.

Bei Kombos sucht die App den Weg zwischen zwei Skills selbst. Dafür stehen in `data/skills.json` zwei Felder: `start` ist der Griff, in dem ein Skill beginnt, `ende` der Griff, in dem er endet. Ohne passenden Weg zeigt die App, dass eine Anleitung fehlt. `startHinweis` ersetzt diese Meldung durch einen eigenen Text.

### Decks

Alles steht in `data/decks.json`.

- `stand` ist der Tag, an dem du die Preise zuletzt geprüft hast. Ändere ihn mit den Preisen.
- `shops` nennt Land, Währung, `versand` nach Deutschland und `freiAb` (ab wann der Versand nichts kostet). Kennst du den Versand nicht, schreibe `annahme`: einen Schätzwert, der nur für die Reihenfolge zählt. `"einfuhr": true` ist für Länder außerhalb der EU. Bei anderen Währungen als Euro und Dollar gehört `kurs` dazu: So viel Euro ist eine Einheit wert.
- Bei jedem Deck stehen unter `angebote` der Shop, der Preis und die Adresse. `"ausverkauft": true` schiebt ein Angebot nach unten. Das günstigste sucht die App selbst.
- `seltenheit` und `optik` gehen von 1 bis 5. `visuell` ist eine Liste aus `trip`, `loch`, `illusion` und `holo` und braucht `optik` ab 4.
- `stil` ist freiwillig und bestimmt den Filter „Meme, Y2K, Archiv“: eine Liste aus `meme`, `y2k` und `archiv` (Streetwear und Modemarken).
- `videos` funktioniert wie `tutorials` bei den Skills. Hast du ein Deck geprüft, setze `geprueft` auf `true`.

`fotos` sind die Produktfotos der Shops. Sie liegen nicht in diesem Projekt, die App zeigt sie direkt vom Shop. `shop` muss auch bei den `angebote` stehen, denn die App nennt ihn als Quelle. `"frei": true` ist für Bilder mit weißem oder durchsichtigem Rand: Sie werden ganz gezeigt, alle anderen füllen die Fläche. Löscht ein Shop ein Bild, steht dort der Name des Decks. Trage dann die neue Bildadresse ein.

### Fertige Kombos

Sie stehen in `data/kombos.json`. `art` ist `klassiker` (weit verbreitete Verbindung) oder `vorschlag` (eigene Idee). `schwierigkeit` und `effekt` gehen von 1 bis 5. Hast du beides geprüft, setze `geprueft` auf `true`. `skills` nennt die `id` der Skills in der richtigen Reihenfolge.

Eigene Kombos in der App bekommen ihre Wertung automatisch: so schwer wie ihr schwerster Trick, so eindrucksvoll wie ihr stärkster.

### Videos und Tutorials eintragen

```json
"tutorials": [
  { "titel": "Name des Videos", "url": "https://www.youtube.com/watch?v=..." }
]
```

YouTube-Videos laufen direkt in der App. Das erste steht groß oben, die anderen darunter. Mit `&t=90` am Ende startet das Video bei Sekunde 90. Andere Seiten erscheinen als Link unter „Mehr im Netz“. Von YouTube wird erst etwas geladen, wenn man auf das Video tippt.

Hast du die Videos eines Tricks angesehen, setze bei `geprueft` zusätzlich `"videos": true`.

### Bilder zwischen den Schritten

Sie stehen im Skill bei `schrittbilder`. Die Zahl ist der Schritt, unter dem das Bild erscheint:

```json
"schrittbilder": { "3": { "datei": "media/eigene/schritt-3.jpg", "beschreibung": "Was welcher Finger tut", "spiegeln": true } }
```

Fügst du einen Schritt dazwischen ein, passe die Zahlen an. Die mitgelieferten Skizzen beginnen mit `s-` und werden in `tools/skizzen.mjs` gezeichnet: Orange arbeitet, Grau hält nur, Braun ist die Handfläche.

### Eigene Bilder und Clips

Lade die Datei in `media/eigene/` hoch und ergänze sie bei `medien`:

```json
{ "typ": "bild", "datei": "media/eigene/mein-bild.jpg", "beschreibung": "Was man sieht", "spiegeln": true }
```

- `typ` ist `bild`, `infografik` oder `clip` (am besten MP4).
- `"spiegeln": true` spiegelt das Bild für Linkshänder. Schrift und Kartenwerte stehen dann verkehrt herum.
- Besser ist eine eigene Aufnahme: `"dateiLinkshaender": "media/eigene/mein-bild-links.jpg"`.
- Clips brauchen Internet, Bilder funktionieren auch offline.

### Fehlerhilfe

Sie steht in `data/fehlerhilfe.json` und hat drei Teile:

- `symptome`: das Problem und die Rückfragen. Mit `skill` gehört es zu einem Trick, ohne `skill` gilt es für alle. Jede Antwort führt mit `weiter` zur nächsten Frage oder mit `ursache` zum Ergebnis.
- `ursachen`: Erklärung, Bilder für richtig und falsch und die Korrekturübung. Die Bilder kannst du durch eigene Fotos ersetzen. Mit `bilderFuer` erscheinen sie nur bei passenden Tricks.
- `deckcheck`: die drei Fragen zum Zustand des Decks.

Auch hier gilt: `"geprueft": true` entfernt die Entwurf-Markierung.

### Lernstufen

Die vier Stufen bei „Übe ich“ stehen in `data/lernstufen.json`. Du kannst die Texte ändern, aber es müssen vier bleiben.

### Wiederholungsplan

Im Tab „Üben“ kommen höchstens so viele Skills pro Tag dran, wie im Profil als Tagesziel steht (am Anfang drei). „Klappt“ verlängert die Pause bis zum nächsten Mal (1, 2, 4, 7, 14, 30 Tage), „Hakt noch“ setzt sie auf einen Tag zurück. Die Zahlen stehen oben in `js/plan.js`.

### Lernpfad

Er steht in `data/lernpfad.json`. Jede Richtung hat `etappen` mit einem Namen, den `skills` in der richtigen Reihenfolge und einer `kombo` als Abschluss (die `id` aus `data/kombos.json`). `"geprueft": true` entfernt die Entwurf-Markierung.

### Übungsrunde

Wie sich 5, 10 und 20 Minuten aufteilen, steht oben in `js/runde.js`.

### Stärkenkarte

Jede Kategorie hat einen eigenen Rang. Schwere Tricks zählen mehr. Ab wann welcher Rang gilt, steht oben in `js/staerken.js`.

### Punkte und Rang

Die Ränge stehen in `data/raenge.json`: `ab` ist die nötige Punktzahl. Wie viele Punkte es wofür gibt, steht oben in `js/punkte.js`. Wenn du das änderst, passe auch den Text „So bekommst du Punkte“ in `js/profil.js` an.

### Sicherung

„Fortschritt sichern“ speichert Profil, Punkte, Lernstand, Kombos und gemerkte Fehler als Datei. „Sicherung laden“ ersetzt damit den Stand auf dem Gerät.

## Für den PC

- App starten: `python3 -m http.server 8000`, dann `http://localhost:8000` öffnen
- Inhalte prüfen: `node tools/pruefen.mjs`
- Skizzen neu zeichnen: `node tools/skizzen.mjs`

## Bewegte Skizzen

Die Schrittbilder zeichnet `node tools/skizzen.mjs`. In derselben Datei legt der Abschnitt `bewegt` fest, welche Teile sich wie bewegen. Die Bewegungen sind genauso ein Entwurf wie die Bilder. Nach einer Änderung prüft `node tools/pruefen.mjs`, ob das Feld `bewegt` in `data/skills.json` dazu passt.

## Eigene Seiten

| Adresse | Was dort ist | Datei |
| --- | --- | --- |
| `#/schritt/swing-cut` | Übungsmodus, ein Schritt pro Bildschirm | `js/schrittmodus.js` |
| `#/baum` | Stammbaum, aus dem Feld `voraussetzungen` berechnet | `js/baum.js` |
| `#/quiz` | Griff-Quiz mit den großen Skizzen | `js/quiz.js` |
| `#/wuerfel` | Kombo-Würfel, nutzt die Übergänge | `js/wuerfel.js` |
| `#/show/…` | Showmodus für Kombos | `js/show.js` |
| `#/decks` | Decks mit Preisvergleich | `js/decks.js` |

Die Video-Schleife steckt in `js/video.js`. Sie lädt die Schnittstelle von YouTube erst, wenn du ein Video antippst.
