# Form · Etappe 1

Form ist dein persönliches Trainingstagebuch für Safari und den Home-Bildschirm. Es braucht keinen App Store, kein Apple Developer Program und keine kostenpflichtigen Dienste. Die Dateien in diesem Ordner bilden die gesamte App.

## Was bereits funktioniert

- Trainingsstart am 1. Januar 2027, danach ein wiederkehrender Rhythmus aus drei Krafttagen, zwei Ausdauertagen und zwei Erholungstagen.
- Kraftplan A, B und C mit Anleitung, Alternativen, Kurzversion (10–15 Minuten), Kernplan (etwa 20 Minuten) und Zusatzübungen (etwa 30 Minuten).
- Sätze, Wiederholungen, Sekunden, Hantelgewicht je Hantel, Bandstärke und Anstrengung erfassen. Bei 2 oder mehr Wiederholungen Reserve kann die App nach Erreichen der Obergrenze einen nächsten Schritt vorschlagen.
- Laufband und Rudergerät mit Dauer, Distanz und berechnetem Durchschnittstempo protokollieren.
- Erholung mit Dauer und Notiz protokollieren. Entwürfe lassen sich fortsetzen.
- Timer für Satzpausen, Dehnen und Intervalle. Der Countdown wird beim Zurückkehren anhand der Uhr neu berechnet.
- Verlauf, Klimmzug-Diagramm und Bestwert, Bearbeiten von Einträgen, lokales Backup und Wiederherstellung.
- Vor dem Startdatum kannst du jede Einheit im Plan testen. Testeinträge zählen nicht zu den Fortschrittswerten.

Ernährung, Körpermaße, Fotos, Serien und Kalender-Erinnerungen gehören zu den späteren Etappen und sind in dieser Version noch nicht enthalten.

## 1. Dateien auf dem Mac öffnen

1. Lade das ZIP herunter und öffne es im Finder mit einem Doppelklick.
2. Öffne den entpackten Ordner „Form-PWA“.
3. Darin liegen index.html, styles.css, exercises.js, app.js, sw.js, manifest.webmanifest, ANLEITUNG.md und der Ordner assets.
4. Öffne index.html nicht einfach per Doppelklick für den Offline-Test. Die Offline-Funktion benötigt eine veröffentlichte Webseite oder einen lokalen Webserver.

## 2. Kostenlos auf GitHub Pages veröffentlichen

Bei GitHub Free ist Pages für öffentliche Repositories verfügbar. Der App-Code ist dann öffentlich sichtbar. Deine Trainingseinträge werden von Form ausschließlich lokal gespeichert und gehören niemals in das Repository.

1. Öffne https://github.com und melde dich mit deinem kostenlosen Konto an.
2. Klicke oben rechts auf „+“ und dann auf „New repository“.
3. Trage als Repository name „form-training-pwa“ ein. Wähle „Public“. Lass die Optionen zum Erstellen einer README, einer .gitignore und einer Lizenz ausgeschaltet. Klicke auf „Create repository“.
4. Klicke auf der leeren Repository-Seite auf „uploading an existing file“. Falls die Seite bereits Dateien zeigt, verwende „Add file“ und „Upload files“.
5. Öffne im Finder den Ordner „Form-PWA“. Ziehe seinen gesamten Inhalt einschließlich des Ordners assets in die Upload-Fläche. Ziehe den Inhalt, damit index.html direkt im Repository liegt.
6. Prüfe, dass auch die drei PNG-Dateien und hero.svg im Ordner assets angezeigt werden. Klicke auf „Commit changes“.
7. Öffne „Settings“ im Repository. Wähle links „Pages“.
8. Wähle unter „Build and deployment“ bei „Source“ den Eintrag „Deploy from a branch“.
9. Wähle bei „Branch“ den Branch „main“ und den Ordner „/(root)“. Klicke auf „Save“.
10. Warte einige Minuten und lade die Pages-Einstellungsseite erneut. Sobald die Seite veröffentlicht ist, erscheint der Link „Visit site“. Öffne ihn.

Offizielle Hilfe für diesen Ablauf
https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## 3. Auf dem iPhone installieren

