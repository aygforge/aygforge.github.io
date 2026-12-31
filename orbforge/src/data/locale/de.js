export const DE = `
#el Feuer / Eis / Blitz / Natur / Erde / Wasser / Licht / Schatten
#elp Glut / Reif / Bogen / Dornen / Stein / Gezeiten / Morgen / Nacht
#role Wächter / Krieger / Schütze / Magier / Assassine / Helfer
#u.guard Schlackenwache / Reifschild / Blitzableiter / Rindenwächter / Basaltbollwerk / Gezeitenbollwerk / Saphirschrein / Nachtbollwerk
#u.warrior Glutaxt / Frostklaue / Bogenschneider / Dornenschwert / Felsspalter / Strömungsklinge / Morgenmeister / Nachtklinge
#u.archer Glutschütze / Eisnadel / Voltlanzer / Samenwerfer / Kieselschleuder / Wellenschütze / Strahlenjäger / Nebelschütze
#u.mage Flammenweber / Reifmechaniker / Sturmseher / Sporenweber / Kristallmeister / Gezeitenweiser / Prismenseher / Schattenweber
#u.assassin Kohlenphantom / Kalte Spur / Funkenspäher / Dornenschatten / Bruchstein / Flussphantom / Glanzmesser / Zwielicht
#u.support Glutheiler / Eishülle / Voltmechaniker / Sprossenhüter / Runenflicker / Wasserarzt / Laternenträger / Nachtpriester
#skn {e}-Bollwerk / {e}-Spalter / {e}-Schuss / {e}-Explosion / {e}-Sprung / {e}-Heilung
#diff Leicht / Normal / Schwer / Albtraum / Sintflut
#r Leitung / Splittern / Lauffeuer / Tieffrost / Sonnenbruch / Verfall / Dampf / Finsternis
#st Brand / Kälte / Schock / Gift / Riss / Nässe / Fluch / Lichtmal / Dampf / Verfall / Finsternis
#title Lehrling / Geselle / Heizer / Gießmeister / Runenwerker / Meisterschmied / Aether-Architekt / Der letzte Schmied
#arch Fußvolk / Schwer / Fernkampf / Läufer / Zauberer / Helfer
#fam Kristall / Energie / Geometrie / Kreislauf / Wandlung / Taktik
#pfam Wirtschaft / Energie / Physik / Elementertrag / Verschmelzen / Klassenkampf / Elementkampf / Abwehr / Arkana / Hybrid
#doc Ausgewogen / Gepanzerte zuerst / Fernkämpfer zuerst
#wk Normal / Elite / Boss
#m Glutkristall / Frostkristall / Funkenkristall / Blütenkristall / Steinkristall / Gezeitenkristall / Morgenkristall / Schattenkristall / Doppellinse / Neutralisierer / Kondensator / Resonator / Dynamo / Gegengewicht / Bogenspule / Verdichter / Batterie / Überlaufbecken / Ladebank / Temperer / Linker Flügel / Rechter Flügel / Abpraller / Kissen / Magnet / Abstoßer / Rampe / Walze / Einwegtor / Bremse / Teiler / Zwillingsspiegel / Echotor / Aufzug / Rückholfeder / Brutkammer / Relais / Geschwisterband / Dekanter / Rettungslinse / Glutimpfer / Frostimpfer / Sturmimpfer / Blütenimpfer / Steinimpfer / Gezeitenimpfer / Morgenimpfer / Schattenimpfer / Prismenmischer / Fokuslinse / Schrottchip / Gusssiegel / Spähfeuer / Handwerkszeichen / Wächterschlüssel / Schützenschlüssel / Helferschlüssel / Wildrelais / Verschmelzfeuer / Überlast
@mt
crystal Bei Treffer: +{v} {el}-Ladung und +2 Energie.
secondEl +{v} Ladung für das zweitstärkste Element der Kugel.
neutralize Wandelt die schwächste Elementladung in Energie um (bis {v}).
energy Bei Treffer: +{v} Energie.
resonate Jeder Kristalltreffer in Folge gibt +{v} Energie.
fastE +{v} Energie, wenn die Kugel schnell auftrifft.
heavyE +{v} Energie, wenn eine schwere Kugel auftrifft.
metalE +{v} Energie bei jedem Kontakt mit einem Metallmodul.
slowE +{v} Energie, wenn die Kugel langsam vorbeikommt.
batteryE Die erste Kugel der Welle startet mit +{v} Energie.
overflowE +{v} Energie, wenn die Kugel mehr als {min} hat.
bankE Nimmt bis zu {v} übrige Energie in den nächsten Wurf mit.
tripleE +{v} Energie, sobald die Kugel 3 verschiedene Kristalle berührt hat.
pushL Schleudert die Kugel nach links.
pushR Schleudert die Kugel nach rechts.
bounceUp Lässt die Kugel nach oben abprallen.
cushion Bremst die Kugel, so triffst du Portale leichter.
attract Zieht nahe Kugeln an.
repel Stößt nahe Kugeln ab.
ramp Lässt die Kugel zur Brettmitte gleiten.
roller Beschleunigt die Kugel in ihrer Richtung.
gate Nur von oben offen; von unten prallt die Kugel zurück. Durchgang gibt +{v} Energie.
brake Bremst eine schnelle Kugel auf höchstens {v}.
split Setzt eine Geschwisterkugel mit {share} % der Energie frei.
mirror Teilt die Kugel in zwei gleiche Hälften, die sich trennen.
echoUp Schickt die Kugel einmal wieder nach oben.
lift Trägt Kugeln mit weniger als {v} Energie nach oben.
spring Schleudert die Kugel wie eine Feder nach oben.
hatch Brütet kurz darauf eine kleine Geschwisterkugel aus.
relayE Jede durch Teilung entstandene Kugel erhält +{v} Energie.
sibling +{v} Energie, wenn beide Geschwister ein Portal erreichen.
decantE +{v} Energie bei jeder Rückkehr der Kugel.
rescueE Eine feststeckende Kugel wird zur Zielklasse gelenkt und erhält +{v} Energie.
infuse Wandelt die schwächste Ladung der Kugel in {el} und gibt +{v} dazu.
prismMix +{v} Ladung für die zwei stärksten Elemente.
focus +{v} Ladung für dein gewähltes Element.
salvage +{v} Gold für die ersten zwei verschiedenen Treffer.
seal Eine Kugel, die mit {min} oder mehr Energie landet, bringt +{v} Gold.
scout Eine Kugel, die in deiner Zielklasse landet, bringt +{v} Gold.
artisan Der erste Wurf nach einem Elite-Sieg gibt +{v} Arkana (einmal je Region).
keyRole Eine Kugel im Portal „{role}“ erhält +{v} Energie.
wildPush Schubst die Kugel zur Klasse, von der du am wenigsten hast.
mergeBeacon +{v} Energie, wenn du die gerufene Einheit schon besitzt.
overload Nach {min} Stößen erhält die Kugel +{v} Energie und landet.
@@orb
ORB01 Normale Kugel | Schlicht und verlässlich. Eine pro Welle ist gratis.
ORB02 Schwere Kugel | Schwer, springt wenig. Zerbricht Steine: jeder gibt +5 Energie.
ORB03 Echokugel | Setzt am ersten Kristall oder Kreislaufmodul eine Geschwisterkugel frei.
ORB04 Geisterkugel | Fällt durch die ersten zwei Stifte, sammelt aber weiter Kristalle.
ORB05 Magnetkugel | Wird von nahen Metallmodulen angezogen.
ORB06 Feuerkugel | Startet mit 8 Feuerladung.
ORB07 Prismenkugel | Erhält beim Landen +2 Energie für deine zwei stärksten Elemente.
ORB08 Chaoskugel | Verhält sich schwer oder überschäumend. Was davon, steht vor dem Wurf fest.
ORB09 Eiskugel | Startet mit 8 Eisladung und fällt langsamer.
ORB10 Überschusskugel | Jeder der ersten drei Kristalltreffer gibt +2 Energie.
ORB11 Ankerkugel | Weicht kaum ab. Flügel schieben sie stärker.
ORB12 Zwillingskugel | Fällt als zwei kleine Geschwister, die sich die Energie teilen.
@@f
F01 Uralte Schmiede | Ausgewogenes Brett. Startet mit Kondensator, linkem Flügel und Fokuslinse.
F02 Magmaschmiede | Schwere Kugeln erhalten +4 Energie. In der Mitte liegt ein weiches Bett.
F03 Sturmschmiede | Durch Teilung entstandene Kugeln erhalten +4 Energie. Die Wurfschiene ist schmal.
F04 Leerenschmiede | Zurückkehrende Kugeln erhalten +1 Energie. Der Weg ist lang und verwinkelt.
F05 Lebensschmiede | Die erste Kugel startet mit +2 Naturladung. Viele Stifte, wenig Tempo.
F06 Kristallschmiede | Kugeln weichen weniger ab und springen weniger.
F07 Sonnenschmiede | Die erste Kugel startet mit +2 Lichtladung. Ein Tor steht verkehrt herum.
F08 Chaosschmiede | +1 Ladung für die zwei stärksten Elemente. Schiefe Winkel erschweren das Zielen.
@@b
garden Vergessene Gärten | Wurzeln umschlingen die Zahnräder. Hier glomm der erste Funke der Schmiede.
ash Aschegießereien | Die Kessel kochen noch, doch niemand steht mehr daran.
frost Gefrorene Feste | Der Atem der letzten Gefährten hängt noch im Eis.
storm Sturminseln | Zwischen den gerissenen Brücken wandert nur noch der Blitz.
void Stadt der Leere | Jeder vergessene Name wartet hier hinter einer Maske.
core Weltenkern | Das Herz des Aethers schlägt noch. Zeit, es neu zu schmieden.
@@mode
campaign Feldzug | Drei Regionen, dreißig Wellen, drei Bosse.
endless Endlos | Wellen ohne Ende. Wie weit treibst du deinen Rekord?
daily Tageslauf | Festes Brett und feste Regeln für heute. Der Tag wechselt um Mitternacht UTC; Rekorde bleiben auf diesem Gerät.
mastery Meisterschaft | 30 kurze Prüfungen mit je einem einzigen Ziel.
sandbox Testgelände | Unbegrenzte Mittel, freies Ausprobieren. Bringt keinen Fortschritt.
@@s
S01 Erste Wache | Gewinne 5 Wellen.
S02 Aus drei wird eins | Verschmelze 3-mal und überstehe Welle 6.
S03 Zwei Wurzeln | Halte 2 Elementbünde gleichzeitig aktiv.
S04 Fester Zaun | Gewinne 5 Wellen, ohne dass der Kern Schaden nimmt.
S05 Vier Wachen | Besiege den Boss mit höchstens 4 Einheiten im Feld.
S06 Vier Flammen | Stelle 4 verschiedene Feuereinheiten auf.
S07 Schwere Hand | Wirf die Schwere Kugel 5-mal.
S08 Kesselraum | Löse die Reaktion Dampf 3-mal aus.
S09 Feinarbeit | Bring ein Modul auf Stufe 3.
S10 Gegen die Uhr | Besiege den Boss in 60 Sekunden.
S11 Doppelter Frost | Stelle 2 verschiedene Eiseinheiten auf und überstehe Welle 7.
S12 Glassturm | Löse die Reaktion Splittern 5-mal aus.
S13 Warme Hände | Heile 3-mal mit Helfern.
S14 Unzerbrechlich | Beende Welle 5 mit mindestens 80 Kernleben.
S15 Schlichtes Heer | Besiege den Boss ohne Einheiten über 2 Sternen.
S16 Platzregen | Lande 6 Kugeln aus einem Wurf. Kugeln starten mit +18 Energie.
S17 Leiter | Löse die Reaktion Leitung 5-mal aus.
S18 Vier Bögen | Stelle 4 Schützen auf.
S19 Vielseitig | Nutze 3 verschiedene Modulfamilien gleichzeitig.
S20 Zwei Tore | Halte in der Bosswelle mindestens 2 Bahnen dicht.
S21 Bumerang | Schicke Kugeln 5-mal wieder nach oben.
S22 Flüstern | Verhänge 4 Flüche.
S23 Schwarze Sonne | Löse die Reaktion Finsternis 3-mal aus.
S24 Leerer Beutel | Gewinne 6 Wellen mit höchstens 100 Gold Ausgaben.
S25 Dämmerung | Besiege den Boss mit 3 Schatten- und 2 Lichteinheiten im Feld.
S26 Vier Handwerke | Halte 4 Klassenbünde gleichzeitig aktiv.
S27 Fünf Farben | Stelle 5 verschiedene Elemente auf.
S28 Der vierte Stern | Verschmelze bis zu einer 4-Sterne-Einheit.
S29 Volle Kugel | Erreiche mit einer Kugel 50 Energie. Kugeln starten mit +18 Energie.
S30 Die letzten vier | Besiege den letzten Boss mit höchstens 4 Einheiten im Feld.
@@p
P001 Freier Handel | Normale Kugeln kosten {v} Gold weniger.
P002 Kupferschmied | +{v} Gold pro Welle.
P003 Elitelohn | +{v} Gold für eine gewonnene Elitewelle.
P004 Bossanteil | +{v} Gold für einen besiegten Boss.
P005 Verwertung | Einheiten bringen beim Verkauf {v} % mehr.
P006 Sauberer Sieg | +{v} Gold, wenn der Kern keinen Schaden nimmt.
P007 Maßhalten | +{v} Gold bei höchstens einem bezahlten Wurf pro Welle.
P008 Werkbankrunde | Einmal pro Welle ist das Auffrischen gratis.
P009 Erspartes | +{v} Gold, wenn du am Wellenende 100 Gold hast.
P010 Kluger Käufer | Die erste bezahlte Kugel pro Welle kostet {v} Gold weniger.
P011 Erster Funke | Jede Kugel startet mit +{v} Energie.
P012 Schneller Kontakt | Die ersten zwei schnellen Stifttreffer geben je +{v} Energie.
P013 Langsamer Kontakt | Der erste langsame Stifttreffer gibt +{v} Energie.
P014 Hochspannung | +{v} Energie, wenn eine Kugel 25 Energie erreicht.
P015 Dreiklang | +{v} Energie nach Kontakt mit 3 Kristallen.
P016 Erstes Tor | Die erste gelandete Kugel pro Welle erhält +{v} Energie.
P017 Schwacher Strom | Landet eine Kugel mit weniger als 12 Energie, erhält sie +{v}.
P018 Früher Schuss | Der erste Wurf der Welle startet mit +{v} Energie.
P019 Schwerindustrie | Schwere Kugeln erhalten +{v} Energie.
P020 Kreisstrom | +{v} Energie bei jeder Rückkehr der Kugel.
P021 Ruhige Hand | Kugeln weichen {v} % weniger ab.
P022 Breite Schiene | Zwei weitere Wurfpositionen.
P023 Lebhafter Sprung | Der erste Abprall ist {v} % stärker.
P024 Geölter Rumpf | Schwere Kugeln verlieren in der Luft {v} % weniger Tempo.
P025 Dünner Schleier | Die Geisterkugel fällt durch einen Stift mehr.
P026 Starkes Feld | Magnete ziehen {v} % stärker.
P027 Erster Schub | Der erste Modultreffer beschleunigt die Kugel um {v} %.
P028 Schnelle Rettung | Feststeckende Kugeln werden früher gelenkt.
P029 Junges Geschwister | Die erste durch Teilung entstandene Kugel erhält +{v} Energie.
P030 Geschlossener Kreis | Jede Rückkehr gibt weitere +{v} Energie.
P031 Feuerader | Der erste Feuerkristall gibt +{v} Ladung.
P032 Eisader | Der erste Eiskristall gibt +{v} Ladung.
P033 Blitzader | Der erste Blitzkristall gibt +{v} Ladung.
P034 Naturader | Der erste Naturkristall gibt +{v} Ladung.
P035 Erdader | Der erste Erdkristall gibt +{v} Ladung.
P036 Wasserader | Der erste Wasserkristall gibt +{v} Ladung.
P037 Lichtader | Der erste Lichtkristall gibt +{v} Ladung.
P038 Schattenader | Der erste Schattenkristall gibt +{v} Ladung.
P039 Doppelresonanz | +{v} Energie, wenn zwei Elemente fast gleich stark sind.
P040 Fokus | Jede Kugel startet mit {v} Ladung deines Elements.
P041 Zusatzquartier | +{v} Reserveplatz.
P042 Verschmelzprämie | Die erste Verschmelzung pro Welle bringt +{v} Gold.
P043 Dritter Stern | Die erste 3-Sterne-Verschmelzung gibt +{v} Arkana.
P044 Vierter Stern | Die erste 4-Sterne-Verschmelzung gibt +{v} Gold.
P045 Fünfter Stern | Die erste 5-Sterne-Verschmelzung repariert den Kern um {v}.
P046 Ruf der Familie | Passt die Kugel zu einer deiner Einheiten, erhält sie +{v} Energie.
P047 Erster Handel | Der erste Verkauf pro Welle bringt +{v} Gold.
P048 Drei Handwerke | Bei 3 Klassen im Feld: Feldplätze +{v}.
P049 Sechs Farben | Bei 6 Elementen im Feld: Reserveplätze +{v}.
P050 Veteran | 2-Sterne-Einheiten haben +{v} % Leben.
P051 Dicke Rüstung | Wächter haben +{v} % Leben.
P052 Schild bereit | Wächter starten mit {v} Schild.
P053 Geschärfter Stahl | Krieger haben +{v} % Angriff.
P054 Erster Hieb | Der erste Treffer eines Kriegers macht +{v} % Schaden.
P055 Lange Reichweite | Schützen haben +{v} Reichweite.
P056 Scharfes Auge | Schützen haben +{v} Punkte kritische Chance.
P057 Schnelles Zaubern | Magier wirken Fähigkeiten {v} % früher.
P058 Weite Explosion | Magierflächen sind {v} % größer.
P059 Schattenschritt | Assassinen greifen {v} % schneller an.
P060 Meisterheiler | Heilung durch Helfer +{v} %.
P061 Heiße Glut | Brandschaden +{v} %.
P062 Bittere Kälte | Kälte bremst um {v} Punkte mehr.
P063 Lange Kette | Kettenblitz springt auf +{v} Ziel über.
P064 Tiefes Gift | Giftschaden +{v} %.
P065 Steinhaut | Erdeinheiten haben +{v} Rüstung.
P066 Erster Regen | Die erste Wasserheilung pro Welle heilt +{v}.
P067 Heller Schild | Lichtbarrieren sind {v} % stärker.
P068 Die Nacht zehrt | Schatteneinheiten heilen sich um {v} % ihres Schadens.
P069 Schnelle Reaktion | Reaktionen treten {v} % häufiger auf.
P070 Erste Reaktion | Die erste Reaktion im Kampf macht +{v} % Schaden.
P071 Starker Kern | Maximales Kernleben +{v}.
P072 Regionsreparatur | Neue Regionen reparieren den Kern um {v} mehr.
P073 Reihen bereit | Die Front startet mit {v} Schild.
P074 Doppelriegel | Der erste Durchbruch pro Welle macht {v} % weniger Schaden.
P075 Letzter Vorhang | Unter halbem Leben startet der Kern mit {v} Schild.
P076 Riesenjäger | Bosse machen {v} % weniger Schaden.
P077 Elitewissen | Der erste Elitetreffer je Einheit ist {v} % schwächer.
P078 Saubere Hände | Helfer entfernen {v}-mal pro Welle schädliche Effekte.
P079 Gefallenes Banner | Fällt jemand in der Front, erhalten die anderen {v} Schild.
P080 Letzte Wache | Die letzte stehende Einheit hat +{v} % Angriff.
P081 Eliteader | +{v} Arkana für eine gewonnene Elitewelle.
P082 Bossader | +{v} Arkana für einen besiegten Boss.
P083 Erste Bestellung | Das erste Modul je Region kostet {v} Arkana weniger.
P084 Erster Ausbau | Der erste Ausbau je Region kostet {v} Arkana weniger.
P085 Erste Fassung | Der erste Platz je Region kostet {v} Arkana weniger.
P086 Aus zweiter Hand | Module bringen beim Verkauf {v} Punkte mehr.
P087 Drei Familien | Bei 3 Modulfamilien erhält die erste Kugel der Welle +{v} Energie.
P088 Leere Fassung | Bei freiem Platz erhält die Gratiskugel +{v} Energie.
P089 Meisterstück | Der erste Treffer auf ein Stufe-3-Modul gibt +{v} Energie.
P090 Frisches Werkzeug | Der erste Treffer auf ein neu gesetztes Modul gibt +{v} Energie.
P091 Sternenlicht | Mit einer 3-Sterne-Einheit wird der Kern pro Welle um {v} repariert.
P092 Vier Klassen | Bei 4 Klassen im Feld: Angriff +{v} %.
P093 Vier Elemente | Bei 4 Elementen im Feld: Leben +{v} %.
P094 Jeder nur einmal | Ohne Doppelte im Feld: Bewegung +{v} %.
P095 Geordnete Reihen | Mit 2 vorn und 2 hinten erhält die Front {v} % ihres Lebens als Schild.
P096 Erste Jagd | Die erste Elite des Laufs bringt +{v} Gold.
P097 Bosskontakt | Die erste vom Boss getroffene Einheit erhält {v} Schild.
P098 Überfluss | Eine Kugel, die mit 50 Energie landet, bringt +{v} Gold.
P099 Schutz der Schwachen | Die Einheit mit dem wenigsten Leben startet mit {v} Schild.
P100 Dreifachreaktion | Bei 3 verschiedenen Reaktionen im Kampf erhält die nächste erste Kugel +{v} Energie.
@tw
burn2 Setzt Getroffene in Brand. Mit 3 Sternen doppelt, mit 4 bleibt ein Feuerfeld.
chill Kühlt Getroffene ab. Dreimal Kälte friert ein.
chain Der Blitz springt auf einen nahen Gegner über und schockt ihn.
poison Vergiftet Getroffene. Mit 3 Sternen doppelt.
fracture Reißt die Rüstung der Getroffenen auf.
tide Durchnässt Gegner und heilt den am stärksten Verletzten ein wenig.
barrier Hinterlässt ein Lichtmal und gibt dem am stärksten Verletzten eine Barriere.
drain Verflucht und heilt sich um einen Teil des Schadens.
zeal Der Geheilte schlägt 4 Sekunden lang härter zu.
frostveil Gibt dem Geheilten eine Barriere und kühlt Gegner um ihn herum.
overclock Der Geheilte greift 4 Sekunden lang schneller an.
regrowth Die Heilung wirkt 3 Sekunden nach.
harden Der Geheilte hat 4 Sekunden lang mehr Rüstung.
twinheal Heilt noch einen zweiten Verletzten.
halo Gibt dem Geheilten eine Lichtbarriere.
siphon Stiehlt dem vordersten Gegner Leben und gibt es weiter.
@skd
guard Lockt nahe Gegner an und erhält einen Schild.
warrior Trifft zwei Gegner auf einmal.
archer Gibt einen starken Schuss auf ein fernes Ziel ab.
mage Löst rund um das Ziel eine Explosion aus.
assassin Springt zu Zauberern, Helfern und Fernkämpfern im Rücken und weicht dann 3 Treffern aus.
support Heilt den am stärksten Verletzten.
@sk3
guard 3 Sterne: schützt auch nahe Verbündete mit Schilden.
warrior 3 Sterne: trifft drei Gegner auf einmal.
archer 3 Sterne: der Pfeil durchbohrt zwei weitere Gegner.
mage 3 Sterne: die Explosion hallt einmal nach.
assassin 3 Sterne: bevorzugt Gegner mit wenig Leben.
support 3 Sterne: entfernt schädliche Effekte vom Verbündeten.
@sk5
guard 5 Sterne: schützt nahe Verbündete 3 Sekunden lang.
warrior 5 Sterne: schickt eine Schockwelle nach vorn.
archer 5 Sterne: lässt Pfeile auf fünf Ziele regnen.
mage 5 Sterne: wirft eine Riesenexplosion ins dichteste Gedränge.
assassin 5 Sterne: schlägt dreimal zu und zieht sich zurück.
support 5 Sterne: gibt allen Verbündeten Barriere und Leben.
@esyn
fire.0 Schaden +10 %
fire.1 Brand hält 1 s länger
fire.2 Alle 8 s eine kleine Explosion
ice.0 Bremsen +5 Punkte
ice.1 Friert 15 % früher ein
ice.2 Alle 12 s breites Bremsen
volt.0 Angriffstempo +8 %
volt.1 Kette +1 Ziel
volt.2 Alle 10 s ein Sturmschlag
nature.0 Heilung +8 %
nature.1 Gift hält 1 s länger
nature.2 Alle 15 s ein Wurzelhelfer
earth.0 Rüstung +5
earth.1 12 Startschild
earth.2 Alle 12 s ein Erdstoß
water.0 Heilung +10 %
water.1 1 Reinigung pro Welle
water.2 Alle 12 s eine Heilflut
light.0 8 Startschild
light.1 Schaden +5 %
light.2 Alle 15 s 15 Schild
shadow.0 Lebensraub +5 %
shadow.1 Fluch +5 Punkte
shadow.2 Alle 12 s ein Geisterstoß
@rsyn
guard Leben der Wächter +{v} %
warrior Angriff der Krieger +{v} %
archer Kritisch bei Schützen +{v} Punkte
mage Abklingzeit der Magier −{v} %
assassin Schaden am ersten Ziel +{v} %
support Heilung +{v} %
@rd
conduct Nässe + Schock: Strom springt auf zwei nahe Gegner über.
shatter Kälte + Riss: viel Zusatzschaden, das Eis zerspringt.
wildfire Gift + Brand: Flammen greifen auf zwei Gegner über.
deepfreeze Nässe + Kälte: der Gegner friert 1 Sekunde ein.
sunburst Lichtmal + Brand: Lichtschaden ringsum.
decay Fluch + Gift: Schaden und 3 Sekunden weniger Rüstung.
steam Brand + Nässe: der Gegner trifft 2 Sekunden lang seltener.
eclipse Lichtmal + Fluch: der Gegner nimmt 2 Sekunden lang 10 % mehr Schaden.
@ab
pack Drei Fußsoldaten zusammen laufen schneller.
taunt Zieht Nahkämpfer auf sich.
statusHit Seine Treffer verursachen {st}.
sprint Sprintet von Zeit zu Zeit.
deathZone Hinterlässt beim Sterben ein Giftfeld.
doubleShot Jeder 4. Schuss sind zwei Pfeile.
snare Jeder 5. Treffer fesselt eine Einheit.
frontArmor Gegen Angriffe von vorn gepanzert.
heal Heilt verletzte Gegner.
heavy Schlägt hart zu, holt aber langsam aus.
rage Schlägt nach jedem Treffer härter zu.
resist Ignoriert die Hälfte von {el}-Schaden.
plated Trägt dicke Rüstung.
zone Hinterlässt unter deinen Einheiten ein Schadensfeld.
area Sein Angriff trifft eine kleine Fläche.
shieldSelf Schützt sich regelmäßig mit einem Schild.
evade Weicht dem ersten Treffer aus.
repair Repariert Maschinen.
knockback Jeder 3. Treffer stößt zurück.
slowAura Bremst nahe Einheiten.
slick Kälte wirkt nicht.
hitShield Blockt die ersten zwei Treffer ganz ab.
cone Haucht Kälte in weitem Winkel.
deathBurst Zerspringt beim Sterben in Splitter.
charge Stürmt eine markierte Bahn entlang.
cleanse Entfernt schädliche Effekte von Gegnern.
quick Greift schneller an.
chain Sein Schuss springt auf eine zweite Einheit über.
tailwind Macht nahe Gegner schneller.
flank Umgeht die Front und greift hinten an.
strike Lässt den Blitz auf eine markierte Stelle fahren.
stun Jeder 4. Treffer betäubt kurz.
buff Lässt nahe Gegner schneller angreifen.
aoeHeavy Langsam, trifft aber eine große Fläche.
mist Schluckt einen Teil des Fernkampfschadens.
curseAura Verflucht nahe Einheiten.
phase Verschwindet zweimal kurz, wenn das Leben sinkt.
bigBolt Feuert ein langsames, schweres Geschoss.
lowHpSprint Wird unter halbem Leben schneller.
spawnShield Beginnt den Kampf mit einem Schild.
prismShot Jeder Schuss trägt ein anderes Element.
dash Prescht vor, wenn niemand im Weg steht.
twoStatus Wechselt zwischen Brand und Kälte.
twoLane Schickt Strahlen durch zwei Bahnen.
slowHit Seine Treffer bremsen.
@sa
shield Schützt sich mit einem Schild.
zone Hinterlässt ein Schadensfeld am Boden.
charge Stürmt eine markierte Bahn entlang.
summon Ruft zwei Gegner zu sich.
cone Sprüht in weitem Winkel nach vorn.
slam Führt einen schweren Schlag auf eine markierte Fläche.
toggle Schaltet seine Rüstung an und aus. Schlag zu, wenn sie aus ist.
push Stößt alle vor sich zurück.
aura Bremst nahe Einheiten.
wall Errichtet eine Sperre, die sich zerstören lässt.
chain Verschießt Blitze, die zwischen Einheiten springen.
snipe Markiert die hinterste Einheit und schießt auf sie.
lane Trifft eine markierte Bahn von Anfang bis Ende.
curse Verflucht mehrere Einheiten zugleich.
phase Ist kurz nicht anvisierbar.
execute Markiert die Einheit mit dem wenigsten Leben und schlägt zu.
prism Wechselt zwischen zwei Elementen.
allyShield Gibt nahen Gegnern Schilde.
silence Bringt Helfer kurz zum Schweigen.
volley Schießt auf mehrere Einheiten zugleich.
pulse Sendet eine Welle über das ganze Feld.
rotate Seine Rüstung wechselt das Element. Dasselbe Element richtet wenig aus.
medics Ruft zwei Maschinen, die ihn reparieren.
armordrop Seine Rüstung fällt kurz. Das ist deine Chance.
@bt
B01 Wurzeln brechen durch eine markierte Bahn. Flächenschaden und eine gleichmäßige Aufstellung helfen.
B02 Seine Kristallrüstung erneuert sich oft. Triff ihn ohne Pause.
B03 Fang die schweren Schläge mit einem Wächter ab und triff aus der Ferne.
B04 Dampf füllt zwei Bahnen. Stell dich breit auf und nimm einen Helfer mit.
B05 Eisiger Atem bremst die Front. Ein reinigender Helfer und ein zäher Wächter halten stand.
B06 Eine Eiswand versperrt den Weg. Fernkampf und Flächenschaden kommen vorbei.
B07 Blitze springen zwischen dicht stehenden Einheiten. Verteile dich auf die Bahnen.
B08 Starker Wind drückt die Front zurück. Wächter und Heiler halten die Linie.
B09 Entferne den Fluch und heile Verletzte. In Phase zwei jagt er die Schwächsten.
B10 Er verschwindet zweimal und ruft Hilfe. Mische deine Klassen.
B11 Seine Rüstung wechselt das Element. Verlass dich nicht auf nur eines.
B12 Schalte die Reparaturmaschinen aus und schlag zu, wenn die Rüstung fällt.
@e
N01 Moosräuber
N02 Wurzelschild
N03 Sporenstreuer
N04 Dornenläufer
N05 Pilzling
N06 Sprossenschütze
N07 Efeujäger
N08 Panzerkäfer
N09 Wildhirte
N10 Klotzbrecher
N11 Aschearbeiter
N12 Schlackenpanzer
N13 Glutschleuderer
N14 Stahlläufer
N15 Dampfspinne
N16 Ofenwärter
N17 Nietenwächter
N18 Hitzeschatten
N19 Löter
N20 Kranarm
N21 Schneewächter
N22 Reifgolem
N23 Eisnadler
N24 Frostfuchs
N25 Kristallschale
N26 Frostweber
N27 Rissige Statue
N28 Schlittenfahrer
N29 Schneelaterne
N30 Gefrorener Helm
N31 Bogensoldat
N32 Ableitergolem
N33 Voltschütze
N34 Böenräuber
N35 Donnermöwe
N36 Wolkenseher
N37 Windschale
N38 Blitzkäfer
N39 Statikflicker
N40 Sturmglocke
N41 Nebelwache
N42 Fluchturm
N43 Schattenschütze
N44 Nachtspäher
N45 Zerbrochener Geist
N46 Leerengeist
N47 Maskenträger
N48 Dämmerstürmer
N49 Seelenbinder
N50 Spiegler
N51 Aetherbauer
N52 Kernschale
N53 Prismenpfeil
N54 Flussbote
N55 Fusionsbestie
N56 Verdorbenes Prisma
N57 Energieparasit
N58 Kernjäger
N59 Reparaturdrohne
N60 Resonanzhüter
EL01 Wurzelpanzer
EL02 Giftschale
EL03 Dornenhund
EL04 Hainpriester
EL05 Ascheschmied
EL06 Krangolem
EL07 Ofenhüter
EL08 Drucktank
EL09 Reifgeneral
EL10 Kristallmonster
EL11 Winterseher
EL12 Frostlanze
EL13 Magnetwärter
EL14 Bogensturm
EL15 Himmelsjäger
EL16 Donnerglocke
EL17 Der maskierte Graf
EL18 Seelenstrudel
EL19 Henker der Leere
EL20 Verlorener Schmied
EL21 Prismenwächter
EL22 Energiepatrouille
EL23 Fusionsbrecher
EL24 Aetherparasit
B01 Herrscher der Wurzeln
B02 Gartenprisma
B03 Geschmolzener Titan
B04 Auge des Ofens
B05 Eisdrache
B06 Reifkönigin
B07 Himmelsglocke
B08 Die Windmühle
B09 Der maskierte Schmied
B10 Verschlinger der Leere
B11 Aetherkern
B12 Der letzte Wächter
@@pact
calm Ruhiger Weg | Keine Zusatzregel.
rush Eiliger Weg | +20 Arkana. Zwei Wellen lang sind Gegner schneller.
repair Weg der Reparatur | Der Kern erhält +12 Leben.
bounty Weg der Beute | +70 Gold. Drei Wellen lang haben Gegner 8 % mehr Leben.
forge Weg des Handwerks | +25 Gold und +8 Arkana.
@why
orb Eigene Energie der Kugel
level Schmiedestufe
crystal Kristalle
surge Überschusskugel
forge Eigenheit der Schmiede
stone Zerbrochener Stein
twin Zwillingsanteil
split Teilungsanteil
prism Prisma
@err
phase Das geht gerade nicht.
gold Nicht genug Gold.
arkana Nicht genug Arkana.
orbCap Das Limit bezahlter Würfe dieser Welle ist erreicht.
inbox Stelle wartende Einheiten zuerst auf, verschmelze oder verkaufe sie.
noFree Die Gratiskugel dieser Welle ist verbraucht.
gone Das ist nicht mehr möglich.
max Schon auf höchster Stufe.
bag Deine Modultasche ist voll. Verkaufe oder setze eines ein.
affUsed Du hast das Element in dieser Welle schon gewechselt.
rule Die Regeln dieser Prüfung erlauben das nicht.
slot Dieser Platz ist noch nicht frei.
fieldFull Das Feld ist voll. Nimm eine Einheit in die Reserve.
reserveFull Die Reserve ist voll.
limit In dieser Welle nicht mehr möglich.
locked Dieser Platz ist gesperrt.
three Wähle drei gleiche Einheiten zum Verschmelzen.
mismatch Alle drei brauchen denselben Namen und dieselben Sterne.
last Deine letzte Einheit kannst du nicht verkaufen.
noUnits Stelle mindestens eine Einheit ins Feld.
loc Das passt dort nicht hin.
@line
base Wellenlohn
even Abwehranteil
elite Elite
boss Boss
clean Saubere Abwehr
@res
clear Alle Gegner sind besiegt.
core Der Kern wurde zerstört.
boss Der Boss blieb stehen.
timeout Die Zeit ist um, der Rest erreichte den Kern.
wipe Keine Einheit stand mehr, der Rest erreichte den Kern.
win Dreißig Wellen liegen hinter dir.
demo Du hast die letzte Welle der Demo geschafft.
quit Du hast den Lauf beendet.
@ach
bestWave Erreiche Welle {n}
runsDone Abgeschlossene Feldzüge: {n}
merges Verschmelzungen: {n}
maxOrbsCast Gelandete Kugeln aus einem Wurf: {n}
unitsFound Entdeckte Einheiten: {n}
orbsTotal Gelandete Kugeln insgesamt: {n}
bossKinds Verschiedene besiegte Bosse: {n}
tier3Kinds Verschiedene Module auf Stufe 3: {n}
star2Made Erhalte eine 2-Sterne-Einheit
star3Made Erhalte eine 3-Sterne-Einheit
star4Made Erhalte eine 4-Sterne-Einheit
star5Made Erhalte eine 5-Sterne-Einheit
star4Kinds Verschiedene Einheiten mit 4 Sternen: {n}
runStar4 4-Sterne-Einheiten in einem Lauf: {n}
runStar5 5-Sterne-Einheiten in einem Lauf: {n}
star5Kinds Verschiedene Einheiten mit 5 Sternen: {n}
win_easy Schließe den Feldzug auf Leicht ab
win_normal Schließe den Feldzug auf Normal ab
win_hard Schließe den Feldzug auf Schwer ab
win_nightmare Schließe den Feldzug auf Albtraum ab
win_cataclysm Schließe den Feldzug auf Sintflut ab
forgeWins Schließe den Feldzug mit {n} verschiedenen Schmieden ab
forgesOpen Schalte alle {n} Schmieden frei
mastery Bestandene Meisterprüfungen: {n}
@unl
chain6 Berühre 6 Kristalle mit einer Kugel.
elite2 Besiege 2 Eliten.
boss1 Besiege einen Boss.
boss3 Besiege 3 verschiedene Bosse.
boss5 Besiege 5 verschiedene Bosse.
star3 Erhalte eine 3-Sterne-Einheit.
star4 Erhalte eine 4-Sterne-Einheit.
units10 Entdecke 10 verschiedene Einheiten.
units20 Entdecke 20 verschiedene Einheiten.
voltSyn Aktiviere den Blitzbund.
merge10 Verschmelze 10-mal.
wave3 Erreiche Welle 3.
wave6 Erreiche Welle 6.
wave10 Erreiche Welle 10.
wave15 Erreiche Welle 15.
wave20 Erreiche Welle 20.
bossAsh Besiege einen Boss in den Aschegießereien.
orbs6 Lande 6 Kugeln aus einem Wurf oder spiele 15 Läufe.
returns20 Schicke Kugeln 20-mal nach oben oder besiege einen Boss in der Stadt der Leere.
merge20 Verschmelze 20-mal und besiege einen Boss in den Gärten.
bossFrost Besiege einen Boss in der Gefrorenen Feste.
syn5run10 Aktiviere 5 verschiedene Bünde und spiele 10 Läufe.
forge3win Schließe den Feldzug mit 3 verschiedenen Schmieden ab.
win1 Schließe einen Feldzug ab.
biomeAsh Besiege einen Boss oder spiele 3 Läufe.
biomeStorm Besiege 2 verschiedene Bosse oder spiele 5 Läufe.
biomeVoid Erreiche Welle 21 oder spiele 8 Läufe.
diff Schließe den Feldzug auf {d} ab.
scen Bestehe zuerst {n} Prüfungen oder erreiche Welle {w}.
@ui
tagline Kugeln werfen. Einheiten verschmelzen. Den Kern schützen.
continue Weiterspielen
newRun Neuer Lauf
collection Sammlung
mastery Meisterschaft
settings Einstellungen
credits Über das Spiel
help Spielanleitung
back Zurück
close Schließen
ok OK
cancel Abbrechen
confirm Bestätigen
next Weiter
skip Überspringen
start Start
on An
off Aus
free Gratis
new Neu
locked Gesperrt
maxed Max.
level Stufe {n}
xp {a} / {b} EP
offline Offline spielbar
waveN Welle {n}
waveOf Welle {n} / {m}
core Kern
gold Gold
arkana Arkana
pause Pause
paused Pausiert
resume Fortsetzen
quitRun Lauf beenden
saveExit Speichern und verlassen
quitAsk Der Lauf endet und deine Ergebnisse werden gespeichert. Beenden?
speed Tempo {n}×
speedTip Kampftempo. Ändert nichts am Ausgang.
chooseMode Modus wählen
difficulty Schwierigkeit
forge Schmiede
affinity Element
affinityTip Eine Kugel ohne Kristallkontakt ruft eine Einheit dieses Elements. Einmal pro Welle wechselbar.
strategy Zielklasse
strategyTip Bestimmt deine Starteinheit. Das Portal dieser Klasse leuchtet auf dem Brett.
seed Laufcode
seedTip Derselbe Code gibt dieselben Wellen und denselben Laden. Leer lassen für Zufall.
startRun Lauf starten
overwrite Du hast einen gespeicherten Lauf. Ein neuer Lauf beendet ihn.
tutorialRun Mit Einführung starten
enemies Gegner: {n}
enemiesTitle Diese Welle
nextWave Nächste Welle
flankWarn Einige Gegner greifen von hinten an
bossIn Boss: {n}
launch Kugel fallen lassen
aimHint Auf der Schiene ziehen, dann loslassen
oddsTitle Wahrscheinliches Ergebnis
oddsNote 60 Probewürfe von dieser Stelle. Der echte weicht leicht ab.
energy Energie
energyRange Energie {a}–{b}
orbsLeft Bezahlte Würfe {n}/{m}
noOrbs Keine Kugel mehr übrig. Im Laden gibt es Nachschub.
chaosHeavy Diese Kugel wird sich schwer verhalten
chaosSurge Diese Kugel wird überschäumen
castResult Gerufen
castReason Warum dieses Ergebnis?
whyCharge Höchste Ladung: {el}
whyTie Gleichstand, also gewinnt dein Element
whyAff Kein Kristall berührt: dein Element
energyTable Unter 18: 1 Einheit. 18: 2 Einheiten. 32: eine 2★. 50: eine 2★ und 2 Einheiten. 76: eine 3★ (ab Region 2).
skipCast Zum Ergebnis
battle Kampf starten
battleOn Kampf läuft
shop Laden
tabOrb Kugeln
tabUnit Einheiten
tabMod Module
tabUp Ausbau
buy Kaufen
sell Verkaufen
sellFor Verkaufen: {n} Gold
sellForA Verkaufen: {n} Arkana
refresh Auffrischen
refreshLeft Auffrischungen {n}/{m}
roleFilter Nach Klasse filtern (einmal pro Welle)
allRoles Alle
soldOut Gekauft
owned Du besitzt {n}
upgrade Ausbauen
upgradeTo Auf Stufe {n} ausbauen
openSlot Neuen Modulplatz öffnen
moreField Feldplätze +1
moreReserve Reserveplätze +2
placeMod Platz wählen
bagTitle Tasche
bagEmpty Die Tasche ist leer
perOrb {n} pro Kugel
perCast {n} pro Wurf
perWave {n} pro Welle
modTier Stufe {n}
field Feld {n}/{m}
reserve Reserve {n}/{m}
inbox Wartend
inboxHint Die Reserve ist voll. Verschmelze, verkaufe oder schaffe Platz.
merge Verschmelzen
mergeAll Alle verschmelzen
mergeAsk Verbraucht {n} Einheiten und schafft {m} neue.
mergeReady Bereit zum Verschmelzen: {n}
mergePick Wähle, wo sie bleibt
toField Ins Feld
toReserve In die Reserve
pickSlot Wähle einen Platz im Feld
undo Aufstellung zurücknehmen
hp Leben
atk Angriff
rate Tempo
armor Rüstung
range Reichweite
move Bewegung
dps Schaden pro Sekunde
skill Fähigkeit
bonds Bünde
bondsTip Es zählen verschiedene Einheiten im Feld, Doppelte nicht.
noBonds Stelle zwei verschiedene Einheiten eines Elements oder einer Klasse auf.
doctrine Angriffsvorrang
starN Sterne: {n}
perSec {n} pro s
cooldown Alle {n} s
result Lauf beendet
won Welle gewonnen
lostWave Die Welle brach durch und traf den Kern
runLost Der Kern ist gefallen
bossLost Der Boss war nicht aufzuhalten
runWon Feldzug abgeschlossen
demoWon Demo abgeschlossen
coreLoss Kern −{n}
coreHeal Kern +{n}
time Zeit {n} s
dealt Verursachter Schaden
taken Erlittener Schaden
healed Heilung
kills Besiegt
uptime Standzeit
reactions Reaktionen
total Gesamt
unitReport Einheitenbericht
choosePassive Wähle eine Kraft
choosePassiveTip Sie bleibt dir bis zum Ende des Laufs.
stackN {n}/{m}
rel Passt zu deinem Trupp
chooseChapter Wähle deinen Weg
chapterTip Der Kern wird repariert, dann beginnt eine neue Region.
goEndless Endlos weiterspielen
finish Belohnung holen
again Neuer Lauf
sameSeed Gleichen Code spielen
toMenu Hauptmenü
bestUnit Stärkste Einheit
bestStar Höchster Stern
mergesN Verschmelzungen {n}
orbsN Gelandete Kugeln {n}
waveReached Erreichte Welle
newRecord Neuer Rekord
newUnlock Neu freigeschaltet
newAch Neue Erfolge
newAch1 Neuer Erfolg
rewards Belohnungen
goal Ziel
goalDone Ziel erreicht
goalFail Ziel verfehlt
passed Bestanden
units Einheiten
orbs Kugeln
modules Module
passives Kräfte
foes Gegner
forges Schmieden
achievements Erfolge
records Rekorde
profile Profil
unknown Noch nicht entdeckt
bestWave Beste Welle
playedRuns Gespielte Läufe
wonRuns Abgeschlossene Feldzüge
timePlayed Zeit im Kampf
filterAll Alle
abilities Fähigkeiten
phase1 Phase 1
phase2 Phase 2
appears Region
usedN {n}-mal benutzt
today Heute: {d}
bestToday Bestes heute: {n}
tries Versuche: {n}
sfx Effekte
music Musik
mute Ton aus
fsOn Vollbild
fsOff Vollbild beenden
fsNo Dieser Browser erlaubt kein Vollbild. Bei einer Webadresse hilft „Zum Home-Bildschirm“.
motion Weniger Bewegung
motionSys Wie im System
shake Bildschirmbeben
flash Trefferblitz
dmgNums Schadenszahlen
contrast Hoher Kontrast
autoMerge Automatisch verschmelzen
amOff Aus
amReserve Nur Reserve
amAll Auch im Feld
quality Bildqualität
qAuto Automatisch
qLow Niedrig
qMid Mittel
qHigh Hoch
language Sprache
controls Tasten
pressKey Taste drücken
resetKeys Tasten zurücksetzen
k.cast Kugel fallen lassen
k.battle Kampf starten
k.pause Pause
k.left Nach links zielen
k.right Nach rechts zielen
k.s1 Tempo 1×
k.s2 Tempo 2×
k.s3 Tempo 3×
k.shop Laden
k.merge Alle verschmelzen
data Spielstand
export Exportieren
import Importieren
exportDone Deine Spielstanddatei ist bereit.
saveTextTip Falls Dateien hier blockiert sind, kopiere diesen Text und bewahre ihn auf.
copy Kopieren
copied Kopiert.
saveFile Als Datei sichern
pickFile Datei wählen
loadTextTip Füge deinen gesicherten Text hier ein oder wähle die Datei.
importAsk Dein jetziger Fortschritt wird durch die Datei ersetzt. Fortfahren?
importBad Die Datei war nicht lesbar. Dein Fortschritt ist unverändert.
importDone Spielstand geladen.
resetAll Fortschritt löschen
reset1 Dein ganzer Fortschritt, deine Sammlung und dein gespeicherter Lauf werden gelöscht.
reset2 Letzte Frage: wirklich alles löschen?
saveOff Dieser Browser kann nichts speichern. Beim Schließen der Seite geht der Fortschritt verloren.
saveFixed Der Spielstand war beschädigt, die letzte Sicherung wurde geladen.
saveLost Der Spielstand war nicht lesbar. Ein neues Profil wurde angelegt.
fullGame Vollversion
demoLabel Demo
demoGate Das gibt es in der Vollversion.
demoEnd Die ersten zehn Wellen sind geschafft. In der Vollversion warten fünf weitere Regionen, acht Schmieden und alle Modi.
buyFull Vollversion freischalten
restore Kauf wiederherstellen
noStore In dieser Fassung ist kein Laden angebunden.
storePending Der Kauf wartet auf Freigabe.
storeCancelled Der Kauf wurde nicht abgeschlossen.
storeNothing Kein früherer Kauf gefunden.
storeError Der Laden ist nicht erreichbar. Versuch es gleich noch einmal.
devBuild ENTWICKLUNGSFASSUNG
devDemo Wie die Demo verhalten
creditsBody Entwurf, Code, Bilder und Töne entstanden eigens für dieses Spiel. Es wurden keine fremden Bilder, Schriften, Musikstücke oder Aufnahmen verwendet. Es werden keine persönlichen Daten gesammelt; dein Fortschritt bleibt auf diesem Gerät.
rotate Dreh dein Gerät zum Spielen quer.
sandbox Testgelände
sbSkip Zu Welle
sbBoss Bosswelle
sbBiome Region
sbReset Gelände zurücksetzen
sbInfo Messwerte
sbAll Alle Kugeln
sbFoe Gegner wählen
miss Verfehlt
block Geblockt
phaseUp ZWEITE PHASE
eliteIn ELITE
bossComing BOSS
readyBoss {b} naht
hintMerge Drei gleiche Einheiten sind bereit
tut1 Zieh auf der Schiene zum Zielen und lass die Kugel fallen. Die erste geht auf uns.
tut2 Das Portal bestimmt die Klasse, die Kristalle das Element, die Energie die Sterne.
tut2b Lass noch eine fallen. Die dritte passende Einheit fehlt noch.
tut3 Drei gleiche Einheiten werden zu einer mit einem Stern mehr. Verschmelze sie!
tut4 Zieh die Einheit auf einen leuchtenden Platz oder tippe sie an und wähle einen. Wächter nach vorn, Fernkämpfer nach hinten.
tut5 Starte den Kampf. Deine Einheiten kämpfen selbst; du schaust zu und wählst das Tempo.
tut6 Im Laden gibt es Kugeln, Einheiten und Module. Module erweitern dein Brett, Gold dein Heer.
tut7 Mit Arkana baust du Module aus oder öffnest Plätze. Die Schmiede gehört jetzt dir.
tutSkip Einführung überspringen
tutReplay Einführung wiederholen
tutDone Einführung geschafft. Frohes Schmieden!
help1 Lass eine Kugel fallen: Portal gibt die Klasse, Kristalle das Element, Energie die Sterne.
help2 Verschmelze drei Einheiten mit gleichem Namen und gleichen Sternen. Höchste Stufe: 5 Sterne.
help3 Verschiedene Einheiten eines Elements oder einer Klasse bilden Bünde.
help4 Treffen zwei verschiedene Effekte auf einen Gegner, entsteht eine Reaktion.
help5 Rote Flächen erscheinen vor dem Einschlag. Stell dich danach auf.
help6 Der Kern heilt zwischen Wellen nicht. Bosse und neue Regionen reparieren ihn.
fps Bild {n} ms
power Kraft {n}
plusE +{n} Energie
bootErr Das Spiel konnte nicht starten. Lade die Seite neu.
discovered Entdeckt {n}/{m}
stat.speed Tempo
stat.role Klasse
`;
