# Plan: Audio-Bibel-App (offline, iOS + Android)

## Kontext
Ziel ist eine animierte Audio-Bibel-App für iPhone und Android, die vollständig offline funktioniert. ElevenLabs erzeugt hochwertige deutsche Stimmen, die man buchweise herunterlädt. Beim Hören zeigt die App den Text mit: der aktuelle Vers ist hervorgehoben, die Welle bewegt sich mit der Stimme. Die Tasten springen jeweils einen Vers vor oder zurück. Das UI orientiert sich an den Referenzen (dunkel, Glas, Glow-Welle, zentraler runder Player), aber mit eigener Farbwelt. Zu den Büchern kommen Bilder aus Higgsfield.

**Entscheidungen bisher**
- **Text:** Die Gute Nachricht Bibel ist geschützt. Eine vollständige gemeinfreie Übersetzung aus den 2000ern gibt es nicht: Luther 2017, Elberfelder 2006 und Schlachter 2000 sind alle lizenzpflichtig. Deshalb nehmen wir **Luther 1912 (Haupttext)** und **Elberfelder 1905 (zweite Übersetzung)**, beide gemeinfrei. Die Datenstruktur bleibt übersetzungsneutral. Kommt später eine Lizenz (z. B. Schlachter 2000), wird sie nur importiert, der Code bleibt gleich.
- **Stack:** Expo / React Native (TypeScript), eine Codebasis für beide Plattformen.
- **Pilot:** Psalmen (150 Kapitel, rund 200.000 Zeichen pro Übersetzung).

## Skills: welcher wofür
| Phase | Skill | Zweck |
|---|---|---|
| Briefing | `superpowers:brainstorming`, `grill-me` | Name, Zielgruppe, Tonalität und Farbwelt festklopfen |
| Design-System | `dd-solo-dev-define-design-guidelines`, `ckm:design-system`, `ui-ux-pro-max` | Farb-Tokens, Typografie, Glas- und Glow-Regeln |
| Screens | `imagegen-frontend-mobile`, `ios-hig-design`, `refactoring-ui` | Mobile Layouts, Touch-Ziele, Lesbarkeit |
| Animation | `motion-system`, `motion-spec`, `design-motion-principles`, `emil-design-eng`, `microinteractions` | Timing, Easing, Übergänge, Haptik, Play-/Vers-Sprung-Feedback |
| Bilder | `higgsfield-brandkit` → `higgsfield-generate` | Einheitlicher Bildstil, danach 66 Buchmotive (als Standbilder, keine Videos, sparsam mit Credits) |
| Umsetzung | `superpowers:writing-plans`, `superpowers:executing-plans`, `vercel-react-best-practices` | Strukturierter Bau |
| Prüfung | `superpowers:verification-before-completion`, `ux-audit` | Test auf Simulator und S25 |

**MotionBook (younatics):** Das ist ein Katalog von iOS-Animationen in Swift/UIKit. In React Native läuft der Code nicht, als Skill installieren bringt deshalb nichts. Wir nutzen ihn als **Ideen-Referenz**: passende Muster (Spring-Buttons, Card-Expand, Shimmer, Morphing) werden in `motion-spec` übernommen und mit Reanimated nachgebaut. Die vorhandenen Motion-Skills decken das besser ab.

**ElevenLabs:** Einen ElevenLabs-Skill gibt es noch nicht. Wir sprechen die API direkt per Skript an. Endpoint `text-to-speech/{voice}/with-timestamps` liefert Timing pro Zeichen, daraus entstehen die Vers- und Wort-Zeiten.

## Architektur

### 1. Content-Pipeline (Node-Skripte auf dem Mac, `pipeline/`)
1. **Import:** Luther 1912 und Elberfelder 1905 aus gemeinfreien Quellen (eBible.org USFM bzw. CrossWire SWORD) → normalisiertes JSON pro Kapitel (`book/chapter/verse/text`).
2. **TTS:** pro Kapitel, in Abschnitte nach Versgrenzen geteilt (`previous_text`/`next_text` für fließende Betonung). Ergebnis: Audio und Zeichen-Alignment.
3. **Alignment → Timings:** Start und Ende pro Vers, dazu Wort-Zeiten → `timings.json`.
4. **Encoding:** ffmpeg auf AAC mono mit ~48–64 kbps.
5. **Wellenform:** Lautstärke-Hüllkurve vorberechnen (`peaks.json`, ~30 Werte/s). Die Welle tanzt dann exakt zur Stimme, ohne Echtzeit-FFT auf dem Gerät.
6. **Manifest:** Größen und Hashes pro Buch → Upload in Storage mit CDN (Cloudflare R2 oder Supabase Storage).
7. Lokaler Cache: Ein Kapitel wird nie doppelt bezahlt.