1. Öffne den Pages-Link in Safari auf dem iPhone. Verwende den veröffentlichten Link, der mit https:// beginnt.
2. Tippe auf das Teilen-Symbol.
3. Scrolle zu „Zum Home-Bildschirm“ und tippe darauf.
4. Lass den Namen „Form“ stehen und tippe auf „Hinzufügen“. Falls „Als Web-App öffnen“ angeboten wird, lass es eingeschaltet.
5. Öffne Form vom Home-Bildschirm einmal mit Internetverbindung. Warte, bis die Startseite vollständig angezeigt wird.
6. Öffne den Tab „Plan“. Tippe auf einen Tag und vor dem 1. Januar auf „Testeinheit starten“.
7. Wähle bei „Umfang“ die Kurzversion, den Kernplan oder die Zusatzübungen, bevor du den ersten Satz einträgst.
8. Öffne „Anleitung“ für die Übungsschritte. Über „Übung oder Alternative“ kannst du vor dem ersten Satz wechseln.
9. Trage Wiederholungen, bei Bedarf Gewicht oder Bandstärke und die Anstrengung ein. Tippe auf „Satz speichern“. Die Satzpause startet automatisch.
10. Beende die Einheit und öffne „Verlauf“. Vor dem Startdatum bleibt der Eintrag als Test gekennzeichnet.
11. Prüfe den Offline-Betrieb nach dem ersten Online-Öffnen der installierten App. Schalte den Flugmodus ein, öffne Form erneut und öffne den Plan. Schalte danach den Flugmodus wieder aus.

## 4. Ausdauer und Erholung

1. Tippe im Plan auf einen Ausdauer- oder Erholungstag.
2. Starte die Einheit. Bei Ausdauer wählst du Laufband oder Rudergerät und trägst Dauer und Distanz ein.
3. Bei Erholung trägst du die tatsächliche Dauer ein. Gehen und sanfte Beweglichkeit sind vorgesehen.
4. Mit dem Timer-Symbol oben öffnest du Satzpause, Dehnen oder Intervalle. Stelle die Sekunden und bei Intervallen die Runden ein und tippe auf „Timer starten“.

## 5. Backup und Wiederherstellung

1. Öffne „Daten“ unten und tippe auf „Backup exportieren“.
2. Wähle im iPhone-Teilen-Menü „In Dateien sichern“ und einen für dich geeigneten Ordner. Falls ein Download statt des Teilen-Menüs erscheint, findest du die Datei in „Dateien“ unter „Downloads“.
3. Für eine Wiederherstellung öffnest du „Daten“ und „Backup importieren“.
4. Wähle die gespeicherte JSON-Datei. Bestätige erst nach Prüfung, denn der Import ersetzt die aktuellen Form-Daten auf diesem Gerät.
5. Exportiere regelmäßig ein neues Backup und bewahre es außerhalb der Web-App auf.

## Grenzen auf dem iPhone

- Ein Web-App-Speicher kann von iOS bei Speicherknappheit oder aus anderen Gründen entfernt werden. Ein extern gespeichertes Backup ist deshalb wichtig.
- Safari und iOS können JavaScript bei gesperrtem Bildschirm oder im Hintergrund anhalten. Timer-Töne sind dann nicht zuverlässig. Beim Öffnen berechnet Form den Timer anhand der Uhr neu.
- Die App liest keine Apple-Health-Daten und synchronisiert nicht zwischen Geräten.
- Einmaliges Online-Laden ist für die Offline-Dateien nötig. Nach einem Update öffnest du die App erneut online.
- Die Darstellung wurde im Browser geprüft. Den echten Offline- und Installationsablauf musst du auf deinem iPhone einmal prüfen.

## Änderungen veröffentlichen

Wenn du später eine neue Version erhältst, ersetze im Repository die App-Dateien durch die neuen Dateien und bestätige den Commit. Der Versionswert CACHE in sw.js muss bei einer neuen App-Version ebenfalls geändert werden, damit die Offline-Dateien erneuert werden. Öffne Form nach der Veröffentlichung online erneut. Deine lokalen Einträge bleiben bei unveränderter Webseiten-Adresse und unverändertem Speicherformat erhalten. Erstelle vorher ein Backup.

## Technische Übersicht

- index.html enthält die Startseite und die Verweise auf die übrigen Dateien.
- styles.css enthält das responsive Design.
- exercises.js enthält Pläne und Übungsanleitungen.
- app.js enthält die App und die lokale Speicherung.
- sw.js speichert die App-Dateien für den Offline-Betrieb.
- manifest.webmanifest und assets enthalten die Angaben und Bilder für den Home-Bildschirm.

Alle Dateien sind eigenständig. Es werden keine Bibliotheken oder externen Schriftarten geladen.
