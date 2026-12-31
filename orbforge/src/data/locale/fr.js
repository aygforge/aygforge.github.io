export const FR = `
#el Feu / Glace / Foudre / Nature / Terre / Eau / Lumière / Ombre
#elp Braise / Givre / Arc / Épine / Roche / Marée / Aube / Nuit
#role Gardien / Guerrier / Tireur / Mage / Assassin / Soutien
#u.guard Sentinelle de scories / Bouclier de givre / Paratonnerre / Gardien d’écorce / Rempart de basalte / Rempart des marées / Autel de saphir / Rempart de nuit
#u.warrior Hache de braise / Griffe de gel / Trancheur d’arc / Épée d’épines / Fendeur de roc / Lame du courant / Maître de l’aube / Lame de nuit
#u.archer Archer de braise / Aiguille de glace / Lancier volt / Lanceur de graines / Fronde à galets / Archer des vagues / Chasseur de rayons / Archer de brume
#u.mage Tisseur de flammes / Ingénieur du givre / Voyant des orages / Tisseur de spores / Maître cristallier / Sage des marées / Voyant du prisme / Tisseur d’ombre
#u.assassin Spectre de charbon / Trace froide / Éclaireur d’étincelles / Ombre d’épines / Pierre brisée / Spectre du flot / Lame de lueur / Crépuscule
#u.support Guérisseur de braise / Manteau de glace / Technicien volt / Gardien des pousses / Réparateur runique / Médecin de l’eau / Porte-lanterne / Prêtre de nuit
#skn Rempart : {e} / Taillade : {e} / Tir : {e} / Explosion : {e} / Bond : {e} / Soin : {e}
#diff Facile / Normal / Difficile / Cauchemar / Déluge
#r Conduction / Fracas / Feu follet / Gel profond / Éclat solaire / Déclin / Vapeur / Éclipse
#st Brûlure / Froid / Choc / Poison / Fissure / Trempé / Malédiction / Marque de lumière / Vapeur / Déclin / Éclipse
#title Apprenti / Compagnon / Chauffeur / Maître fondeur / Ouvrier des runes / Maître forgeron / Architecte de l’Aether / Le dernier forgeron
#arch Fantassin / Lourd / À distance / Coureur / Lanceur de sorts / Soutien
#fam Cristal / Énergie / Géométrie / Cycle / Fusion / Tactique
#pfam Économie / Énergie / Physique / Charge d’élément / Fusion d’unités / Combat de classe / Combat d’élément / Défense / Arkana / Hybride
#doc Équilibré / Blindés d’abord / Tireurs d’abord
#wk Normal / Élite / Boss
#m Cristal de braise / Cristal de givre / Cristal d’étincelle / Cristal de fleur / Cristal de pierre / Cristal de marée / Cristal d’aube / Cristal d’ombre / Double lentille / Neutraliseur / Condensateur / Résonateur / Dynamo / Contrepoids / Bobine d’arc / Concentrateur / Batterie / Trop-plein / Banque de charge / Trempeur / Ailette gauche / Ailette droite / Rebondisseur / Coussin / Aimant / Répulseur / Rampe / Rouleau / Porte à sens unique / Frein / Séparateur / Miroir jumeau / Porte d’écho / Ascenseur / Ressort de retour / Couveuse / Relais / Lien fraternel / Décanteur / Lentille de secours / Infuseur de braise / Infuseur de givre / Infuseur d’orage / Infuseur de fleur / Infuseur de pierre / Infuseur de marée / Infuseur d’aube / Infuseur d’ombre / Mélangeur à prisme / Lentille focale / Puce de récupération / Sceau de fonderie / Balise d’éclaireur / Marque d’artisan / Clé de gardien / Clé de tireur / Clé de soutien / Relais sauvage / Balise de fusion / Surcharge
@mt
crystal Au contact : +{v} de charge {el} et +2 énergie.
secondEl +{v} de charge pour le deuxième élément le plus fort de l’orbe.
neutralize Change la charge la plus faible en énergie (jusqu’à {v}).
energy Au contact : +{v} énergie.
resonate Chaque cristal touché à la suite donne +{v} énergie.
fastE +{v} énergie si l’orbe arrive vite.
heavyE +{v} énergie si un orbe lourd le touche.
metalE +{v} énergie à chaque contact avec un module en métal.
slowE +{v} énergie si l’orbe passe lentement.
batteryE Le premier orbe de la vague démarre avec +{v} énergie.
overflowE +{v} énergie si l’orbe en a plus de {min}.
bankE Garde jusqu’à {v} énergie en trop pour le lancer suivant.
tripleE +{v} énergie dès que l’orbe a touché 3 cristaux différents.
pushL Projette l’orbe vers la gauche.
pushR Projette l’orbe vers la droite.
bounceUp Fait rebondir l’orbe vers le haut.
cushion Ralentit l’orbe, les portails sont plus faciles à viser.
attract Attire les orbes proches.
repel Repousse les orbes proches.
ramp Fait glisser l’orbe vers le centre du plateau.
roller Accélère l’orbe dans sa direction.
gate Ouverte par le haut seulement ; un orbe venu d’en bas repart. Le passage donne +{v} énergie.
brake Ralentit un orbe rapide à {v} au plus.
split Libère un orbe jumeau avec {share} % de l’énergie.
mirror Coupe l’orbe en deux moitiés égales qui se séparent.
echoUp Renvoie l’orbe une fois vers le haut.
lift Remonte un orbe qui a moins de {v} énergie.
spring Lance l’orbe vers le haut comme un ressort.
hatch Fait éclore un petit orbe jumeau un instant plus tard.
relayE Chaque orbe né d’une division reçoit +{v} énergie.
sibling +{v} énergie quand les deux jumeaux atteignent un portail.
decantE +{v} énergie à chaque retour de l’orbe.
rescueE Un orbe coincé est guidé vers ta classe visée et reçoit +{v} énergie.
infuse Change la charge la plus faible en {el} et ajoute +{v}.
prismMix +{v} de charge pour les deux éléments les plus forts.
focus +{v} de charge pour ton élément choisi.
salvage +{v} Or pour chacun des deux premiers contacts différents.
seal Un orbe qui arrive avec {min} énergie ou plus rapporte +{v} Or.
scout Un orbe qui arrive dans ta classe visée rapporte +{v} Or.
artisan Le premier lancer après une victoire sur une élite donne +{v} Arkana (une fois par région).
keyRole Un orbe dans le portail {role} reçoit +{v} énergie.
wildPush Pousse l’orbe vers la classe que tu possèdes le moins.
mergeBeacon +{v} énergie si tu possèdes déjà l’unité invoquée.
overload Après {min} chocs, l’orbe reçoit +{v} énergie et atterrit.
@@orb
ORB01 Orbe normal | Simple et fiable. Un est offert à chaque vague.
ORB02 Orbe lourd | Lourd, il rebondit peu. Brise les pierres : +5 énergie chacune.
ORB03 Orbe d’écho | Libère un jumeau au premier cristal ou module de cycle touché.
ORB04 Orbe fantôme | Traverse les deux premiers clous mais récolte toujours les cristaux.
ORB05 Orbe magnétique | Attiré par les modules en métal proches.
ORB06 Orbe de feu | Démarre avec 8 de charge de feu.
ORB07 Orbe prismatique | À l’arrivée, +2 énergie pour tes deux éléments les plus forts.
ORB08 Orbe du chaos | Se comporte en orbe lourd ou débordant. Tu sais lequel avant de lancer.
ORB09 Orbe de glace | Démarre avec 8 de charge de glace et tombe plus lentement.
ORB10 Orbe débordant | Chacun des trois premiers cristaux donne +2 énergie.
ORB11 Orbe d’ancre | Dévie à peine. Les ailettes le poussent plus fort.
ORB12 Orbe jumeau | Tombe en deux petits jumeaux qui se partagent l’énergie.
@@f
F01 Forge antique | Plateau équilibré. Démarre avec Condensateur, Ailette gauche et Lentille focale.
F02 Forge de magma | Les orbes lourds reçoivent +4 énergie. Un lit moelleux occupe le centre.
F03 Forge d’orage | Les orbes nés d’une division reçoivent +4 énergie. Le rail est étroit.
F04 Forge du néant | Les orbes qui remontent reçoivent +1 énergie. La descente est longue et sinueuse.
F05 Forge de vie | Le premier orbe démarre avec +2 de charge de nature. Beaucoup de clous, peu de vitesse.
F06 Forge de cristal | Les orbes dévient moins et rebondissent moins.
F07 Forge du soleil | Le premier orbe démarre avec +2 de charge de lumière. Une porte est à l’envers.
F08 Forge du chaos | +1 de charge aux deux éléments les plus forts. Les angles tordus gênent la visée.
@@b
garden Jardins oubliés | Les racines ont enlacé les rouages. La première étincelle de la forge est née ici.
ash Fonderies de cendre | Les chaudrons bouillent encore, mais plus personne ne les surveille.
frost Citadelle gelée | Le souffle des derniers compagnons flotte encore dans la glace.
storm Îles de l’orage | Entre les ponts brisés, seule la foudre voyage encore.
void Cité du néant | Chaque nom oublié attend ici derrière un masque.
core Cœur du monde | Le cœur de l’Aether bat encore. Il est temps de le reforger.
@@mode
campaign Campagne | Trois régions, trente vagues, trois boss.
endless Sans fin | Des vagues qui ne s’arrêtent jamais. Jusqu’où pousseras-tu ton record ?
daily Partie du jour | Plateau et règles fixes pour aujourd’hui. Le jour change à minuit UTC ; les records restent sur cet appareil.
mastery Maîtrise | 30 courtes épreuves, chacune avec un seul but.
sandbox Terrain d’essai | Ressources illimitées, essais libres. N’apporte aucune progression.
@@s
S01 Première garde | Gagne 5 vagues.
S02 Trois en un | Fusionne 3 fois et passe la vague 6.
S03 Deux racines | Garde 2 liens d’élément actifs en même temps.
S04 Clôture solide | Gagne 5 vagues sans dégât au cœur.
S05 Quatre sentinelles | Bats le boss avec 4 unités au plus sur le terrain.
S06 Quatre flammes | Place 4 unités de feu différentes.
S07 Main lourde | Lance l’Orbe lourd 5 fois.
S08 Salle des chaudières | Déclenche la réaction Vapeur 3 fois.
S09 Travail soigné | Amène un module au rang 3.
S10 Contre la montre | Bats le boss en 60 secondes.
S11 Double givre | Place 2 unités de glace différentes et passe la vague 7.
S12 Tempête de verre | Déclenche la réaction Fracas 5 fois.
S13 Mains chaudes | Soigne 3 fois avec des Soutiens.
S14 Incassable | Finis la vague 5 avec au moins 80 points de vie au cœur.
S15 Armée modeste | Bats le boss sans unité au-dessus de 2 étoiles.
S16 Averse | Fais arriver 6 orbes en un seul lancer. Les orbes partent avec +18 énergie.
S17 Conducteur | Déclenche la réaction Conduction 5 fois.
S18 Quatre arcs | Place 4 Tireurs.
S19 Polyvalent | Utilise 3 familles de modules à la fois.
S20 Deux portes | Garde au moins 2 couloirs étanches pendant la vague du boss.
S21 Boomerang | Fais remonter des orbes 5 fois.
S22 Murmure | Applique 4 malédictions.
S23 Soleil noir | Déclenche la réaction Éclipse 3 fois.
S24 Bourse vide | Gagne 6 vagues en dépensant 100 Or au plus.
S25 Entre chien et loup | Bats le boss avec 3 unités d’ombre et 2 de lumière sur le terrain.
S26 Quatre métiers | Garde 4 liens de classe actifs en même temps.
S27 Cinq couleurs | Place 5 éléments différents.
S28 La quatrième étoile | Obtiens une unité 4 étoiles par fusion.
S29 Orbe plein | Atteins 50 énergie avec un seul orbe. Les orbes partent avec +18 énergie.
S30 Les quatre derniers | Bats le dernier boss avec 4 unités au plus sur le terrain.
@@p
P001 Libre-échange | L’Orbe normal coûte {v} Or de moins.
P002 Chaudronnier | +{v} Or à chaque vague.
P003 Prime d’élite | +{v} Or pour une vague d’élite gagnée.
P004 Part du boss | +{v} Or pour un boss battu.
P005 Récupération | Les unités se vendent {v} % plus cher.
P006 Victoire nette | +{v} Or si le cœur ne subit aucun dégât.
P007 Dépense mesurée | +{v} Or avec un seul lancer payant au plus par vague.
P008 Tour d’établi | Un renouvellement de boutique offert par vague.
P009 Épargne | +{v} Or si tu as 100 Or à la fin de la vague.
P010 Fin acheteur | Le premier orbe payant de la vague coûte {v} Or de moins.
P011 Première étincelle | Chaque orbe démarre avec +{v} énergie.
P012 Contact rapide | Les deux premiers chocs rapides sur un clou donnent +{v} énergie chacun.
P013 Contact lent | Le premier choc lent sur un clou donne +{v} énergie.
P014 Haute tension | +{v} énergie quand un orbe atteint 25 énergie.
P015 Accord parfait | +{v} énergie après 3 cristaux touchés.
P016 Première porte | Le premier orbe arrivé de la vague reçoit +{v} énergie.
P017 Courant faible | Un orbe qui arrive avec moins de 12 énergie reçoit +{v}.
P018 Tir matinal | Le premier lancer de la vague démarre avec +{v} énergie.
P019 Industrie lourde | Les orbes lourds reçoivent +{v} énergie.
P020 Courant circulaire | +{v} énergie à chaque retour de l’orbe.
P021 Main sûre | Les orbes dévient {v} % de moins.
P022 Rail large | Ajoute deux positions de lancer.
P023 Rebond vif | Le premier rebond est {v} % plus fort.
P024 Coque huilée | Les orbes lourds perdent {v} % de vitesse en moins dans l’air.
P025 Voile fin | L’Orbe fantôme traverse un clou de plus.
P026 Champ puissant | Les aimants attirent {v} % plus fort.
P027 Premier élan | Le premier module touché accélère l’orbe de {v} %.
P028 Secours rapide | Les orbes coincés sont guidés plus tôt.
P029 Jeune jumeau | Le premier orbe né d’une division reçoit +{v} énergie.
P030 Circuit fermé | Chaque retour donne encore +{v} énergie.
P031 Veine de feu | Le premier cristal de feu donne +{v} de charge.
P032 Veine de glace | Le premier cristal de glace donne +{v} de charge.
P033 Veine de foudre | Le premier cristal de foudre donne +{v} de charge.
P034 Veine de nature | Le premier cristal de nature donne +{v} de charge.
P035 Veine de terre | Le premier cristal de terre donne +{v} de charge.
P036 Veine d’eau | Le premier cristal d’eau donne +{v} de charge.
P037 Veine de lumière | Le premier cristal de lumière donne +{v} de charge.
P038 Veine d’ombre | Le premier cristal d’ombre donne +{v} de charge.
P039 Double résonance | +{v} énergie quand deux éléments sont presque égaux.
P040 Focalisation | Chaque orbe démarre avec {v} de charge de ton élément.
P041 Caserne en plus | +{v} place de réserve.
P042 Prime de fusion | La première fusion de la vague rapporte +{v} Or.
P043 Troisième étoile | Ta première fusion 3 étoiles donne +{v} Arkana.
P044 Quatrième étoile | Ta première fusion 4 étoiles donne +{v} Or.
P045 Cinquième étoile | Ta première fusion 5 étoiles répare le cœur de {v}.
P046 Appel de famille | Un orbe qui correspond à une de tes unités reçoit +{v} énergie.
P047 Premier marché | La première vente de la vague rapporte +{v} Or.
P048 Trois métiers | Avec 3 classes sur le terrain, places de terrain +{v}.
P049 Six couleurs | Avec 6 éléments sur le terrain, places de réserve +{v}.
P050 Vétéran | Les unités 2 étoiles ont +{v} % de vie.
P051 Armure épaisse | Les Gardiens ont +{v} % de vie.
P052 Bouclier prêt | Les Gardiens commencent avec {v} de bouclier.
P053 Acier affûté | Les Guerriers ont +{v} % d’attaque.
P054 Premier coup | Le premier coup d’un Guerrier inflige +{v} % de dégâts.
P055 Longue portée | Les Tireurs ont +{v} de portée.
P056 Œil perçant | Les Tireurs ont +{v} points de chance critique.
P057 Incantation rapide | Les Mages lancent leurs sorts {v} % plus tôt.
P058 Large explosion | Les zones des Mages sont {v} % plus larges.
P059 Pas d’ombre | Les Assassins attaquent {v} % plus vite.
P060 Maître guérisseur | Soins des Soutiens +{v} %.
P061 Braises vives | Dégâts de brûlure +{v} %.
P062 Froid mordant | Le froid ralentit de {v} points de plus.
P063 Longue chaîne | L’éclair en chaîne saute sur +{v} cible.
P064 Poison profond | Dégâts de poison +{v} %.
P065 Peau de pierre | Les unités de terre ont +{v} d’armure.
P066 Première pluie | Le premier soin d’eau de la vague rend +{v}.
P067 Bouclier éclatant | Les barrières de lumière sont {v} % plus fortes.
P068 La nuit se nourrit | Les unités d’ombre récupèrent {v} % des dégâts infligés.
P069 Réaction vive | Les réactions se produisent {v} % plus souvent.
P070 Première réaction | La première réaction du combat inflige +{v} % de dégâts.
P071 Cœur robuste | Vie maximale du cœur +{v}.
P072 Réparation de région | Une nouvelle région répare {v} de plus au cœur.
P073 Rangs prêts | La première ligne commence avec {v} de bouclier.
P074 Double verrou | La première percée de la vague inflige {v} % de dégâts en moins.
P075 Dernier rideau | Sous la moitié de sa vie, le cœur commence avec {v} de bouclier.
P076 Chasseur de géants | Les boss infligent {v} % de dégâts en moins.
P077 Savoir des élites | Le premier coup d’une élite sur chaque unité est {v} % plus faible.
P078 Mains propres | Les Soutiens retirent les effets nuisibles {v} fois par vague.
P079 Bannière tombée | Quand la première ligne perd une unité, les autres gagnent {v} de bouclier.
P080 Dernière sentinelle | La dernière unité debout a +{v} % d’attaque.
P081 Veine d’élite | +{v} Arkana pour une vague d’élite gagnée.
P082 Veine de boss | +{v} Arkana pour un boss battu.
P083 Première commande | Le premier module de chaque région coûte {v} Arkana de moins.
P084 Première amélioration | La première amélioration de chaque région coûte {v} Arkana de moins.
P085 Premier socle | Le premier emplacement de chaque région coûte {v} Arkana de moins.
P086 Seconde main | Les modules se vendent {v} points plus cher.
P087 Trois familles | Avec 3 familles de modules, le premier orbe de la vague reçoit +{v} énergie.
P088 Socle vide | Avec un emplacement vide, l’orbe offert reçoit +{v} énergie.
P089 Chef-d’œuvre | Le premier contact d’un module de rang 3 donne +{v} énergie.
P090 Outils neufs | Le premier contact d’un module fraîchement posé donne +{v} énergie.
P091 Lumière d’étoile | Avec une unité 3 étoiles, le cœur récupère {v} par vague.
P092 Quatre classes | Avec 4 classes sur le terrain, attaque +{v} %.
P093 Quatre éléments | Avec 4 éléments sur le terrain, vie +{v} %.
P094 Un de chaque | Sans doublon sur le terrain, déplacement +{v} %.
P095 Rangs ordonnés | Avec 2 unités devant et 2 derrière, l’avant gagne un bouclier de {v} % de sa vie.
P096 Première chasse | La première élite de la partie rapporte +{v} Or.
P097 Contact du boss | La première unité touchée par un boss gagne {v} de bouclier.
P098 Abondance | Un orbe qui arrive avec 50 énergie rapporte +{v} Or.
P099 Protéger le faible | L’unité avec le moins de vie commence avec {v} de bouclier.
P100 Triple réaction | Si 3 réactions différentes ont lieu, le prochain premier orbe reçoit +{v} énergie.
@tw
burn2 Brûle les ennemis touchés. Double brûlure à 3 étoiles, zone de feu à 4.
chill Refroidit les ennemis touchés. Trois froids gèlent.
chain La foudre saute sur un ennemi proche et lui inflige un choc.
poison Empoisonne les ennemis touchés. Double poison à 3 étoiles.
fracture Fissure l’armure des ennemis touchés.
tide Trempe les ennemis et soigne un peu l’allié le plus blessé.
barrier Laisse une marque de lumière et protège l’allié le plus blessé.
drain Maudit et récupère une partie des dégâts en vie.
zeal L’allié soigné frappe plus fort pendant 4 secondes.
frostveil Protège l’allié soigné et refroidit les ennemis autour de lui.
overclock L’allié soigné attaque plus vite pendant 4 secondes.
regrowth Le soin continue pendant 3 secondes.
harden L’allié soigné gagne de l’armure pendant 4 secondes.
twinheal Soigne aussi un deuxième blessé.
halo Donne à l’allié soigné une barrière de lumière.
siphon Vole de la vie à l’ennemi le plus proche et la transmet.
@skd
guard Attire les ennemis proches et gagne un bouclier.
warrior Tranche deux ennemis à la fois.
archer Tire avec force sur une cible éloignée.
mage Déclenche une explosion autour de la cible.
assassin Bondit sur les lanceurs de sorts, soutiens et tireurs à l’arrière, puis esquive 3 coups.
support Soigne l’allié le plus blessé.
@sk3
guard 3 étoiles : donne aussi un bouclier aux alliés proches.
warrior 3 étoiles : tranche trois ennemis à la fois.
archer 3 étoiles : la flèche traverse deux ennemis de plus.
mage 3 étoiles : l’explosion résonne une fois.
assassin 3 étoiles : préfère les ennemis affaiblis.
support 3 étoiles : retire les effets nuisibles de l’allié.
@sk5
guard 5 étoiles : protège les alliés proches pendant 3 secondes.
warrior 5 étoiles : envoie une onde de choc vers l’avant.
archer 5 étoiles : fait pleuvoir des flèches sur cinq cibles.
mage 5 étoiles : lâche une énorme explosion sur la foule.
assassin 5 étoiles : frappe trois fois, puis se replie.
support 5 étoiles : donne barrière et vie à tous les alliés.
@esyn
fire.0 Dégâts +10 %
fire.1 La brûlure dure 1 s de plus
fire.2 Une petite explosion toutes les 8 s
ice.0 Ralentissement +5 points
ice.1 Gèle 15 % plus tôt
ice.2 Un large ralentissement toutes les 12 s
volt.0 Vitesse d’attaque +8 %
volt.1 Chaîne +1 cible
volt.2 Un coup d’orage toutes les 10 s
nature.0 Soins +8 %
nature.1 Le poison dure 1 s de plus
nature.2 Une racine alliée toutes les 15 s
earth.0 Armure +5
earth.1 12 de bouclier au départ
earth.2 Une secousse toutes les 12 s
water.0 Soins +10 %
water.1 1 purification par vague
water.2 Une marée de soin toutes les 12 s
light.0 8 de bouclier au départ
light.1 Dégâts +5 %
light.2 15 de bouclier toutes les 15 s
shadow.0 Vol de vie +5 %
shadow.1 Malédiction +5 points
shadow.2 Un éclat spectral toutes les 12 s
@rsyn
guard Vie des Gardiens +{v} %
warrior Attaque des Guerriers +{v} %
archer Critique des Tireurs +{v} points
mage Recharge des Mages −{v} %
assassin Dégâts à la première cible +{v} %
support Soins +{v} %
@rd
conduct Trempé + Choc : l’électricité saute sur deux ennemis proches.
shatter Froid + Fissure : gros dégâts, la glace se brise.
wildfire Poison + Brûlure : les flammes gagnent deux ennemis.
deepfreeze Trempé + Froid : l’ennemi gèle pendant 1 seconde.
sunburst Marque de lumière + Brûlure : dégâts de lumière tout autour.
decay Malédiction + Poison : dégâts et moins d’armure pendant 3 secondes.
steam Brûlure + Trempé : l’ennemi rate plus souvent pendant 2 secondes.
eclipse Marque de lumière + Malédiction : l’ennemi subit 10 % de dégâts en plus pendant 2 secondes.
@ab
pack Trois fantassins groupés avancent plus vite.
taunt Attire les combattants au corps à corps.
statusHit Ses coups infligent : {st}.
sprint Accélère de temps en temps.
deathZone Laisse une zone de poison en mourant.
doubleShot Tire deux flèches tous les 4 tirs.
snare Immobilise une unité tous les 5 coups.
frontArmor Blindé contre les attaques de face.
heal Soigne les ennemis blessés.
heavy Frappe fort mais prend son temps.
rage Attaque plus fort à chaque coup reçu.
resist Ignore la moitié des dégâts de type {el}.
plated Porte une armure épaisse.
zone Laisse une zone nuisible sous tes unités.
area Son attaque touche une petite zone.
shieldSelf Se protège à intervalles réguliers.
evade Esquive le premier coup.
repair Répare les machines.
knockback Repousse une unité tous les 3 coups.
slowAura Ralentit les unités proches.
slick Insensible au froid.
hitShield Bloque entièrement les deux premiers coups.
cone Souffle du froid devant lui, en éventail.
deathBurst Éclate en morceaux en mourant.
charge Charge le long d’un couloir marqué.
cleanse Retire les effets nuisibles des ennemis.
quick Attaque plus vite.
chain Son tir saute sur une deuxième unité.
tailwind Accélère les ennemis proches.
flank Contourne la première ligne pour frapper l’arrière.
strike Fait tomber la foudre sur un point marqué.
stun Étourdit brièvement tous les 4 coups.
buff Fait attaquer plus vite les ennemis proches.
aoeHeavy Lent, mais touche une large zone.
mist Absorbe une partie des dégâts à distance.
curseAura Maudit les unités proches.
phase Disparaît deux fois un instant quand sa vie baisse.
bigBolt Tire un projectile lent et lourd.
lowHpSprint Accélère sous la moitié de sa vie.
spawnShield Entre en combat avec un bouclier.
prismShot Chaque tir porte un autre élément.
dash Fonce quand rien ne lui barre la route.
twoStatus Alterne brûlure et froid.
twoLane Envoie des rayons dans deux couloirs.
slowHit Ses coups ralentissent.
@sa
shield Se protège avec un bouclier.
zone Laisse une zone nuisible au sol.
charge Charge le long d’un couloir marqué.
summon Appelle deux ennemis à ses côtés.
cone Projette un large éventail devant lui.
slam Abat un coup lourd sur une zone marquée.
toggle Active et coupe son armure. Frappe quand elle est coupée.
push Repousse tous ceux qui lui font face.
aura Ralentit les unités proches.
wall Dresse une barrière qu’on peut détruire.
chain Lance un éclair qui saute d’une unité à l’autre.
snipe Marque puis frappe l’unité la plus reculée.
lane Frappe un couloir marqué d’un bout à l’autre.
curse Maudit plusieurs unités à la fois.
phase Ne peut pas être ciblé un court instant.
execute Marque puis frappe l’unité la plus affaiblie.
prism Alterne entre deux éléments.
allyShield Protège les ennemis proches.
silence Réduit les Soutiens au silence un court instant.
volley Tire sur plusieurs unités à la fois.
pulse Libère une onde sur tout le terrain.
rotate Son armure change d’élément. Le même élément ne lui fait presque rien.
medics Appelle deux machines qui le réparent.
armordrop Son armure tombe un instant. C’est le moment de frapper.
@bt
B01 Des racines jaillissent dans un couloir marqué. Dégâts de zone et formation équilibrée font merveille.
B02 Son armure de cristal se reforme souvent. Frappe sans relâche.
B03 Encaisse les gros coups avec un Gardien et frappe de loin.
B04 La vapeur envahit deux couloirs. Étale ta formation et prends un Soutien.
B05 Son souffle glacé ralentit l’avant. Prends un Soutien qui purifie et un Gardien solide.
B06 Un mur de glace barre la route. Tirs et dégâts de zone le contournent.
B07 La foudre saute entre les unités serrées. Répartis-les sur les couloirs.
B08 Un vent violent repousse l’avant. Un Gardien et un guérisseur tiennent la ligne.
B09 Retire la malédiction et soigne les blessés. En phase deux, il chasse les plus faibles.
B10 Il disparaît deux fois et appelle à l’aide. Mélange les classes.
B11 Son armure change d’élément. Ne compte pas sur un seul.
B12 Détruis les machines de réparation et frappe quand son armure tombe.
@e
N01 Pillard de mousse
N02 Bouclier racine
N03 Semeur de spores
N04 Coureur d’épines
N05 Petit champignon
N06 Archer des pousses
N07 Chasseur de lierre
N08 Scarabée cuirassé
N09 Berger sauvage
N10 Brise-bûche
N11 Ouvrier de cendre
N12 Tank de scories
N13 Frondeur de braise
N14 Coureur d’acier
N15 Araignée à vapeur
N16 Guetteur du four
N17 Garde à rivets
N18 Ombre de chaleur
N19 Soudeur
N20 Bras de grue
N21 Garde des neiges
N22 Golem de givre
N23 Tireur d’aiguilles
N24 Renard du gel
N25 Coque de cristal
N26 Tisseur de gel
N27 Statue fêlée
N28 Lugeur
N29 Lanterne des neiges
N30 Heaume gelé
N31 Soldat d’arc
N32 Golem paratonnerre
N33 Tireur volt
N34 Pillard des bourrasques
N35 Mouette tonnerre
N36 Voyant des nuages
N37 Coque de vent
N38 Scarabée éclair
N39 Réparateur statique
N40 Cloche d’orage
N41 Sentinelle de brume
N42 Tour maudite
N43 Archer d’ombre
N44 Éclaireur de nuit
N45 Fantôme brisé
N46 Esprit du néant
N47 Porteur de masque
N48 Chargeur du crépuscule
N49 Lieur d’âmes
N50 Réflecteur
N51 Pion d’Aether
N52 Coque du cœur
N53 Flèche prismatique
N54 Messager du flux
N55 Bête de fusion
N56 Prisme corrompu
N57 Parasite d’énergie
N58 Chasseur du cœur
N59 Drone réparateur
N60 Gardien de résonance
EL01 Armure racine
EL02 Coupe de poison
EL03 Molosse d’épines
EL04 Prêtre du bosquet
EL05 Forgeron de cendre
EL06 Golem grue
EL07 Gardien du four
EL08 Tank à pression
EL09 Général du givre
EL10 Monstre de cristal
EL11 Voyant de l’hiver
EL12 Lance de gel
EL13 Gardien magnétique
EL14 Tempête d’arcs
EL15 Chasseur du ciel
EL16 Cloche de foudre
EL17 Le comte masqué
EL18 Vortex d’âmes
EL19 Bourreau du néant
EL20 Forgeron perdu
EL21 Sentinelle du prisme
EL22 Patrouille d’énergie
EL23 Briseur de fusion
EL24 Parasite d’Aether
B01 Souverain des racines
B02 Prisme du jardin
B03 Titan en fusion
B04 Œil du fourneau
B05 Dragon de glace
B06 Reine du givre
B07 Cloche du ciel
B08 Le moulin à vent
B09 Le forgeron masqué
B10 Dévoreur du néant
B11 Noyau d’Aether
B12 La dernière sentinelle
@@pact
calm Voie calme | Aucune règle de plus.
rush Voie pressée | +20 Arkana. Ennemis plus rapides pendant deux vagues.
repair Voie de réparation | Le cœur gagne +12 de vie.
bounty Voie du butin | +70 Or. Ennemis avec 8 % de vie en plus pendant trois vagues.
forge Voie de l’artisan | +25 Or et +8 Arkana.
@why
orb Énergie propre à l’orbe
level Niveau de forge
crystal Cristaux
surge Orbe débordant
forge Trait de la forge
stone Pierre brisée
twin Part du jumeau
split Part de division
prism Prisme
@err
phase Impossible pour le moment.
gold Pas assez d’Or.
arkana Pas assez d’Arkana.
orbCap Limite de lancers payants atteinte pour cette vague.
inbox Place, fusionne ou vends d’abord les unités en attente.
noFree L’orbe offert de cette vague est déjà lancé.
gone Ce n’est plus possible.
max Déjà au niveau maximal.
bag Ton sac de modules est plein. Vends-en un ou pose-le.
affUsed Tu as déjà changé d’élément pendant cette vague.
rule Les règles de cette épreuve l’interdisent.
slot Cette place n’est pas encore ouverte.
fieldFull Le terrain est plein. Mets une unité en réserve.
reserveFull La réserve est pleine.
limit Plus possible pendant cette vague.
locked Cet emplacement est verrouillé.
three Choisis trois unités identiques à fusionner.
mismatch Les trois unités doivent avoir le même nom et les mêmes étoiles.
last Tu ne peux pas vendre ta dernière unité.
noUnits Place au moins une unité sur le terrain.
loc Impossible à cet endroit.
@line
base Prime de vague
even Part de défense
elite Élite
boss Boss
clean Défense parfaite
@res
clear Tous les ennemis sont vaincus.
core Le cœur a été détruit.
boss Le boss est resté debout.
timeout Temps écoulé, les autres ont atteint le cœur.
wipe Plus aucune unité debout, les autres ont atteint le cœur.
win Trente vagues sont derrière toi.
demo Tu as passé la dernière vague de la démo.
quit Tu as mis fin à la partie.
@ach
bestWave Atteins la vague {n}
runsDone Campagnes terminées : {n}
merges Fusions réalisées : {n}
maxOrbsCast Orbes arrivés en un seul lancer : {n}
unitsFound Unités différentes découvertes : {n}
orbsTotal Orbes arrivés au total : {n}
bossKinds Boss différents battus : {n}
tier3Kinds Modules différents au rang 3 : {n}
star2Made Obtiens une unité 2 étoiles
star3Made Obtiens une unité 3 étoiles
star4Made Obtiens une unité 4 étoiles
star5Made Obtiens une unité 5 étoiles
star4Kinds Unités différentes à 4 étoiles : {n}
runStar4 Unités 4 étoiles en une partie : {n}
runStar5 Unités 5 étoiles en une partie : {n}
star5Kinds Unités différentes à 5 étoiles : {n}
win_easy Termine la campagne en Facile
win_normal Termine la campagne en Normal
win_hard Termine la campagne en Difficile
win_nightmare Termine la campagne en Cauchemar
win_cataclysm Termine la campagne en Déluge
forgeWins Termine la campagne avec {n} forges différentes
forgesOpen Débloque les {n} forges
mastery Épreuves de maîtrise réussies : {n}
@unl
chain6 Touche 6 cristaux avec un orbe.
elite2 Bats 2 élites.
boss1 Bats un boss.
boss3 Bats 3 boss différents.
boss5 Bats 5 boss différents.
star3 Obtiens une unité 3 étoiles.
star4 Obtiens une unité 4 étoiles.
units10 Découvre 10 unités différentes.
units20 Découvre 20 unités différentes.
voltSyn Active le lien de foudre.
merge10 Fusionne 10 fois.
wave3 Atteins la vague 3.
wave6 Atteins la vague 6.
wave10 Atteins la vague 10.
wave15 Atteins la vague 15.
wave20 Atteins la vague 20.
bossAsh Bats un boss dans les Fonderies de cendre.
orbs6 Fais arriver 6 orbes en un lancer, ou joue 15 parties.
returns20 Fais remonter des orbes 20 fois, ou bats un boss dans la Cité du néant.
merge20 Fusionne 20 fois et bats un boss dans les Jardins.
bossFrost Bats un boss dans la Citadelle gelée.
syn5run10 Active 5 liens différents et joue 10 parties.
forge3win Termine la campagne avec 3 forges différentes.
win1 Termine une campagne.
biomeAsh Bats un boss, ou joue 3 parties.
biomeStorm Bats 2 boss différents, ou joue 5 parties.
biomeVoid Atteins la vague 21, ou joue 8 parties.
diff Termine la campagne en {d}.
scen Réussis d’abord {n} épreuves, ou atteins la vague {w}.
@ui
tagline Lâche les orbes. Fusionne les unités. Protège le cœur.
continue Continuer
newRun Nouvelle partie
collection Collection
mastery Maîtrise
settings Réglages
credits À propos
help Comment jouer
back Retour
close Fermer
ok OK
cancel Annuler
confirm Confirmer
next Suivant
skip Passer
start Démarrer
on Oui
off Non
free Gratuit
new Nouveau
locked Verrouillé
maxed Max
level Niveau {n}
xp {a} / {b} XP
offline Se joue hors ligne
waveN Vague {n}
waveOf Vague {n} / {m}
core Cœur
gold Or
arkana Arkana
pause Pause
paused En pause
resume Reprendre
quitRun Terminer la partie
saveExit Sauver et quitter
quitAsk La partie va se terminer et tes résultats seront enregistrés. Terminer ?
speed Vitesse {n}×
speedTip Vitesse du combat. Ne change pas le résultat.
chooseMode Choisis un mode
difficulty Difficulté
forge Forge
affinity Élément
affinityTip Un orbe qui ne touche aucun cristal invoque une unité de cet élément. Modifiable une fois par vague.
strategy Classe visée
strategyTip Décide de ton unité de départ. Le portail de cette classe brille sur le plateau.
seed Code de partie
seedTip Le même code donne les mêmes vagues et la même boutique. Laisse vide pour un code au hasard.
startRun Lancer la partie
overwrite Tu as une partie enregistrée. En commencer une autre y met fin.
tutorialRun Commencer par le tutoriel
enemies Ennemis : {n}
enemiesTitle Cette vague
nextWave Vague suivante
flankWarn Des ennemis attaquent par l’arrière
bossIn Boss : {n}
launch Lâcher l’orbe
aimHint Glisse le long du rail, puis relâche
oddsTitle Résultat probable
oddsNote 60 lancers d’essai depuis ce point. Le vrai varie un peu.
energy Énergie
energyRange Énergie {a}–{b}
orbsLeft Lancers payants {n}/{m}
noOrbs Plus d’orbe à lancer. La boutique en vend.
chaosHeavy Cet orbe sera lourd
chaosSurge Cet orbe va déborder
castResult Invocations
castReason Pourquoi ce résultat ?
whyCharge Charge la plus haute : {el}
whyTie Égalité, ton élément l’emporte
whyAff Aucun cristal touché : ton élément
energyTable Moins de 18 : 1 unité. 18 : 2 unités. 32 : une 2★. 50 : une 2★ et 2 unités. 76 : une 3★ (dès la région 2).
skipCast Voir le résultat
battle Lancer le combat
battleOn Combat en cours
shop Boutique
tabOrb Orbes
tabUnit Unités
tabMod Modules
tabUp Améliorer
buy Acheter
sell Vendre
sellFor Vendre : {n} Or
sellForA Vendre : {n} Arkana
refresh Renouveler
refreshLeft Renouvellements {n}/{m}
roleFilter Filtrer par classe (une fois par vague)
allRoles Toutes
soldOut Acheté
owned Tu en as {n}
upgrade Améliorer
upgradeTo Passer au rang {n}
openSlot Ouvrir un emplacement de module
moreField Places de terrain +1
moreReserve Places de réserve +2
placeMod Choisis un emplacement
bagTitle Sac
bagEmpty Le sac est vide
perOrb {n} par orbe
perCast {n} par lancer
perWave {n} par vague
modTier Rang {n}
field Terrain {n}/{m}
reserve Réserve {n}/{m}
inbox En attente
inboxHint La réserve est pleine. Fusionne, vends ou fais de la place.
merge Fusionner
mergeAll Tout fusionner
mergeAsk Utilise {n} unités et en crée {m}.
mergeReady Prêtes à fusionner : {n}
mergePick Choisis où elle restera
toField Sur le terrain
toReserve En réserve
pickSlot Choisis une place sur le terrain
undo Annuler le placement
hp Vie
atk Attaque
rate Vitesse
armor Armure
range Portée
move Déplacement
dps Dégâts par seconde
skill Compétence
bonds Liens
bondsTip Compte les unités différentes sur le terrain. Les doublons ne comptent pas.
noBonds Place deux unités différentes du même élément ou de la même classe.
doctrine Priorité d’attaque
starN Étoiles : {n}
perSec {n} par s
cooldown Toutes les {n} s
result Partie terminée
won Vague gagnée
lostWave La vague est passée et a touché le cœur
runLost Le cœur est tombé
bossLost Le boss n’a pas pu être arrêté
runWon Campagne terminée
demoWon Démo terminée
coreLoss Cœur −{n}
coreHeal Cœur +{n}
time Temps {n} s
dealt Dégâts infligés
taken Dégâts subis
healed Soins
kills Vaincus
uptime Temps debout
reactions Réactions
total Total
unitReport Rapport des unités
choosePassive Choisis un pouvoir
choosePassiveTip Il reste avec toi jusqu’à la fin de la partie.
stackN {n}/{m}
rel Convient à ton équipe
chooseChapter Choisis ta voie
chapterTip Le cœur est réparé et une nouvelle région s’ouvre.
goEndless Continuer sans fin
finish Prendre les récompenses
again Nouvelle partie
sameSeed Rejouer ce code
toMenu Menu principal
bestUnit Unité la plus forte
bestStar Étoile la plus haute
mergesN Fusions {n}
orbsN Orbes arrivés {n}
waveReached Vague atteinte
newRecord Nouveau record
newUnlock Nouveautés débloquées
newAch Nouveaux succès
newAch1 Nouveau succès
rewards Récompenses
goal But
goalDone But atteint
goalFail But manqué
passed Réussie
units Unités
orbs Orbes
modules Modules
passives Pouvoirs
foes Ennemis
forges Forges
achievements Succès
records Records
profile Profil
unknown Pas encore découvert
bestWave Meilleure vague
playedRuns Parties jouées
wonRuns Campagnes terminées
timePlayed Temps de combat
filterAll Tout
abilities Capacités
phase1 Phase 1
phase2 Phase 2
appears Région
usedN Utilisé {n} fois
today Aujourd’hui : {d}
bestToday Meilleur du jour : {n}
tries Essais : {n}
sfx Effets
music Musique
mute Couper le son
fsOn Plein écran
fsOff Quitter le plein écran
fsNo Ce navigateur refuse le plein écran. Depuis une adresse web, utilise « Sur l’écran d’accueil ».
motion Moins de mouvement
motionSys Comme le système
shake Secousses d’écran
flash Éclat des coups
dmgNums Chiffres de dégâts
contrast Contraste élevé
autoMerge Fusion automatique
amOff Non
amReserve Réserve seulement
amAll Terrain compris
quality Qualité d’image
qAuto Automatique
qLow Basse
qMid Moyenne
qHigh Haute
language Langue
controls Touches
pressKey Appuie sur une touche
resetKeys Rétablir les touches
k.cast Lâcher l’orbe
k.battle Lancer le combat
k.pause Pause
k.left Viser à gauche
k.right Viser à droite
k.s1 Vitesse 1×
k.s2 Vitesse 2×
k.s3 Vitesse 3×
k.shop Boutique
k.merge Tout fusionner
data Sauvegarde
export Exporter
import Importer
exportDone Le fichier de sauvegarde est prêt.
saveTextTip Si l’enregistrement est bloqué ici, copie ce texte et garde-le.
copy Copier
copied Copié.
saveFile Enregistrer un fichier
pickFile Choisir un fichier
loadTextTip Colle ici ton texte sauvegardé ou choisis le fichier.
importAsk Ta progression actuelle sera remplacée par le fichier. Continuer ?
importBad Fichier illisible. Ta progression n’a pas changé.
importDone Sauvegarde chargée.
resetAll Effacer la progression
reset1 Toute ta progression, ta collection et ta partie enregistrée seront effacées.
reset2 Dernière question : tout effacer ?
saveOff Ce navigateur ne peut rien enregistrer. La progression se perd à la fermeture de la page.
saveFixed La sauvegarde était abîmée, la dernière copie a été rétablie.
saveLost La sauvegarde était illisible. Un nouveau profil a été créé.
fullGame Jeu complet
demoLabel Démo
demoGate Cette partie s’ouvre dans le jeu complet.
demoEnd Tu as fini les dix premières vagues. Cinq autres régions, huit forges et tous les modes t’attendent dans le jeu complet.
buyFull Débloquer le jeu complet
restore Rétablir l’achat
noStore Aucune boutique n’est reliée à cette version.
storePending L’achat attend une approbation.
storeCancelled L’achat n’a pas abouti.
storeNothing Aucun achat antérieur trouvé.
storeError Boutique injoignable. Réessaie dans un instant.
devBuild VERSION DE DÉVELOPPEMENT
devDemo Se comporter comme la démo
creditsBody Conception, code, dessins et sons ont été faits pour ce jeu. Aucune image, police, musique ni aucun enregistrement extérieur n’a été utilisé. Aucune donnée personnelle n’est recueillie ; ta progression reste sur cet appareil.
rotate Tourne ton appareil à l’horizontale pour jouer.
sandbox Terrain d’essai
sbSkip Aller à la vague
sbBoss Vague de boss
sbBiome Région
sbReset Remettre à zéro
sbInfo Mesures
sbAll Tous les orbes
sbFoe Choisis un ennemi
miss Raté
block Bloqué
phaseUp DEUXIÈME PHASE
eliteIn ÉLITE
bossComing BOSS
readyBoss {b} approche
hintMerge Trois unités identiques sont prêtes
tut1 Glisse le long du rail pour viser, puis lâche l’orbe. Le premier est offert.
tut2 Le portail décide de la classe, les cristaux de l’élément, l’énergie des étoiles.
tut2b Lâches-en un autre. Il manque la troisième unité.
tut3 Trois unités identiques en font une avec une étoile de plus. Fusionne-les !
tut4 Glisse l’unité sur une place qui brille, ou touche-la puis choisis. Gardiens devant, tireurs derrière.
tut5 Lance le combat. Tes unités se battent seules ; tu regardes et règles la vitesse.
tut6 La boutique vend orbes, unités et modules. Les modules agrandissent le plateau, l’Or ton armée.
tut7 L’Arkana améliore un module ou ouvre un emplacement. La forge est à toi maintenant.
tutSkip Passer le tutoriel
tutReplay Revoir le tutoriel
tutDone Tutoriel terminé. Bonne forge !
help1 Lâche un orbe : le portail donne la classe, les cristaux l’élément, l’énergie les étoiles.
help2 Fusionne trois unités de même nom et mêmes étoiles. Le maximum est de 5 étoiles.
help3 Des unités différentes du même élément ou de la même classe forment des liens.
help4 Quand deux effets différents se rencontrent sur un ennemi, une réaction naît.
help5 Les zones rouges apparaissent avant l’impact. Adapte ta formation.
help6 Le cœur ne guérit pas entre les vagues. Boss et nouvelles régions le réparent.
fps Image {n} ms
power Puissance {n}
plusE +{n} énergie
bootErr Le jeu n’a pas pu démarrer. Recharge la page.
discovered Découvert {n}/{m}
stat.speed Vitesse
stat.role Classe
`;