### 2. App (`app/`, Expo + expo-router)
- **Text in der App gebündelt** (SQLite, ~5 MB pro Übersetzung). Lesen funktioniert vom ersten Start an offline.
- **Audio-Download pro Buch** über `expo-file-system` (Fortschritt, Pause/Fortsetzen, Hash-Prüfung, Speicher-Manager).
- **Player:** `react-native-track-player` (Hintergrund-Wiedergabe, Sperrbildschirm, Kopfhörertasten). Vor und zurück springen zum Versanfang aus `timings.json`.
- **Mitlesen:** `FlashList`, der aktuelle Vers wird hervorgehoben, ein Wort-Glow läuft mit, Auto-Scroll. Tippen auf einen Vers springt zu dieser Stelle.
- **Welle und Glow:** `@shopify/react-native-skia` mit Shader, gesteuert über Reanimated SharedValue (Abspielposition × peaks), 60/120 fps.
- **Animationen:** Reanimated 3 + Gesture Handler. Shared Transition Buchkachel → Player, Haptik über `expo-haptics`.
- **Screens:** Onboarding · Bibliothek (AT/NT, Buchkacheln mit Higgsfield-Bild) · Buch/Kapitel · Player (runder Vers-Dial wie Referenz 2, Welle, Mitlesen) · Downloads · Einstellungen (Übersetzung, Stimme, Tempo 0,75–1,5×, Schlaf-Timer).

## Vorgehen in Phasen
0. **Briefing:** Name, Farbwelt (nicht Rot, 2–3 Richtungen als Moodboard), Typografie, Bildstil → `docs/brief.md` + Design-Tokens.
1. **Stimmen-Casting:** Psalm 23 mit 4–5 deutschen ElevenLabs-Stimmen und 2 Modellen (Multilingual v2 vs. v3). Sie wählen nach Gehör.
2. **Pilot-Pipeline Psalmen:** 150 Kapitel Luther 1912 vertonen, Timings und peaks prüfen. Kosten nach dem Lauf genau ablesen.
3. **App-Kern:** Bibliothek, Leser, Player, Vers-Sprung, Mitlesen, Offline-Download.
4. **Design und Motion:** Tokens anwenden, Glow-Welle, Übergänge, Higgsfield-Bilder (zuerst Psalmen und ein Satz Kacheln).
5. **Test:** iOS-Simulator + APK auf dem S25, Flugmodus-Test, Hintergrund und Sperrbildschirm.
6. **Skalierung (später):** ganze Bibel in beiden Übersetzungen, Store-Vorbereitung.

## Kosten und Umfang (Richtwerte, vor Phase 2 prüfen)
- Psalmen: ~200.000 Zeichen → ein Monat ElevenLabs Pro reicht für eine Übersetzung.
- Ganze Bibel: ~4 Mio. Zeichen pro Übersetzung, ~75–80 h Audio, ~1,5–2 GB pro Übersetzung. Deshalb Download pro Buch.
- Kommerzielle Nutzung der ElevenLabs-Audios ist nur mit einem bezahlten Plan erlaubt.

## Benötigt von Ihnen
- ElevenLabs API-Key (kommt in `.env.local`, wird nie committed)
- Entscheidung Storage (R2 oder Supabase) erst in Phase 3

## Projektort
`~/Desktop/Claude Code Brain/audio-bibel/` mit `pipeline/`, `app/`, `docs/`. Expo-Web-Vorschau auf Port 5690.

## Verifikation
- Pipeline: Für Stichproben-Kapitel zeigen Vers-Timings auf die richtige Stelle im Audio (Skript spielt Versanfänge ab, Abweichung < 150 ms).
- App: iOS-Simulator, Psalm 23 abspielen, Vers vor/zurück, Text läuft synchron mit, Welle reagiert.
- Offline: Buch laden, Flugmodus an, App neu starten → Lesen und Hören funktionieren.
- Android: APK auf dem S25, gleiche Tests plus Wiedergabe im Hintergrund und Steuerung über den Sperrbildschirm.

## Nachtrag 01.12.2026: Swipe Bible + Stimmen-Strategie
- **Swipe Bible:** vertikaler Feed, ein Vers pro Karte, Vorlesen startet beim Einrasten automatisch, Wort-Glow, nach dem Vers wischt der Feed von selbst weiter (abschaltbar). Tabs „Für dich“ (kuratierte Verse) / fortlaufendes Kapitel. Aktionen: Merken, Kapitel öffnen, Teilen. Prototyp: `docs/mockup/swipe.html`. In der App: FlashList/PagerView vertikal + Reanimated.
- **Stimmen in zwei Stufen:**
  1. Basis (sofort, gratis, offline): Gerätestimme via `expo-speech` mit `onBoundary` für exaktes Mitlesen. Prototyp `docs/mockup/geraetestimme.html`.
  2. Premium (ElevenLabs-nah): vorproduzierte Audios aus offenem Modell mit kommerziell nutzbarer Lizenz (Qwen3-TTS Apache-2.0 oder Chatterbox Multilingual MIT), gerechnet auf kostenloser Cloud-GPU (Kaggle/Colab), da der lokale Mac (Intel, 8 GB, 1,6 GB frei) zu schwach ist. Download pro Buch wie geplant.
- Pipeline-Skript für Google Chirp 3 HD liegt bereit (`pipeline/casting-google.mjs`), derzeit ungenutzt.
