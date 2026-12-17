# ioBroker.vis-2 Widget Collection - Benutzerhandbuch

Dokumentation der Widget Collection für ioBroker.vis-2. Diese Seite beschreibt die Einstellungen, die alle Widgets teilen, die Widget-Seiten das, was dazukommt.

## Prinzip der Einstellungen

Die Einstellungen folgen einer klaren Hierarchie vom Allgemeinen zum Spezifischen:

1. **vis-2 Einstellungen** - Stellt vis-2 für jedes Widget bereit
2. **Common Einstellungen** - Gemeinsame Einstellungen der Widgets dieser Sammlung
3. **Widget-spezifische Einstellungen** - Spezifisch für den jeweiligen Widget-Typ
4. **Value-spezifische Einstellungen** - Individuelle Einstellungen je Zustandszeile

**Wichtig:** Ein gesetzter spezifischerer Wert überschreibt den allgemeineren, ein leerer Wert reicht an die nächste Stufe weiter. Die Ausnahmen stehen unter [Value-spezifische Einstellungen](#value-spezifische-einstellungen).

Die Tabellen nennen zuerst das Label aus dem Attribut-Panel, dahinter den Schlüssel in den Widget-Daten. Standard- und Optionswerte stehen als gespeicherte Rohwerte da. „-“ heißt: kein fester Standard, was dann gilt, steht in der Beschreibung.

## vis-2 Einstellungen (immer verfügbar)

Diese Einstellungen stellt vis-2 selbst für jedes Widget bereit. Im Attribut-Panel stehen **Generell** und **Sichtbarkeit** vor den Gruppen des Widgets, die übrigen dahinter. Hat ein Feld kein eigenes Label, zeigt das Panel den Schlüssel; er steht dann allein in der Tabelle.

### Generell

| Eigenschaft                  | Typ          | Standard | Beschreibung                                                                                                  |
| ---------------------------- | ------------ | -------- | ------------------------------------------------------------------------------------------------------------- |
| Name `name`                  | text         | -        | Name des Widgets                                                                                              |
| Kommentar `comment`          | text         | -        | Freier Kommentar                                                                                              |
| CSS Klasse `class`           | class        | -        | Zusätzliche CSS-Klassen am Widget-Element                                                                     |
| Filterwort `filterkey`       | filters      | -        | Ist in der View ein Filter aktiv, bleibt das Widget zur Laufzeit nur sichtbar, wenn eines seiner Wörter passt |
| Zeige in Views `multi-views` | select-views | -        | Zeigt das Widget zusätzlich in den gewählten Views                                                            |
| Inaktiv(locked) `locked`     | checkbox     | -        | Das Widget lässt sich im Editor auf der Fläche nicht mehr anklicken oder verschieben                          |

### Sichtbarkeit

Ein ausgeblendetes Widget bleibt im Editor sichtbar, die Ausblendung gilt zur Laufzeit.

| Eigenschaft                                                   | Typ                                                                                       | Standard | Beschreibung                                                                                            |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------- |
| Object ID `visibility-oid`                                    | id                                                                                        | -        | State, dessen Wert die Bedingung prüft. Ohne ID blendet die Bedingung nichts aus, außer bei `not exist` |
| Bedingung `visibility-cond`                                   | select (`==`, `!=`, `<=`, `>=`, `<`, `>`, `consist`, `not consist`, `exist`, `not exist`) | `==`     | Vergleich des State-Werts. `exist` und `not exist` fragen nur, ob der State einen Wert hat              |
| Wert für die Bedingung `visibility-val`                       | text                                                                                      | 1        | Vergleichswert. `==` und `!=` behandeln `1` wie `true` und `0` wie `false`                              |
| Nur für Gruppen `visibility-groups`                           | groups                                                                                    | -        | Benutzergruppen, für die das Widget gilt                                                                |
| Falls Anwender nicht in der Gruppe `visibility-groups-action` | select (`hide`, `disabled`)                                                               | `hide`   | Blendet das Widget für andere Benutzer aus oder deaktiviert es                                          |
| Erst ab Seitenbreite (px) `visibility-min-width`              | number (ab 0)                                                                             | -        | Zeigt das Widget nur, wenn die View mindestens so breit ist. `0` oder leer: keine Grenze                |
| Nur bis Seitenbreite (px) `visibility-max-width`              | number (ab 0)                                                                             | -        | Zeigt das Widget nur, wenn die View höchstens so breit ist. `0` oder leer: keine Grenze                 |

### CSS Allgemein

Die Standardwerte setzen die Widgets dieser Sammlung beim Anlegen. Sie liegen wie alle CSS-Felder in den Style-Daten des Widgets.

| Eigenschaft  | Typ                                                                         | Standard   | Beschreibung                                                         |
| ------------ | --------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------- |
| `position`   | nselect (leer, `relative`, `sticky`)                                        | `relative` | Leer: absolute Positionierung                                        |
| `display`    | nselect (leer, `inline-block`)                                              | -          | Anzeigeart                                                           |
| `left`       | dimension                                                                   | -          | Linker Abstand. Ausgeblendet bei `position` `relative` oder `sticky` |
| `top`        | dimension                                                                   | -          | Oberer Abstand. Ausgeblendet bei `position` `relative` oder `sticky` |
| `width`      | dimension                                                                   | `100%`     | Breite                                                               |
| `height`     | dimension                                                                   | je Widget  | Höhe                                                                 |
| `z-index`    | number (-200 bis 200)                                                       | -          | Stapelreihenfolge der Elemente                                       |
| `overflow-x` | nselect (leer, `visible`, `hidden`, `scroll`, `auto`, `initial`, `inherit`) | -          | Verhalten bei horizontalem Inhaltsüberlauf                           |
| `overflow-y` | nselect (wie `overflow-x`)                                                  | -          | Verhalten bei vertikalem Inhaltsüberlauf                             |
| `opacity`    | text                                                                        | -          | Transparenz (0-1)                                                    |
| `cursor`     | auto (CSS-Cursorwerte)                                                      | -          | Mauszeiger-Stil                                                      |
| `transform`  | text                                                                        | -          | CSS-Transformationen (rotate, scale, translate, etc.)                |

### CSS Font & Text

| Eigenschaft      | Typ                                                                                   | Standard | Beschreibung                                                                   |
| ---------------- | ------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------ |
| `color`          | color                                                                                 | -        | Textfarbe. Gilt, wenn [Textfarbe](#ausprägungen) leer ist                      |
| `text-align`     | nselect (leer, `left`, `right`, `center`, `justify`, `initial`, `inherit`)            | -        | Textausrichtung                                                                |
| `text-shadow`    | text                                                                                  | -        | Textschatten                                                                   |
| `font-family`    | auto (verfügbare Schriften)                                                           | -        | Schriftart                                                                     |
| `font-style`     | nselect (leer, `normal`, `italic`, `oblique`, `initial`, `inherit`)                   | -        | Schriftstil                                                                    |
| `font-variant`   | nselect (leer, `normal`, `small-caps`, `initial`, `inherit`)                          | -        | Schriftvariante                                                                |
| `font-weight`    | auto (`normal`, `bold`, `bolder`, `lighter`, `initial`, `inherit`)                    | -        | Schriftstärke, auch als Zahl (100-900) eingebbar                               |
| `font-size`      | auto (`medium`, `xx-small` bis `xx-large`, `smaller`, `larger`, `initial`, `inherit`) | -        | Schriftgröße. Gilt, wenn `headerSize`, `valueSize` oder `footerSize` leer sind |
| `line-height`    | text                                                                                  | -        | Zeilenhöhe                                                                     |
| `letter-spacing` | text                                                                                  | -        | Buchstabenabstand                                                              |
| `word-spacing`   | text                                                                                  | -        | Wortabstand                                                                    |

### CSS Hintergrund

| Eigenschaft             | Typ                                                                                 | Standard | Beschreibung                                              |
| ----------------------- | ----------------------------------------------------------------------------------- | -------- | --------------------------------------------------------- |
| `background`            | text                                                                                | -        | Hintergrund als CSS-Kurzform                              |
| `background-color`      | color                                                                               | -        | Hintergrundfarbe                                          |
| `background-image`      | text                                                                                | -        | Hintergrundbild (URL)                                     |
| `background-repeat`     | nselect (leer, `repeat`, `repeat-x`, `repeat-y`, `no-repeat`, `initial`, `inherit`) | -        | Wiederholung des Hintergrundbilds                         |
| `background-attachment` | nselect (leer, `scroll`, `fixed`, `local`, `initial`, `inherit`)                    | -        | Scroll-Verhalten                                          |
| `background-position`   | text                                                                                | -        | Position des Hintergrundbilds                             |
| `background-size`       | text                                                                                | -        | Größe des Hintergrundbilds (auto, cover, contain, custom) |
| `background-clip`       | nselect (leer, `border-box`, `padding-box`, `content-box`, `initial`, `inherit`)    | -        | Malbereich des Hintergrunds                               |
| `background-origin`     | nselect (leer, `padding-box`, `border-box`, `content-box`, `initial`, `inherit`)    | -        | Bezugsbereich des Hintergrundbilds                        |

### CSS Ränder

| Eigenschaft     | Typ                                                                                                   | Standard | Beschreibung                                                 |
| --------------- | ----------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------ |
| `border-width`  | text                                                                                                  | -        | Rahmenbreite (top, right, bottom, left)                      |
| `border-style`  | nselect (leer, `dotted`, `dashed`, `solid`, `double`, `groove`, `ridge`, `inset`, `outset`, `hidden`) | -        | Rahmenstil                                                   |
| `border-color`  | color                                                                                                 | -        | Rahmenfarbe                                                  |
| `border-radius` | text                                                                                                  | -        | Eckenradius (top-left, top-right, bottom-right, bottom-left) |

### CSS Schatten und Abstand

| Eigenschaft      | Typ  | Standard | Beschreibung                            |
| ---------------- | ---- | -------- | --------------------------------------- |
| `padding`        | text | -        | Innenabstand (top, right, bottom, left) |
| `padding-left`   | text | -        | Innenabstand links                      |
| `padding-top`    | text | -        | Innenabstand oben                       |
| `padding-right`  | text | -        | Innenabstand rechts                     |
| `padding-bottom` | text | -        | Innenabstand unten                      |
| `box-shadow`     | text | -        | Schatten um das Element                 |
| `margin-left`    | text | -        | Außenabstand links                      |
| `margin-top`     | text | -        | Außenabstand oben                       |
| `margin-right`   | text | -        | Außenabstand rechts                     |
| `margin-bottom`  | text | -        | Außenabstand unten                      |

### Zeige letzte Änderung

Die Anzeige erscheint nur mit einer ID in `lc-oid`. vis-2 setzt sie absolut links oder rechts neben das Widget.

| Eigenschaft                      | Typ                                 | Standard      | Beschreibung                                                                 |
| -------------------------------- | ----------------------------------- | ------------- | ---------------------------------------------------------------------------- |
| Objekt ID `lc-oid`               | id                                  | -             | OID des Zustands, dessen letzte Änderung angezeigt werden soll               |
| Typ `lc-type`                    | select (`last-change`, `timestamp`) | `last-change` | Zeigt `lc` oder `ts` des Zustands                                            |
| Intervall `lc-is-interval`       | checkbox                            | true          | Zeigt die vergangene Zeit statt des Datums                                   |
| Benutze Moment.js `lc-is-moment` | checkbox                            | false         | Formuliert die vergangene Zeit mit Moment.js. Wirkt nur mit `lc-is-interval` |
| Zeitformat `lc-format`           | auto (Datumsformate)                | -             | Formatierung von Datum und Uhrzeit. Leer: Datumsformat des Systems           |
| Position vert `lc-position-vert` | select (`top`, `middle`, `bottom`)  | `top`         | Vertikale Position                                                           |
| Position horz `lc-position-horz` | select (`left`, `right`)            | `right`       | Seite neben dem Widget                                                       |
| Offset y `lc-offset-vert`        | slider (-120 bis 120)               | 0             | Vertikaler Versatz in px                                                     |
| Offset x `lc-offset-horz`        | slider (-120 bis 120)               | 0             | Horizontaler Versatz in px                                                   |
| font-size `lc-font-size`         | auto (CSS-Schriftgrößen)            | `12px`        | Schriftgröße                                                                 |
| font-family `lc-font-family`     | auto (verfügbare Schriften)         | -             | Schriftart. Leer: Tahoma                                                     |
| font-style `lc-font-style`       | auto (CSS-Schriftstile)             | -             | Schriftstil                                                                  |
| background `lc-bkg-color`        | color                               | -             | Hintergrundfarbe. Leer: halbtransparentes Grau                               |
| color `lc-color`                 | color                               | -             | Textfarbe                                                                    |
| border-width `lc-border-width`   | text                                | 0             | Rahmenbreite                                                                 |
| border-style `lc-border-style`   | auto (CSS-Rahmenstile)              | -             | Rahmenstil                                                                   |
| border-color `lc-border-color`   | color                               | -             | Rahmenfarbe                                                                  |
| border-radius `lc-border-radius` | slider (0 bis 20)                   | 10            | Radius der Ecken an der vom Widget abgewandten Seite                         |
| padding `lc-padding`             | slider (0 bis 20)                   | 3             | Innenabstand in px                                                           |
| zindex `lc-zindex`               | slider (-10 bis 20)                 | 0             | Stapelreihenfolge                                                            |

### Signalbilder

Ein Widget zeigt bis zu sechs Signale. `{i}` steht für die Signalnummer 0 bis 5; ab Signal 3 zeigt das Panel bei den Feldern mit „[i]“ den Schlüssel statt des Labels. Ein Signal erscheint nur mit einer ID in `signals-oid-{i}`. Zur Laufzeit erscheint es, wenn seine Bedingung zutrifft, im Editor immer, außer `signals-hide-edit-{i}` ist aktiv.

| Eigenschaft                                           | Typ                            | Standard | Beschreibung                                                                                        |
| ----------------------------------------------------- | ------------------------------ | -------- | --------------------------------------------------------------------------------------------------- |
| Anzahl der Signale `signals-count`                    | select (`0` bis `6`)           | `0`      | Blendet die Felder der Signale ein                                                                  |
| Objekt ID [i] `signals-oid-{i}`                       | id                             | -        | State, dessen Wert die Bedingung prüft                                                              |
| Bedingung [i] `signals-cond-{i}`                      | select (wie `visibility-cond`) | `==`     | Vergleich des State-Werts                                                                           |
| Wert für die Bedingung [i] `signals-val-{i}`          | text                           | `true`   | Vergleichswert                                                                                      |
| Bild [i] `signals-icon-{i}`                           | image                          | -        | Signalbild. Ausgeblendet, wenn `signals-smallIcon-{i}` gesetzt ist                                  |
| Kleines Symbol `signals-smallIcon-{i}`                | icon64                         | -        | Signal-Icon. Ausgeblendet, wenn `signals-icon-{i}` gesetzt ist                                      |
| Farbe `signals-color-{i}`                             | color                          | -        | Farbe von kleinem Symbol und Text. Nur sichtbar mit `signals-smallIcon-{i}` oder `signals-text-{i}` |
| Bildgröße in px [i] `signals-icon-size-{i}`           | slider (1 bis 120)             | 0        | Breite des Bilds in px. `0`: 32 px                                                                  |
| CSS Bildstil [i] `signals-icon-style-{i}`             | text                           | -        | CSS-Text für Bild und Text des Signals                                                              |
| Text oder Vorlage `signals-text-{i}`                  | text                           | -        | Text unter dem Bild. `%s` setzt den aktuellen State-Wert ein                                        |
| CSS Textstil [i] `signals-text-style-{i}`             | text                           | -        | CSS-Text für den Text                                                                               |
| Klassen [i] `signals-text-class-{i}`                  | text                           | -        | CSS-Klassen. Das React-Widget wertet das Feld nicht aus                                             |
| Blinken [i] `signals-blink-{i}`                       | checkbox                       | false    | Lässt das Signal blinken                                                                            |
| Horizontale [i] `signals-horz-{i}`                    | slider (-20 bis 120)           | 0        | Linker Abstand in Prozent des Widgets                                                               |
| Vertikale [i] `signals-vert-{i}`                      | slider (-20 bis 120)           | 0        | Oberer Abstand in Prozent des Widgets                                                               |
| Nicht bei Editieren zeigen[i] `signals-hide-edit-{i}` | checkbox                       | false    | Blendet das Signal im Editor aus                                                                    |

## Common Einstellungen (alle Widgets)

Diese Einstellungen stehen in der Gruppe **Allgemein** jedes Widgets der Sammlung. Acht davon bilden den [Widget-Rahmen](#widget-rahmen): Für sie setzt das Theme-Studio Rahmenvorgaben für alle Widgets. Das ECharts-Widget blendet `icon`, `iconSmall`, `iconSize`, `enableIconColorMask`, `iconColor`, `iconXOffset`, `iconYOffset`, `noHeaderIcon` und `valueSize` aus, weil sie dort nicht wirken; gespeicherte Werte bleiben erhalten.

### Widget-Rahmen

Acht Common-Einstellungen bilden den Widget-Rahmen: Kein Header `noHeader`, Kein Headericon `noHeaderIcon`, Kein Footer `noFooter`, Ohne Rand `noCard`, Outlined `outlined`, Outlined Rahmen `outlinedFrame`, Padding `basePadding` und Elevation `baseElevation`. Sie haben keinen festen Standard: Ein Widget ohne eigenen Wert **erbt** die Rahmenvorgabe aus dem [Theme-Studio](De-Theme-Studio.md#sektion-widget-rahmen), ohne sie den eingebauten Standard (`basePadding` `1`, `baseElevation` `4`, alle übrigen `false`). Der eingebaute Standard ist das Aussehen der Widgets ohne Theme-Studio.

- **An/Aus-Einstellungen** zeigen eine Auswahl. **Wie Theme (an)** oder **Wie Theme (aus)** heißt: Das Widget erbt; die Klammer nennt den geerbten Wert. **An** speichert `true`, **Aus** speichert `false`, auch wenn das dem geerbten Wert entspricht, sodass eine spätere Änderung des Themes dieses Widget nicht mehr mitnimmt. „Wie Theme“ entfernt den eigenen Wert.
- **Padding und Elevation** zeigen Slider und Zahlenfeld. Solange das Widget erbt, steht der abgeblendete Slider auf dem geerbten Wert, das Zahlenfeld ist leer, und die Zeile darunter sagt **erbt · Theme: n** (Rahmenvorgabe) oder **erbt · Standard: n** (keine Rahmenvorgabe). Den Slider bewegen oder eine Zahl tippen speichert einen eigenen Wert, **×** entfernt ihn wieder. Ein geleertes Zahlenfeld speichert nichts.
- **Mehrere Widgets:** Bei mehreren ausgewählten Widgets zeigt eine Einstellung **Gemischt**, wo sie sich unterscheiden, auch erbend gegenüber eigenem Wert. Eine Wahl gilt für jedes ausgewählte Widget: „Wie Theme“ und × entfernen den eigenen Wert bei allen.
- **Bestehende Widgets:** Ein Widget, das vor den Rahmenvorgaben aus der Palette abgelegt wurde, hat die damaligen Standardwerte gespeichert und behält sie, es sieht also unverändert aus. Damit solche Widgets dem Theme-Studio folgen, wähle sie aus, gern mehrere auf einmal, und stelle jede der acht Einstellungen auf „Wie Theme“ oder leere sie mit ×. Neu abgelegte Widgets speichern keine der acht Einstellungen und erben von Anfang an.
- **Felder, die sich ausblenden:** Die Felder der Kopfzeile (Kein Headericon, Headertext, Headertextgröße) und der Fußzeile (Footertext, Footertextgröße) verschwinden, solange Kopf- oder Fußzeile aus sind, durch eigenen Wert oder geerbt. Ändert sich die Rahmenvorgabe bei offenem Panel, ziehen sie beim nächsten Neuzeichnen des Panels nach, etwa wenn du ein Widget auswählst.
- **KI:** Laut seinem Leitfaden setzt der Assistent diese Einstellungen an einem Widget nur, wenn du sie für dieses Widget verlangst; ein Widget, das er ohne sie einfügt, erbt ebenso. Die Rahmenvorgaben kann er setzen, siehe [Theme per KI](De-AI-Assistant.md#theme-per-ki).

### Icon

Diese Felder betreffen das Eck-Icon oben rechts in der Inhaltsfläche des Rahmens. Es zeigt das Icon des aktiven Zustands, sonst das Basis-Icon. Das Gauge-Widget ersetzt es durch das Icon der aktiven Highlight-Zone. Das ECharts-Widget und der Ansichtsrahmen des Dialog-Widgets haben keines.

| Feldname                                   | Typ            | Standard | Beschreibung                                                                                                                                                                                                         |
| ------------------------------------------ | -------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Icon `icon`                                | image          | -        | Bilddatei, hat Vorrang vor `iconSmall`. Die Wahl der Haupt-OID überschreibt das Feld mit `common.icon` des Objekts oder seines nächsten Elternobjekts, ohne Treffer mit `null`. Das Leeren der Haupt-OID entfernt es |
| Kleines Icon `iconSmall`                   | icon64         | -        | SVG aus dem Icon-Wähler, als Base64-Wert gespeichert. Gilt, wenn `icon` leer ist                                                                                                                                     |
| Icongröße `iconSize`                       | slider (1-500) | -        | Höhe in Prozent von 24 px, ohne Wert 24 px. Ausgeblendet bei `noIcon` (State, Input)                                                                                                                                 |
| Farbmaske aktivieren `enableIconColorMask` | checkbox       | false    | Färbt auch ein URL-Icon mit `iconColor`                                                                                                                                                                              |
| Iconfarbe `iconColor`                      | color          | -        | Nur Vollfarbe. Ohne Wert die Primärfarbe des Themes. Färbt Base64-Icons immer, URL-Icons nur mit `enableIconColorMask`                                                                                               |
| Icon X Offset `iconXOffset`                | text           | 0px      | Horizontaler Versatz als CSS-Länge, positiv nach rechts. Ausgeblendet bei `noIcon` (State, Input)                                                                                                                    |
| Icon Y Offset `iconYOffset`                | text           | 0px      | Vertikaler Versatz als CSS-Länge, positiv nach oben. Ausgeblendet bei `noIcon` (State, Input)                                                                                                                        |

### Header

Kopf- und Fußzeile erscheinen nur, solange die Haupt-OID einen gültigen Typ hat, sonst zeigt der Rahmen stattdessen einen Hinweis. Beide nehmen immer die Basis-Textfarbe `textColor`, keine Farbe aus einer Zustandszeile.

| Feldname                       | Typ                         | Standard | Beschreibung                                                                                                                                                                 |
| ------------------------------ | --------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kein Header `noHeader`         | select (Wie Theme, An, Aus) | -        | Blendet die Kopfzeile aus. Das Eck-Icon bleibt. Erbt ohne eigenen Wert, siehe [Widget-Rahmen](#widget-rahmen) (Standard `false`)                                             |
| Kein Headericon `noHeaderIcon` | select (Wie Theme, An, Aus) | -        | Blendet das Eck-Icon aus. Ausgeblendet bei `noHeader`, ein gespeicherter Wert wirkt weiter. Erbt ohne eigenen Wert, siehe [Widget-Rahmen](#widget-rahmen) (Standard `false`) |
| Headertext `header`            | html                        | -        | Text der Kopfzeile, HTML erlaubt, Zeilenumbrüche entfallen. Ohne Text der Name des Objekts. Ausgeblendet bei `noHeader`                                                      |
| Headertextgröße `headerSize`   | slider (0-500)              | -        | `100` entspricht 0,875 rem. Ohne Wert `font-size` aus [CSS Font & Text](#css-font--text), sonst die Schrift des Themes. Ausgeblendet bei `noHeader`                          |

### Wert

Der angezeigte Text ist der Alias der aktiven Zustandszeile, sonst ihr Wert, sonst der aktuelle Wert der OID mit Einheit. Alias und Wert gibt es nur je Zustandszeile, siehe [Value-spezifische Einstellungen](#value-spezifische-einstellungen).

| Feldname                  | Typ            | Standard | Beschreibung                                                                                                           |
| ------------------------- | -------------- | -------- | ---------------------------------------------------------------------------------------------------------------------- |
| Werttextgröße `valueSize` | slider (0-500) | -        | `100` entspricht 0,875 rem. Ohne Wert `font-size` aus [CSS Font & Text](#css-font--text), sonst die Schrift des Themes |

### Footer

| Feldname                     | Typ                         | Standard | Beschreibung                                                                                                                                        |
| ---------------------------- | --------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kein Footer `noFooter`       | select (Wie Theme, An, Aus) | -        | Blendet die Fußzeile aus. Erbt ohne eigenen Wert, siehe [Widget-Rahmen](#widget-rahmen) (Standard `false`)                                          |
| Footertext `footer`          | html                        | -        | Text der Fußzeile, HTML erlaubt, Zeilenumbrüche entfallen. Ohne Text der angezeigte Text aus [Wert](#wert). Ausgeblendet bei `noFooter`             |
| Footertextgröße `footerSize` | slider (0-500)              | -        | `100` entspricht 0,875 rem. Ohne Wert `font-size` aus [CSS Font & Text](#css-font--text), sonst die Schrift des Themes. Ausgeblendet bei `noFooter` |

### Ausprägungen

Das Widget besteht aus der Rahmenfläche und der Inhaltsfläche darin.

| Feldname                        | Typ                         | Standard | Beschreibung                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------- | --------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ohne Rand `noCard`              | select (Wie Theme, An, Aus) | -        | Die Rahmenfläche füllt das Widget ohne den umlaufenden Abstand von 4 px. Rahmenfläche und Inhaltsfläche sind ohne `frameBackground` und `background` transparent, ihre Farbfelder zeigen dann das Kästchenmuster. Ein in ein anderes Widget eingebettetes Widget zeichnet ebenso, seine Farbfelder zeigen aber die Widget-Fläche des Themes. Erbt ohne eigenen Wert, siehe [Widget-Rahmen](#widget-rahmen) (Standard `false`) |
| Ecken `squaredCorner`           | checkbox                    | false    | Eckige Ecken statt abgerundeter für beide Flächen, auch gegen den Eckradius aus dem Theme-Studio; Inhalt, Kopf- und Fußzeile rücken dann nicht ein                                                                                                                                                                                                                                                                            |
| Textfarbe `textColor`           | color                       | -        | Textfarbe (Gradient möglich). Ohne Wert `color` aus [CSS Font & Text](#css-font--text), sonst die Textfarbe des Themes                                                                                                                                                                                                                                                                                                        |
| Outlined `outlined`             | select (Wie Theme, An, Aus) | -        | Inhaltsfläche mit Linie statt Schatten, `baseElevation` wirkt dann nicht. Erbt ohne eigenen Wert, siehe [Widget-Rahmen](#widget-rahmen) (Standard `false`)                                                                                                                                                                                                                                                                    |
| Outlined Rahmen `outlinedFrame` | select (Wie Theme, An, Aus) | -        | Rahmenfläche mit Linie statt Schatten. Erbt ohne eigenen Wert, siehe [Widget-Rahmen](#widget-rahmen) (Standard `false`)                                                                                                                                                                                                                                                                                                       |
| Padding `basePadding`           | slider (0-10, Schritt 0.1)  | -        | Abstand zwischen Rahmen- und Inhaltsfläche in MUI-Spacing-Einheiten. Bei `0` ist die Inhaltsfläche eckig, auch gegen den Eckradius aus dem Theme-Studio; ihr Inhalt hält dann den Eckeneinzug der Rahmenfläche. Erbt ohne eigenen Wert, siehe [Widget-Rahmen](#widget-rahmen) (Standard `1`)                                                                                                                                  |
| Elevation `baseElevation`       | slider (0-24)               | -        | MUI-Elevation der Inhaltsfläche. Erbt ohne eigenen Wert, siehe [Widget-Rahmen](#widget-rahmen) (Standard `4`)                                                                                                                                                                                                                                                                                                                 |

Mit einem Eckradius aus dem Theme-Studio rücken Inhalt, Kopf- und Fußzeile und das Eck-Icon um den [Eckeneinzug](De-Theme-Studio.md#eckeneinzug) von den Ecken ab. Eine Fläche, die nichts zeichnet (keine Farbe, kein Schatten, keine Linie), ist dann nicht abgerundet, sobald ihre Ecken über den Radius des vis-2-Themes gehen, und behält ihre ganze Fläche, etwa die Rahmenfläche bei `noCard` ohne `frameBackground`. Zeichnet auch die Inhaltsfläche nichts (ohne `background`, `baseElevation` `0`, nicht `outlined`), steht das Widget eckig und ohne Einzug auf deinem Hintergrund.

### Geometrie

Das Panel bietet immer nur eine Form an: Ist eine aktiv, blendet es die beiden anderen aus. Die Formen betreffen die Inhaltsfläche.

| Feldname          | Typ      | Standard | Beschreibung                                                           |
| ----------------- | -------- | -------- | ---------------------------------------------------------------------- |
| Quadrat `square`  | checkbox | false    | Quadratisch, Kantenlänge ist die kürzere Seite des verfügbaren Platzes |
| Ellipse `ellipse` | checkbox | false    | Volle Größe mit `border-radius: 50%`                                   |
| Kreis `circle`    | checkbox | -        | Quadratisch wie `square`, mit `border-radius: 50%`                     |

### Hintergrund

| Feldname                 | Typ   | Standard | Beschreibung                                                                                                 |
| ------------------------ | ----- | -------- | ------------------------------------------------------------------------------------------------------------ |
| Hintergrund `background` | color | -        | Farbe der Inhaltsfläche (Gradient möglich). Ohne Wert die Widget-Fläche des Themes, bei `noCard` transparent |

### Rahmenhintergrund

| Feldname                            | Typ   | Standard | Beschreibung                                                                                                |
| ----------------------------------- | ----- | -------- | ----------------------------------------------------------------------------------------------------------- |
| Rahmenhintergrund `frameBackground` | color | -        | Farbe der Rahmenfläche (Gradient möglich). Ohne Wert die Widget-Fläche des Themes, bei `noCard` transparent |

### Wert schreiben

Diese Einstellungen steuern, wie Wertänderungen an die OID geschrieben werden. Sie stehen in der Widget-Gruppe der Widgets, die Werte schreiben (State, Switch, Slider, Input, Select, RadioGroup, Checkbox, ButtonGroup, Light). Im aktiven Taster-Modus des State-Widgets sind sie ausgeblendet.

| Feldname                            | Typ              | Standard | Beschreibung                                                              |
| ----------------------------------- | ---------------- | -------- | ------------------------------------------------------------------------- |
| Intervall `sampleInterval`          | checkbox         | false    | Intervall-Modus statt Verzögerung                                         |
| Intervallwert `sampleIntervalValue` | number (0-10000) | 200      | Intervall in Millisekunden. Nur sichtbar bei aktivem `sampleInterval`     |
| Verzögerung `delay`                 | number (0-10000) | 300      | Verzögerung in Millisekunden. Nur sichtbar bei inaktivem `sampleInterval` |

- **Verzögerung (delay)**: Wartet nach der letzten Änderung die angegebene Zeit, dann schreibt das Widget den letzten Wert. Jede neue Änderung setzt den Timer zurück. So schreibt etwa ein bewegter Slider erst, wenn er ruht.
- **Intervall (sampleInterval)**: Die erste Änderung startet das Intervall, an seinem Ende schreibt das Widget den letzten Wert. Das wiederholt sich, solange Änderungen eintreffen. Nützlich für Rückmeldung während der Bedienung, etwa beim Bewegen eines Sliders.
- **Werte**: `0` schreibt ohne Wartezeit. Ein leeres oder nicht numerisches Feld gilt als sein Standard.
- **Anzeige**: Das Widget zeigt den neuen Wert sofort, schon vor dem Schreiben.
- **Kein Schreiben**: Eine OID mit `write: false` bekommt keinen Wert, ebenso wenig ein Wert, der sich nicht in den Typ der OID wandeln lässt.
- **Echo**: Nach einer Änderung im Widget zählt eine Änderung der OID für `delay` + 1500 ms nicht als Änderung von außen. `delay` zählt hier auch im Intervall-Modus; `0` zählt als 300.
- **Widget entfernt**: Wird das Widget entfernt, etwa durch einen Ansichtswechsel, sendet es einen noch wartenden Wert sofort. Eine geänderte OID oder Wartezeit verwirft ihn.

**Empfehlung:** Für die meisten Anwendungsfälle reicht die Verzögerung, sie schreibt seltener. Das Intervall lohnt sich nur, wenn Aktualisierungen während der Bedienung nötig sind.

### Value-spezifische Einstellungen

Im Zustandseditor, der Gruppe **Werte**, überschreibt jede Zustandszeile Common-Felder mit ihrer Feldnummer als Suffix `{n}`. Die Widgets mit Zustandszeilen nennen ihre Besonderheiten auf der eigenen Seite.

| Feldname                                                                                                                           | Typ           | Standard | Beschreibung                                                                                                            |
| ---------------------------------------------------------------------------------------------------------------------------------- | ------------- | -------- | ----------------------------------------------------------------------------------------------------------------------- |
| Alias `alias{n}`                                                                                                                   | html          | -        | Angezeigter Text der Zeile, HTML erlaubt. Leer oder nur Leerzeichen: der Wert                                           |
| Wert `value{n}`                                                                                                                    | text          | -        | Wert des Zustands. Eine Zeile ohne Wert zählt zur Laufzeit nicht. Ausgeblendet bei einer Haupt-OID vom Typ boolean      |
| Icon-Felder `icon{n}`, `iconSmall{n}`, `iconSize{n}`, `enableIconColorMask{n}`, `iconColor{n}`, `iconXOffset{n}`, `iconYOffset{n}` | wie Basisfeld | -        | Icon der Zeile. `enableIconColorMask{n}` ist nur nutzbar mit gesetzter Iconfarbe, aktiver Basis-Farbmaske oder URL-Icon |
| Text-Felder `header{n}`, `headerSize{n}`, `valueSize{n}`, `footer{n}`, `footerSize{n}`                                             | wie Basisfeld | -        | Texte und Größen der Zeile. Felder zu Kopf- und Fußzeile: ausgeblendet bei `noHeader` beziehungsweise `noFooter`        |
| Farb-Felder `textColor{n}`, `background{n}`, `frameBackground{n}`                                                                  | wie Basisfeld | -        | Farben der Zeile (Gradient möglich). Ohne Wert zeigt das Farbfeld die geerbte Farbe des Basisfelds                      |

Slider und ButtonGroup haben zusätzlich die Gruppe **Aktiv** mit denselben Feldern und dem Suffix `Active`; ButtonGroup ohne `aliasActive`, beide ohne `valueActive`. Eine Zustandszeile ist aktiv, wenn ihr Wert dem aktuellen Wert der OID entspricht. Der Rahmen nimmt die Felder der Gruppe **Aktiv** auch, solange keine Zeile aktiv ist.

**Reihenfolge:** `xActive`, dann `x{n}` des aktiven Zustands, dann das Basisfeld `x`, dann vis-2 CSS oder Theme, soweit das Feld es nennt. Der Slider setzt bei seinen Marken die Marker-Felder vor das Basisfeld.

**Ausnahmen:**

- **Eck-Icon**: Größe, Versatz und Farbmaske nimmt es nur aus den Basisfeldern. Umgekehrt fallen die Icons im Inhalt für `iconXOffset{n}`, `iconYOffset{n}` und `enableIconColorMask{n}` nicht auf das Basisfeld zurück, damit eine Einstellung der Ecke den Inhalt nicht verschiebt. Für `iconSize{n}` gilt das ebenso, außer die Widget-Seite nennt es anders.
- **Kopf- und Fußzeile**: Ihre Textfarbe kommt nur aus `textColor`, nicht aus `textColor{n}` oder `textColorActive`.
- **Alias und Wert**: Sie haben kein Basisfeld.
- **Schalter**: `noHeader`, `noHeaderIcon`, `noFooter`, `noCard`, `squaredCorner`, `outlined`, `outlinedFrame`, `basePadding`, `baseElevation`, `square`, `ellipse` und `circle` gibt es nicht je Zeile.

### Gradient-Syntax

Felder mit der Kennzeichnung "(Gradient möglich)" unterstützen CSS-Gradienten zusätzlich zu einfachen Farben.

#### Linear-Gradienten

Syntax: `linear-gradient(Richtung, Farbe1, Farbe2, ...)`

**Beispiele:**

```css
/* Horizontal von links nach rechts */
linear-gradient(90deg, #ff0000, #0000ff)

/* Vertikal von oben nach unten */
linear-gradient(180deg, #00ff00, #ffff00)

/* Diagonal */
linear-gradient(45deg, #ff00ff, #00ffff)

/* Mehrere Farbstopps */
linear-gradient(90deg, #ff0000 0%, #00ff00 50%, #0000ff 100%)
```

#### Radial-Gradienten

Syntax: `radial-gradient(circle, Farbe1, Farbe2, ...)`

**Hinweis:** Der Farbwähler erzeugt nur kreisförmige Radial-Gradienten und schreibt beim Ändern immer `radial-gradient(circle, ...)`. `ellipse` oder eine Position (`at ...`) lassen sich nur als Text eingeben und gehen beim nächsten Ändern im Farbwähler verloren.

**Beispiele:**

```css
/* Kreisförmig */
radial-gradient(circle, #ff0000, #0000ff)

/* Mit Position */
radial-gradient(circle at center, #ff00ff, #00ffff)
```

#### Anwendbare Felder

Folgende Felder unterstützen Gradienten:

- **Common Einstellungen**: `background`, `frameBackground`, `textColor`, auch mit Suffix `{n}` oder `Active`; `iconColor` nimmt nur Vollfarben
- **Slider Widget**: `sliderColor`, `thumbColor`, `thumbBorderColor`, `trackBackgroundColor`, `trackBorderColor`, `railBackgroundColor`, `railBorderColor`, `markBackgroundColor`, `markerTextColor`

**Hinweis:** Diese Felder öffnen den Farbwähler mit der Umschaltung Solid/Gradient. Im Textfeld gilt jede CSS-Farbe, die der Browser annimmt, sowie `linear-gradient(...)` und `radial-gradient(...)`. `conic-gradient(...)` und `repeating-...-gradient(...)` gelten als ungültig; eine ungültige Eingabe wird markiert und nicht gespeichert. Ein geleertes Feld erbt wieder. Wo sich nur eine Vollfarbe zeichnen lässt, etwa bei Linien und Schatten, gilt die Farbe in der Mitte des Gradienten.

## Widget-Übersicht

Die Widget Collection umfasst folgende Widgets:

- [State Widget](De-State-Widget.md) - Anzeige und Steuerung von Zuständen (boolean, number, string, mixed)
- [Switch Widget](De-Switch-Widget.md) - Schalter für boolesche Werte
- [Checkbox Widget](De-Checkbox-Widget.md) - Checkbox für boolesche Werte
- [Slider Widget](De-Slider-Widget.md) - Schieberegler für numerische Werte
- [Input Widget](De-Input-Widget.md) - Text-/Zahl-Eingabe für string, number und mixed
- [ButtonGroup Widget](De-ButtonGroup-Widget.md) - Button-Gruppe für verschiedene Datentypen
- [Select Widget](De-Select-Widget.md) - Dropdown-Auswahl für verschiedene Datentypen
- [RadioGroup Widget](De-RadioGroup-Widget.md) - Radio-Gruppe für verschiedene Datentypen
- [Dialog Widget](De-Dialog-Widget.md) - Dialog zur Anzeige von Views
- [Gauge Widget](De-Gauge-Widget.md) - Gauge zur Anzeige numerischer Werte (Linear/Radial)
- [Light Widget](De-Light-Widget.md) - Lichtsteuerung mit Farbauswahl
- [JSON Table Widget](De-JsonTable-Widget.md) - Tabellen-Widget für JSON-Daten mit Sortierung, Filterung und Seitenumbruch
- [ECharts Widget](De-Echarts-Widget.md) - Diagramme (Linie, Balken, Punktwolke, Torte) mit vollem Konfigurator — History-Adapter oder JSON-Datenpunkt
- [ECharts JSON-Formate](De-Echarts-JSON-Formate.md) - Die JSON-Payload-Formate des ECharts-Widgets mit Beispielen
- [Heizungs-Widgets](De-Heating-Overview.md) - Überblick über die sieben Heizungs-Widgets: welches wofür, für welche Geräte (Homematic IP und andere Technik), Schnellstart
- [Raumthermostat](De-Heating-Thermostat-Widget.md) - Heizung eines Raums: Sollwert mit Ring, Messwerte, Betriebsart und Boost; Palettengruppe „Widget-Sammlung · Heizung“
- [Raumübersicht](De-Heating-Room-Overview-Widget.md) - Alle Heizzonen eines Hauses als Karten mit Status, Ist und Sollwert; Listen-Editor mit Mehrfach-Pick; Palettengruppe „Widget-Sammlung · Heizung“
- [Fußbodenheizung](De-Heating-Floor-Widget.md) - Verteiler mit seinen Heizkreisen und den Heizzonen, die sie heizen; Kreisliste mit Zonenwahl; Palettengruppe „Widget-Sammlung · Heizung“
- [Servicemeldungen](De-Heating-Service-Messages-Widget.md) - Aktive Meldungen vieler Geräte in einer Liste, Störungen zuerst; Listen-Editor, optional Servicemeldungen der Homematic-Zentrale; Palettengruppe „Widget-Sammlung · Heizung“
- [Gerätestatus](De-Heating-Device-Status-Widget.md) - Ein Gerät mit Meldungen und Zustand: Funk, Batterie, Konfiguration, Ventile; Palettengruppe „Widget-Sammlung · Heizung“
- [Boost und Urlaub](De-Heating-Boost-Holiday-Widget.md) - Boost starten und Urlaub planen für eine Heizzone; Palettengruppe „Widget-Sammlung · Heizung“
- [Verlauf](De-Heating-History-Widget.md) - Ist, Soll und Ventil einer Heizzone heute und über 7 Tage aus der Aufzeichnung; Palettengruppe „Widget-Sammlung · Heizung“
- [Zeit-&-Datum-Widgets](De-DateTime-Overview.md) - Überblick über die acht Zeit-&-Datum-Widgets: welches wofür, was es braucht, Schnellstart
- [Uhr und Tagesblick](De-DateTime-Day-View-Widget.md) - Uhrzeit, Datum und Sonne, auf Wunsch mit Terminen und Feiertag; Palettengruppe „Widget-Sammlung · Zeit & Datum“
- [Tagesring](De-DateTime-Day-Ring-Widget.md) - der Tag als 24-Stunden-Ring mit Tag, Nacht und Terminen oder als analoges Zifferblatt; Palettengruppe „Widget-Sammlung · Zeit & Datum“
- [Zeitpunkte](De-DateTime-Points-Widget.md) - wie lange etwas noch dauert oder her ist: Abfuhr, Restzeit eines Geräts, seit wann ein Fenster offen ist; Palettengruppe „Widget-Sammlung · Zeit & Datum“
- [Weltzeit](De-DateTime-World-Clock-Widget.md) - die Uhrzeit an mehreren Orten der Welt, mit Zeitunterschied und Tag und Nacht; Palettengruppe „Widget-Sammlung · Zeit & Datum“
- [Wecker](De-DateTime-Alarm-Widget.md) - stellt eine Weckzeit mit Wochentagen ein und schaltet sie ein oder aus; auslösen muss ein Skript; Palettengruppe „Widget-Sammlung · Zeit & Datum“
- [Zeitraum](De-DateTime-Period-Widget.md) - ein Zeitraum von–bis als Tage, Uhrzeiten oder Zeitpunkte, zum Stellen am Widget, mit Lage und Schalter; Palettengruppe „Widget-Sammlung · Zeit & Datum“
- [Kalender](De-DateTime-Calendar-Widget.md) - ein Monat mit Terminen und Feiertagen; ein Tipp zeigt einen Tag und kann ihn als Datum speichern; Palettengruppe „Widget-Sammlung · Zeit & Datum“
- [Sonne & Mond](De-DateTime-Sun-Moon-Widget.md) - der Mond als Bild mit Phase, Auf- und Untergang, sein Zyklus mit den nächsten Hauptphasen oder die Sonne über deinem Haus; Palettengruppe „Widget-Sammlung · Zeit & Datum“
- [Adapter und Formate](De-DateTime-Adapters.md) - welcher Adapter zu welchem Zeit-&-Datum-Widget passt und welche Form du einstellst
- [Haus-Widgets](De-House-Widgets.md) - Überblick über die sieben Haus-Widgets: welches wofür, was du wissen musst, Schnellstart
- [Haus einrichten](De-House-Setup.md) - Das Fenster, in dem du Lampen, Fenster, Rauchmelder, Schlösser, Temperaturen und Gartengeräte einmal für alle einträgst
- [Haus](De-House-Overview-Widget.md) - das Haus als Zeichnung: was offen, an oder nicht abgeschlossen ist, mit „Alles aus“; Palettengruppe „Widget-Sammlung · Haus“
- [Raum](De-House-Room-Widget.md) - ein Raum als sein Fenster, mit Temperatur und einem Schalter für alle Lampen; Palettengruppe „Widget-Sammlung · Haus“
- [Haustür](De-House-Front-Door-Widget.md) - beim Gehen: kann ich gehen, und was fehlt noch; schaltet das Licht aus und schließt ab; Palettengruppe „Widget-Sammlung · Haus“
- [Gute Nacht](De-House-Good-Night-Widget.md) - vor dem Schlafen: ein Mond, der voller wird, je weniger offen ist; Palettengruppe „Widget-Sammlung · Haus“
- [Lichtspur](De-House-Light-Trace-Widget.md) - wann in den letzten 24 Stunden Licht an, ein Fenster offen und die Haustür aufgeschlossen war; Palettengruppe „Widget-Sammlung · Haus“
- [Noch offen](De-House-Open-Items-Widget.md) - eine Liste dessen, was offen oder an ist, und seit wann; Palettengruppe „Widget-Sammlung · Haus“
- [Garten](De-House-Garden-Widget.md) - Beete gießen, Mähroboter losschicken, Bodenfeuchte und Regentonne sehen, mit einer Übersicht der Garten-Adapter; Palettengruppe „Widget-Sammlung · Haus“
- [Theme-Studio](De-Theme-Studio.md) - Collection-weiter Theme-Editor (Farben, Schrift, Form) für alle Widgets der Sammlung
- [KI-Assistent](De-AI-Assistant.md) - Collection-Widgets mit dem KI-Assistenten von vis-2 oder einem externen MCP-Client bauen: Set nennen, Beispiel-Prompts, Vorlagen, Grenzen
