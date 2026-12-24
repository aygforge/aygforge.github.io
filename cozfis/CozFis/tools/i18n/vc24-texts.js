#!/usr/bin/env node
/* VC24 metinleri: Başak Kasabası (farm.*). Tekrar çalıştırılabilir.  Sıra: tr | en | es | de | fr | pt-BR */
'use strict';
const fs = require('fs'), path = require('path');
const LOC = path.resolve(__dirname, '../../src/localization/locale_data.js'); const src = fs.readFileSync(LOC, 'utf8'), at = src.indexOf('window.LOCALE_DATA=');
const L = JSON.parse(src.slice(at + 19).replace(/;\s*$/, '')); const LANGS = ['tr', 'en', 'es', 'de', 'fr', 'pt-BR'];
const sig = s => JSON.stringify([(s.match(/\{\d+\}/g) || []).sort(), (s.match(/<\/?[a-z]+/g) || []).sort()]);
let n = 0; const seen = new Set();
const block = (prefix, text) => { for (const raw of text.trim().split('\n')) { const line = raw.trim(); if (!line) continue; const i = line.indexOf(' '), k = 'farm.' + prefix + line.slice(0, i), a = line.slice(i + 1).split('|').map(x => x.trim());
  if (a.length !== 6 || a.some(x => !x)) throw Error(k + ': ' + a.length + ' dil'); if (seen.has(k)) throw Error('yinelenen ' + k); seen.add(k); for (const x of a) if (sig(x) !== sig(a[0])) throw Error(k + ': yer tutucu farkı → ' + x); a.forEach((v, j) => { L[LANGS[j]][k] = v; }); n++; } };

block('', `
town Başak Kasabası | Goldenfield | Villa Espiga | Ährental | Val-des-Blés | Vila Espiga
back Sahil kasabasına dön | Back to the harbor town | Volver al pueblo costero | Zurück ins Hafenstädtchen | Retour au village côtier | Voltar à vila costeira
hint Yürü ya da bir yere dokun. Rehberden seçersen koşarak gider. | Walk or tap a place. Pick one in the guide to run there. | Camina o toca un lugar. Elígelo en la guía para ir corriendo. | Geh oder tippe einen Ort an. Über den Wegweiser läufst du hin. | Marche ou touche un lieu. Choisis-le dans le guide pour y courir. | Ande ou toque num lugar. Escolha no guia para ir correndo.
guide Kasaba rehberi | Town guide | Guía del pueblo | Wegweiser | Guide du village | Guia da vila
guide_hint Gitmek istediğin yere dokun, karakterin oraya koşsun. | Tap where you want to go and your character runs there. | Toca adónde quieres ir y tu personaje irá corriendo. | Tippe dein Ziel an, deine Figur läuft dorthin. | Touche ta destination et ton personnage y court. | Toque no destino e seu personagem corre até lá.
hello Tarım kasabasına hoş geldin! Malzeme al, tarif öğren, mini oyunlarda bilet kazan, gölde yeni balıklar tut. Evine ocak ya da fırın alırsan günde 2 yemek pişirip enerji kazanırsın. | Welcome to the farming town! Buy ingredients, learn recipes, win tickets in mini games and catch new fish in the lake. Get a stove or oven for your home and cook 2 meals a day for energy. | ¡Te damos la bienvenida al pueblo agrícola! Compra ingredientes, aprende recetas, gana boletos en los minijuegos y pesca peces nuevos en el lago. Con una cocina o un horno en casa puedes preparar 2 platos al día y ganar energía. | Willkommen im Bauernstädtchen! Kauf Zutaten, lerne Rezepte, gewinne Lose in Minispielen und fang neue Fische im See. Mit Herd oder Ofen kochst du zu Hause 2 Gerichte am Tag und bekommst Energie. | Bienvenue au village fermier ! Achète des ingrédients, apprends des recettes, gagne des tickets aux mini-jeux et pêche de nouveaux poissons au lac. Avec une cuisinière ou un four, prépare 2 plats par jour pour gagner de l’énergie. | Boas-vindas à vila rural! Compre ingredientes, aprenda receitas, ganhe bilhetes nos minijogos e pesque peixes novos no lago. Com um fogão ou forno em casa, você prepara 2 pratos por dia e ganha energia.
kind.shop Dükkânlar | Shops | Tiendas | Läden | Boutiques | Lojas
kind.game Mini oyunlar | Mini games | Minijuegos | Minispiele | Mini-jeux | Minijogos
kind.nature Doğa ve meydan | Nature and square | Naturaleza y plaza | Natur und Platz | Nature et place | Natureza e praça
buy Satın al | Buy | Comprar | Kaufen | Acheter | Comprar
sell Sat | Sell | Vender | Verkaufen | Vendre | Vender
have Sende: {0} | You have: {0} | Tienes: {0} | Vorrat: {0} | En stock : {0} | Você tem: {0}
deal Günün indirimi | Today's deal | Oferta del día | Tagesangebot | Promo du jour | Oferta do dia
deals Günün indirimleri | Today's deals | Ofertas del día | Tagesangebote | Promos du jour | Ofertas do dia
pantry Kiler | Pantry | Despensa | Vorrat | Garde-manger | Despensa
pantry_empty Kilerin boş. | Your pantry is empty. | Tu despensa está vacía. | Deine Vorratskammer ist leer. | Ton garde-manger est vide. | Sua despensa está vazia.
pantry_note Kiler en çok {0} malzeme alır. | The pantry holds up to {0} ingredients. | En la despensa caben {0} ingredientes. | In den Vorrat passen {0} Zutaten. | Le garde-manger contient {0} ingrédients. | Na despensa cabem {0} ingredientes.
pantry_full Kilerinde yer yok. | No room in your pantry. | No hay sitio en la despensa. | Kein Platz im Vorrat. | Plus de place dans le garde-manger. | Não há espaço na despensa.
bought {0} artık senin! | {0} is yours! | ¡{0} ya es tuyo! | {0} gehört jetzt dir! | {0} : c’est à toi ! | {0} agora é seu!
owned_home Sende var · Evde yerleştir | Owned · Place it at home | Ya lo tienes · Colócalo en casa | Vorhanden · Zu Hause aufstellen | Acquis · À placer chez toi | Você já tem · Coloque em casa
worn Üzerinde | Wearing | Puesto | Angezogen | Porté | Em uso
wear Giy | Wear | Ponerse | Anziehen | Porter | Vestir
wear_desc Yalnızca görünüm. Dolabına eklenir. | Looks only. Added to your wardrobe. | Solo cambia el aspecto. Se añade a tu armario. | Nur Aussehen. Kommt in deinen Schrank. | Purement esthétique. Ajouté à ta garde-robe. | Muda só o visual. Vai para o seu guarda-roupa.
decor_desc Evine yeni bir köşe. Evdeki dekor menüsünden yerleştirilir. | A fresh touch for your home. Place it from the decor menu at home. | Un toque nuevo para tu casa. Colócalo desde el menú de decoración. | Etwas Neues für dein Zuhause. Aufstellen im Deko-Menü zu Hause. | Une touche nouvelle pour ta maison. À placer depuis le menu déco. | Um toque novo para sua casa. Coloque pelo menu de decoração.
decor_note Aldıkların evdeki dekor menüsünde görünür. | Your purchases appear in the decor menu at home. | Lo que compres aparece en el menú de decoración de casa. | Gekauftes findest du im Deko-Menü zu Hause. | Tes achats apparaissent dans le menu déco chez toi. | O que você comprar aparece no menu de decoração em casa.
decor Dekor | Decor | Decoración | Deko | Déco | Decoração
outfits Kıyafetler | Outfits | Ropa | Kleidung | Tenues | Roupas
hats Şapkalar | Hats | Sombreros | Hüte | Chapeaux | Chapéus
at_town Başak Kasabası'nda satılır | Sold in Goldenfield | Se vende en Villa Espiga | In Ährental erhältlich | En vente au Val-des-Blés | À venda em Vila Espiga
at_fair Başak panayırında ödül | Fair prize in Goldenfield | Premio de la feria de Villa Espiga | Preis auf dem Jahrmarkt in Ährental | Lot de la fête du Val-des-Blés | Prêmio da feira de Vila Espiga
need_tickets {0} bilet daha gerekli. | You need {0} more tickets. | Te faltan {0} boletos. | Dir fehlen noch {0} Lose. | Il te manque {0} tickets. | Faltam {0} bilhetes.
buy_tickets {0} bilet karşılığında al. | Get it for {0} tickets. | Consíguelo por {0} boletos. | Für {0} Lose eintauschen. | À échanger contre {0} tickets. | Troque por {0} bilhetes.
kitchen Mutfak | Kitchen | Cocina | Küche | Cuisine | Cozinha
installed Mutfağında | In your kitchen | En tu cocina | In deiner Küche | Dans ta cuisine | Na sua cozinha
kit_ok {0} mutfağına kuruldu! | {0} installed in your kitchen! | ¡{0} ya está en tu cocina! | {0} steht in deiner Küche! | {0} installé dans ta cuisine ! | {0} já está na sua cozinha!
kit_note Aldığın eşya evinin en sağındaki mutfağa hemen kurulur. | Purchases are set up right away in the kitchen at the far right of your home. | Lo que compres se instala enseguida en la cocina, al fondo a la derecha de tu casa. | Gekauftes steht sofort in der Küche ganz rechts in deinem Haus. | Tes achats sont installés aussitôt dans la cuisine, tout à droite de ta maison. | O que você comprar vai direto para a cozinha, no canto direito da casa.
no_kitchen Yemek pişirmek için ocak ya da fırın gerekli. İkisi de Başak Kasabası'ndaki ev eşyası mağazasında. Yol, evinin solundan başlar. | You need a stove or an oven to cook. Both are sold at the home store in Goldenfield. The road starts to the left of your house. | Para cocinar necesitas una cocina o un horno. Se venden en la tienda del hogar de Villa Espiga. El camino empieza a la izquierda de tu casa. | Zum Kochen brauchst du Herd oder Ofen. Beides gibt es im Haushaltsladen in Ährental. Die Straße beginnt links neben deinem Haus. | Pour cuisiner, il faut une cuisinière ou un four, en vente à la boutique maison du Val-des-Blés. La route part à gauche de ta maison. | Para cozinhar você precisa de um fogão ou forno. A loja para casa de Vila Espiga vende os dois. A estrada começa à esquerda da sua casa.
recipes Tarifler | Recipes | Recetas | Rezepte | Recettes | Receitas
n_recipes {0} tarif | {0} recipes | {0} recetas | {0} Rezepte | {0} recettes | {0} receitas
more_recipes {0} tarif daha var. Tarif kitapları Başak Kasabası'ndaki kitapçıda. | {0} more recipes to learn. Cookbooks are sold at the bookshop in Goldenfield. | Quedan {0} recetas por aprender. Los recetarios están en la librería de Villa Espiga. | Noch {0} Rezepte zu lernen. Kochbücher gibt es im Buchladen in Ährental. | Encore {0} recettes à apprendre. Les livres sont à la librairie du Val-des-Blés. | Faltam {0} receitas. Os livros estão na livraria de Vila Espiga.
book_desc Tarifler evindeki mutfak menüsüne eklenir. | The recipes are added to your kitchen menu at home. | Las recetas se añaden al menú de tu cocina. | Die Rezepte erscheinen in deinem Küchenmenü. | Les recettes s’ajoutent au menu de ta cuisine. | As receitas entram no menu da sua cozinha.
cook Pişir | Cook | Cocinar | Kochen | Cuisiner | Cozinhar
cook_left Bugünkü yemek hakkın: {0}/{1} | Meals left today: {0}/{1} | Platos que quedan hoy: {0}/{1} | Gerichte heute übrig: {0}/{1} | Plats restants aujourd’hui : {0}/{1} | Pratos restantes hoje: {0}/{1}
cook_limit Bugün 2 yemek pişirdin. Yarın yine bekleriz! | You cooked 2 meals today. Come back tomorrow! | Hoy ya cocinaste 2 platos. ¡Vuelve mañana! | Du hast heute 2 Gerichte gekocht. Bis morgen! | Tu as déjà cuisiné 2 plats aujourd’hui. À demain ! | Você já fez 2 pratos hoje. Volte amanhã!
cooked Afiyet olsun! | Enjoy your meal! | ¡Buen provecho! | Guten Appetit! | Bon appétit ! | Bom apetite!
first_cook İlk kez pişirdin: +{0} bilet | First time cooked: +{0} tickets | Primera vez: +{0} boletos | Zum ersten Mal gekocht: +{0} Lose | Première fois : +{0} tickets | Primeira vez: +{0} bilhetes
need_book Bu tarif bir kitapta yazıyor. | This recipe is in a cookbook. | Esta receta está en un recetario. | Dieses Rezept steht in einem Kochbuch. | Cette recette est dans un livre. | Esta receita está em um livro.
need_stove Bu yemek için ocak gerekli. | This dish needs a stove. | Este plato necesita una cocina. | Für dieses Gericht brauchst du einen Herd. | Ce plat demande une cuisinière. | Este prato precisa de fogão.
need_oven Bu yemek için fırın gerekli. | This dish needs an oven. | Este plato necesita un horno. | Für dieses Gericht brauchst du einen Ofen. | Ce plat demande un four. | Este prato precisa de forno.
need_ing Malzemelerin eksik. | You are missing ingredients. | Te faltan ingredientes. | Dir fehlen Zutaten. | Il te manque des ingrédients. | Faltam ingredientes.
energy_high Enerjin çok yüksek. Biraz harcayıp tekrar dene. | Your energy is very high. Use some and try again. | Tienes mucha energía. Gasta un poco y vuelve a intentarlo. | Du hast sehr viel Energie. Verbrauch etwas und versuch es noch mal. | Ton énergie est très haute. Dépense-la un peu puis réessaie. | Sua energia está muito alta. Gaste um pouco e tente de novo.
now Şimdi! | Now! | ¡Ahora! | Jetzt! | Maintenant ! | Agora!
step.chop Malzemeleri doğra: işaret renkli bölgedeyken dokun. | Chop the ingredients: tap when the marker is in the colored zone. | Corta los ingredientes: toca cuando el marcador esté en la zona de color. | Zutaten schneiden: tippe, wenn der Zeiger im farbigen Bereich ist. | Coupe les ingrédients : touche quand le repère est dans la zone colorée. | Pique os ingredientes: toque quando o marcador estiver na área colorida.
step.season Tuzunu, baharatını ayarla. | Season it just right. | Sazona en su punto. | Genau richtig würzen. | Assaisonne juste comme il faut. | Tempere na medida certa.
step.stove Tam zamanında ocaktan al! | Take it off the stove in time! | ¡Retíralo del fuego a tiempo! | Rechtzeitig vom Herd nehmen! | Retire-le du feu à temps ! | Tire do fogo na hora certa!
step.oven Tam zamanında fırından çıkar! | Take it out of the oven in time! | ¡Sácalo del horno a tiempo! | Rechtzeitig aus dem Ofen holen! | Sors-le du four à temps ! | Tire do forno na hora certa!
daily_dish Günün yemeği | Dish of the day | Plato del día | Gericht des Tages | Plat du jour | Prato do dia
daily_bonus Bugün pişirirsen +{0} enerji daha | +{0} extra energy if you cook it today | +{0} de energía extra si lo cocinas hoy | +{0} Energie extra, wenn du es heute kochst | +{0} énergie en plus si tu le cuisines aujourd’hui | +{0} de energia extra se cozinhar hoje
any_fish Herhangi bir balık | Any fish | Cualquier pez | Beliebiger Fisch | N’importe quel poisson | Qualquer peixe
cafe_left Bugün {1} ikramdan {0} tanesi kaldı. | {0} of {1} treats left today. | Hoy te quedan {0} de {1} consumiciones. | Heute noch {0} von {1} Bestellungen. | Il te reste {0} commandes sur {1} aujourd’hui. | Restam {0} de {1} pedidos hoje.
cafe_limit Bugünlük bu kadar. Yarın yine uğra! | That's all for today. Come by tomorrow! | Es todo por hoy. ¡Pásate mañana! | Das war's für heute. Komm morgen wieder! | C’est tout pour aujourd’hui. Repasse demain ! | Por hoje é só. Passe amanhã!
ate {0}: +{1} enerji | {0}: +{1} energy | {0}: +{1} de energía | {0}: +{1} Energie | {0} : +{1} énergie | {0}: +{1} de energia
order Köyün bugünkü siparişi | Today's village order | Encargo de hoy del pueblo | Heutige Dorfbestellung | Commande du jour du village | Pedido de hoje da vila
order_done Teslim edildi. Yarın yeni sipariş var. | Delivered. A new order arrives tomorrow. | Entregado. Mañana habrá otro encargo. | Geliefert. Morgen gibt es eine neue Bestellung. | Livré. Nouvelle commande demain. | Entregue. Amanhã tem novo pedido.
order_ok Sipariş teslim edildi: +{0} para, +{1} bilet | Order delivered: +{0} coins, +{1} tickets | Encargo entregado: +{0} monedas, +{1} boletos | Bestellung geliefert: +{0} Münzen, +{1} Lose | Commande livrée : +{0} pièces, +{1} tickets | Pedido entregue: +{0} moedas, +{1} bilhetes
deliver Teslim et | Deliver | Entregar | Abliefern | Livrer | Entregar
prizes Panayır ödülleri | Fair prizes | Premios de la feria | Jahrmarktpreise | Lots de la fête | Prêmios da feira
prizes_note Biletleri mini oyunlardan, köy siparişinden ve ilk kez pişirdiğin yemeklerden kazanırsın. | Earn tickets from mini games, village orders and dishes you cook for the first time. | Ganas boletos en minijuegos, con encargos y al cocinar platos por primera vez. | Lose gibt es für Minispiele, Dorfbestellungen und zum ersten Mal gekochte Gerichte. | Gagne des tickets aux mini-jeux, avec les commandes et les plats cuisinés pour la première fois. | Ganhe bilhetes nos minijogos, nos pedidos e ao fazer pratos pela primeira vez.
empty_plot Boş tarla | Empty plot | Parcela vacía | Leeres Beet | Parcelle vide | Canteiro vazio
plant Ek | Plant | Plantar | Pflanzen | Planter | Plantar
pick_seed Hangi tohumu ekelim? | Which seed shall we plant? | ¿Qué semilla plantamos? | Welche Samen pflanzen wir? | Quelle graine planter ? | Que semente vamos plantar?
hours {0} saat | {0} h | {0} h | {0} Std. | {0} h | {0} h
time {0} sa {1} dk | {0} h {1} min | {0} h {1} min | {0} Std. {1} Min. | {0} h {1} min | {0} h {1} min
water Sula | Water | Regar | Gießen | Arroser | Regar
watered Sulandı | Watered | Regado | Gegossen | Arrosé | Regado
harvest Topla ×{0} | Harvest ×{0} | Cosechar ×{0} | Ernten ×{0} | Récolter ×{0} | Colher ×{0}
harvested {1} ×{0} kilerine kondu. | {1} ×{0} added to your pantry. | {1} ×{0} en tu despensa. | {1} ×{0} in den Vorrat gelegt. | {1} ×{0} au garde-manger. | {1} ×{0} na despensa.
new_plot Yeni tarla | New plot | Parcela nueva | Neues Beet | Nouvelle parcelle | Novo canteiro
new_plot_desc Bahçene bir ekim yeri daha eklenir. | Adds one more planting spot to your garden. | Añade otro sitio para plantar en tu huerto. | Ein weiterer Pflanzplatz für deinen Garten. | Ajoute un emplacement à ton potager. | Adiciona mais um espaço na sua horta.
garden_note Ürünler oyun kapalıyken de büyür. Sularsan %25 daha çabuk olgunlaşır, beklediğinde bozulmaz. | Crops keep growing while the game is closed. Watering makes them ripen 25% sooner, and they never spoil. | Los cultivos crecen aunque cierres el juego. Si riegas, maduran un 25% antes, y nunca se estropean. | Alles wächst auch bei geschlossenem Spiel weiter. Gießen verkürzt die Zeit um 25 %, und nichts verdirbt. | Les cultures poussent même jeu fermé. Arrosées, elles mûrissent 25 % plus vite et ne s’abîment jamais. | As plantas crescem mesmo com o jogo fechado. Regadas, amadurecem 25% antes e nunca estragam.
lake Başak Gölü | Goldenfield Lake | Lago Espiga | Ährensee | Lac des Blés | Lago Espiga
lake_go Balık tut | Go fishing | Pescar | Angeln | Pêcher | Pescar
lake_go_t Gölde balık tut | Fish in the lake | Pesca en el lago | Im See angeln | Pêcher au lac | Pescar no lago
lake_go_d 3 av noktası, 6 tatlı su balığı. Oltan ve yemlerin aynen kullanılır. | 3 spots, 6 freshwater fish. Your own rod and bait are used. | 3 puntos, 6 peces de agua dulce. Usas tu caña y tus cebos. | 3 Plätze, 6 Süßwasserfische. Mit deiner Rute und deinen Ködern. | 3 coins, 6 poissons d’eau douce. Avec ta canne et tes appâts. | 3 pontos, 6 peixes de água doce. Com sua vara e suas iscas.
lake_sell_t Göl balıklarını sat | Sell lake fish | Vender peces del lago | Seefische verkaufen | Vendre les poissons du lac | Vender peixes do lago
lake_sold {0} göl balığı satıldı: +{1} para | {0} lake fish sold: +{1} coins | {0} peces del lago vendidos: +{1} monedas | {0} Seefische verkauft: +{1} Münzen | {0} poissons du lac vendus : +{1} pièces | {0} peixes do lago vendidos: +{1} moedas
no_lake_fish Satılacak göl balığın yok. | You have no lake fish to sell. | No tienes peces del lago para vender. | Du hast keine Seefische zu verkaufen. | Tu n’as aucun poisson du lac à vendre. | Você não tem peixes do lago para vender.
album Göl defteri {0}/{1} | Lake journal {0}/{1} | Cuaderno del lago {0}/{1} | Seetagebuch {0}/{1} | Carnet du lac {0}/{1} | Caderno do lago {0}/{1}
album_row {0} adet · en büyük {1} cm · değeri {2} | {0} caught · best {1} cm · worth {2} | {0} pescados · mayor {1} cm · vale {2} | {0} gefangen · größter {1} cm · Wert {2} | {0} pris · record {1} cm · valeur {2} | {0} pescados · maior {1} cm · vale {2}
play Oyna | Play | Jugar | Spielen | Jouer | Jogar
again Tekrar oyna | Play again | Jugar otra vez | Noch mal | Rejouer | Jogar de novo
quit Çık | Leave | Salir | Verlassen | Quitter | Sair
best En iyi: {0} | Best: {0} | Récord: {0} | Rekord: {0} | Record : {0} | Recorde: {0}
best_t En iyi puanın | Your best score | Tu mejor puntuación | Deine Bestpunktzahl | Ton meilleur score | Sua melhor pontuação
new_best Yeni en iyi puan! | New best score! | ¡Nuevo récord! | Neuer Rekord! | Nouveau record ! | Novo recorde!
rewards_left Bugün ödüllü oyun: {0}/{1} | Rewarded games left today: {0}/{1} | Partidas con premio hoy: {0}/{1} | Spiele mit Belohnung heute: {0}/{1} | Parties récompensées aujourd’hui : {0}/{1} | Partidas com prêmio hoje: {0}/{1}
rewards_none Bugünkü ödüller bitti. Keyfine oynayıp rekorunu geliştirebilirsin. | Today's rewards are used up. You can still play for fun and beat your best. | Se acabaron los premios de hoy. Puedes seguir jugando y mejorar tu récord. | Die Belohnungen für heute sind weg. Spiel zum Spaß weiter und verbessere deinen Rekord. | Plus de récompenses aujourd’hui. Joue pour le plaisir et bats ton record. | Os prêmios de hoje acabaram. Continue jogando por diversão e bata seu recorde.
try_again Ödül için en az bir yıldız gerekli. Bu deneme hakkından düşmedi. | You need at least one star for a reward. This try was not counted. | Necesitas al menos una estrella para el premio. Este intento no cuenta. | Für eine Belohnung brauchst du mindestens einen Stern. Dieser Versuch zählt nicht. | Il faut au moins une étoile pour une récompense. Cet essai ne compte pas. | É preciso ao menos uma estrela para o prêmio. Esta tentativa não conta.
combo Seri ×{0} | Combo ×{0} | Racha ×{0} | Serie ×{0} | Série ×{0} | Sequência ×{0}
moo Möö! | Moo! | ¡Muu! | Muh! | Meuh ! | Muuu!
news_title Yeni kasaba: Başak Kasabası | New town: Goldenfield | Pueblo nuevo: Villa Espiga | Neue Stadt: Ährental | Nouveau village : Val-des-Blés | Nova vila: Vila Espiga
news1 Evinin solundaki tabeladan tarım kasabasına git. Yol ücretsiz ve hep açık. | Take the road by the sign to the left of your house. Travel is free and always open. | Toma el camino del cartel, a la izquierda de tu casa. Es gratis y siempre está abierto. | Nimm die Straße am Schild links neben deinem Haus. Kostenlos und immer offen. | Prends la route au panneau à gauche de ta maison. Gratuit et toujours ouvert. | Pegue a estrada da placa à esquerda da sua casa. É grátis e está sempre aberta.
news2 Evine ocak ve fırın al, manavdan malzeme topla, günde 2 yemek pişirip enerji kazan. | Get a stove and oven, buy ingredients and cook 2 meals a day for energy. | Compra una cocina y un horno, consigue ingredientes y prepara 2 platos al día para ganar energía. | Kauf Herd und Ofen, besorg Zutaten und koch 2 Gerichte am Tag für Energie. | Achète cuisinière et four, trouve des ingrédients et prépare 2 plats par jour pour gagner de l’énergie. | Compre fogão e forno, junte ingredientes e faça 2 pratos por dia para ganhar energia.
news3 6 mini oyunda bilet kazan, panayırda özel ödüllerle değiştir. | Win tickets in 6 mini games and trade them for special fair prizes. | Gana boletos en 6 minijuegos y cámbialos por premios especiales en la feria. | Gewinne Lose in 6 Minispielen und tausch sie gegen besondere Preise. | Gagne des tickets dans 6 mini-jeux et échange-les contre des lots spéciaux. | Ganhe bilhetes em 6 minijogos e troque por prêmios especiais na feira.
news4 Gölde 6 yeni balık seni bekliyor. | 6 new fish are waiting in the lake. | 6 peces nuevos te esperan en el lago. | Im See warten 6 neue Fische. | 6 nouveaux poissons t’attendent au lac. | 6 peixes novos esperam por você no lago.
`);
block('pt.', `
road Durak | Bus Stop | Parada | Haltestelle | Arrêt | Parada
greengrocer Manav | Greengrocer | Frutería | Gemüseladen | Primeur | Hortifrúti
dairy Mandıra | Dairy | Lechería | Molkerei | Crémerie | Laticínios
cafe Kafe | Café | Cafetería | Café | Café | Cafeteria
home Ev Eşyaları | Home Store | Hogar | Haushalt | Maison | Casa e Lar
wear Giyim | Clothing | Ropa | Mode | Vêtements | Roupas
flowers Çiçekçi | Florist | Floristería | Blumen | Fleuriste | Floricultura
books Kitapçı | Bookshop | Librería | Bücher | Librairie | Livraria
mill Değirmen | Mill | Molino | Mühle | Moulin | Moinho
board Köy Panosu | Notices | Tablón | Aushang | Annonces | Mural
fair Panayır | Fair | Feria | Jahrmarkt | Fête | Feira
garden Bahçem | My Garden | Mi Huerto | Mein Garten | Mon Potager | Minha Horta
orchard Elma Bahçesi | Orchard | Manzanos | Obstgarten | Verger | Pomar
barn Ahır | Barn | Establo | Stall | Étable | Celeiro
coop Kümes | Coop | Gallinero | Hühner | Poulailler | Galinheiro
field Havuç Tarlası | Carrots | Zanahorias | Karotten | Carottes | Cenouras
tractor Traktör | Tractor | Tractor | Traktor | Tracteur | Trator
lake Göl | Lake | Lago | See | Lac | Lago
`);
block('ptd.', `
road Sahil kasabasına dön | Back to the harbor town | Vuelve al pueblo costero | Zurück ins Hafenstädtchen | Retour au village côtier | Volte à vila costeira
greengrocer Sebze ve meyve | Vegetables and fruit | Verduras y frutas | Gemüse und Obst | Légumes et fruits | Verduras e frutas
dairy Süt, yumurta, peynir, bal | Milk, eggs, cheese, honey | Leche, huevos, queso, miel | Milch, Eier, Käse, Honig | Lait, œufs, fromage, miel | Leite, ovos, queijo, mel
cafe Küçük enerji molası | A small energy break | Una pausa con energía | Kleine Energiepause | Une petite pause énergie | Uma pausa com energia
home Ocak, fırın ve dekor | Stove, oven and decor | Cocina, horno y decoración | Herd, Ofen und Deko | Cuisinière, four et déco | Fogão, forno e decoração
wear Çiftlik giysileri ve şapkalar | Farm outfits and hats | Ropa y sombreros de granja | Landmode und Hüte | Tenues et chapeaux fermiers | Roupas e chapéus do campo
flowers Çiçekli ev süsleri | Floral home decor | Decoración con flores | Blumendeko für zu Hause | Déco fleurie | Decoração com flores
books Yemek tarifi kitapları | Cookbooks | Recetarios | Kochbücher | Livres de recettes | Livros de receitas
mill Un, pirinç, makarna, baharat | Flour, rice, pasta, spices | Harina, arroz, pasta, especias | Mehl, Reis, Nudeln, Gewürze | Farine, riz, pâtes, épices | Farinha, arroz, massa, temperos
board Günün siparişi ve indirimler | Daily order and deals | Encargo y ofertas del día | Tagesbestellung und Angebote | Commande et promos du jour | Pedido e ofertas do dia
fair Teneke devirme ve ödüller | Tin toss and prizes | Tiro a las latas y premios | Dosenwerfen und Preise | Chamboule-tout et lots | Derrube as latas e prêmios
garden Kendi ürününü yetiştir | Grow your own crops | Cultiva tus productos | Eigenes Gemüse anbauen | Fais pousser tes légumes | Cultive seus alimentos
orchard Elma toplama oyunu | Apple catching game | Juego de recoger manzanas | Äpfel fangen | Attrape les pommes | Jogo de pegar maçãs
barn Süt sağma oyunu | Milking game | Juego de ordeñar | Melkspiel | Jeu de la traite | Jogo de ordenha
coop Yumurta eşleştirme | Egg matching | Parejas de huevos | Eier-Memo | Paires d’œufs | Pares de ovos
field Köstebek kovalama | Mole chasing | Atrapa topos | Maulwurfjagd | Chasse aux taupes | Pega-toupeira
tractor Traktörle hasat yarışı | Tractor harvest run | Cosecha en tractor | Erntefahrt mit dem Traktor | Moisson en tracteur | Colheita de trator
lake 6 yeni tatlı su balığı | 6 new freshwater fish | 6 peces nuevos de agua dulce | 6 neue Süßwasserfische | 6 nouveaux poissons d’eau douce | 6 peixes novos de água doce
`);
block('say.', `
greengrocer Hepsi bu sabah tarladan geldi. İndirimli ürünü kaçırma! | Everything came from the field this morning. Don't miss today's deal! | Todo llegó del campo esta mañana. ¡No te pierdas la oferta! | Alles heute früh vom Feld. Verpass das Angebot nicht! | Tout vient des champs ce matin. Ne rate pas la promo ! | Tudo veio da roça hoje cedo. Não perca a oferta!
dairy İnekler bugün keyifli, süt de öyle! | The cows are happy today, and so is the milk! | Hoy las vacas están contentas, ¡y la leche también! | Die Kühe sind heute gut gelaunt, die Milch auch! | Les vaches sont de bonne humeur, le lait aussi ! | As vacas estão felizes hoje, e o leite também!
cafe Otur, soluklan. Kahvenin dumanı üstünde. | Sit down and rest. The coffee is steaming hot. | Siéntate y descansa. El café está recién hecho. | Setz dich, ruh dich aus. Der Kaffee dampft noch. | Assieds-toi, repose-toi. Le café est tout chaud. | Sente e descanse. O café está quentinho.
home Güzel bir ocak evi yuva yapar. Kurulum benden! | A good stove makes a house a home. Setup is on me! | Una buena cocina hace hogar. ¡La instalo gratis! | Ein guter Herd macht das Haus gemütlich. Der Aufbau ist gratis! | Une bonne cuisinière réchauffe la maison. L’installation est offerte ! | Um bom fogão faz da casa um lar. A instalação é por minha conta!
wear Tarlada da gölde de şık olunur! | You can look good in the field and by the lake! | ¡Se puede ir con estilo en el campo y en el lago! | Schick geht auch auf dem Feld und am See! | On peut être chic aux champs comme au lac ! | Dá para ter estilo na roça e no lago!
flowers Bir saksı çiçek, bütün odayı değiştirir. | One pot of flowers changes the whole room. | Una maceta con flores cambia toda la habitación. | Ein Topf Blumen verändert das ganze Zimmer. | Un pot de fleurs change toute une pièce. | Um vaso de flores muda o quarto inteiro.
books Sayfa kenarındaki lekeler, tarifin güzel olduğunu gösterir. | Stains on the pages mean the recipe is good. | Las manchas en las páginas dicen que la receta es buena. | Flecken auf den Seiten heißen: Das Rezept ist gut. | Des taches sur les pages ? La recette est bonne. | Manchas nas páginas mostram que a receita é boa.
garden Tohumu ek, sula, sonra gölde balık tut. Gerisini toprak halleder. | Plant, water, then go fishing. The soil does the rest. | Planta, riega y vete a pescar. La tierra hace el resto. | Pflanzen, gießen, dann angeln gehen. Den Rest macht die Erde. | Plante, arrose, puis va pêcher. La terre fait le reste. | Plante, regue e vá pescar. A terra faz o resto.
mill Rüzgâr esti mi un hazır. Çuvallar taze! | When the wind blows, the flour is ready. Fresh sacks! | Si sopla el viento, hay harina. ¡Sacos recién hechos! | Weht der Wind, gibt es Mehl. Frische Säcke! | Quand le vent souffle, la farine est prête. Sacs tout frais ! | Se o vento sopra, tem farinha. Sacos fresquinhos!
fair Topu al, nişan al, tenekeleri devir! | Grab a ball, take aim and knock down the tins! | ¡Coge la bola, apunta y tira las latas! | Ball nehmen, zielen, Dosen umwerfen! | Prends la balle, vise et fais tomber les boîtes ! | Pegue a bola, mire e derrube as latas!
`);
block('game.', `
apple Elma Toplama | Apple Catch | Lluvia de Manzanas | Apfelfang | Pluie de Pommes | Chuva de Maçãs
milk Süt Sağma | Milking Time | Hora de Ordeñar | Melkzeit | La Traite | Hora da Ordenha
eggs Yumurta Eşleştirme | Egg Match | Parejas de Huevos | Eier-Memo | Paires d'Œufs | Pares de Ovos
mole Köstebek Kovalama | Mole Chase | Atrapa Topos | Maulwurfjagd | Chasse aux Taupes | Pega-Toupeira
tractor Traktörle Hasat | Tractor Harvest | Cosecha en Tractor | Traktor-Ernte | Moisson en Tracteur | Colheita de Trator
tins Teneke Devirme | Tin Toss | Tiro a las Latas | Dosenwerfen | Chamboule-Tout | Derruba-Latas
`);
block('gamed.', `
apple Düşen elmaları sepetle yakala. Altın elma çok puan verir, kurtlu elmadan kaç. | Catch the falling apples in your basket. Golden apples score more; avoid the wormy ones. | Atrapa las manzanas con la cesta. Las doradas valen más; evita las que tienen gusano. | Fang die fallenden Äpfel im Korb. Goldene bringen mehr, wurmige meiden. | Attrape les pommes avec ton panier. Les dorées rapportent plus ; évite les véreuses. | Pegue as maçãs com o cesto. As douradas valem mais; fuja das bichadas.
milk İşaret renkli bölgeye gelince ekrana dokun. Sarı orta en çok puanı verir. | Tap the screen when the marker reaches the colored zone. The yellow center scores most. | Toca la pantalla cuando el marcador llegue a la zona de color. El centro amarillo da más puntos. | Tippe, wenn der Zeiger im farbigen Bereich ist. Die gelbe Mitte bringt am meisten. | Touche l’écran quand le repère est dans la zone colorée. Le centre jaune rapporte le plus. | Toque na tela quando o marcador chegar à área colorida. O centro amarelo vale mais.
eggs Yumurtaları aklında tut, sonra aynı olanları bul. Kalan süre puana eklenir. | Memorize the eggs, then find the pairs. Time left adds to your score. | Memoriza los huevos y encuentra las parejas. El tiempo que sobre suma puntos. | Merk dir die Eier und finde die Paare. Restzeit bringt Punkte. | Mémorise les œufs puis trouve les paires. Le temps restant donne des points. | Memorize os ovos e ache os pares. O tempo que sobrar vira pontos.
mole Havuçlara dadanan köstebeklere dokun. Tavşanlara dokunma, onlar misafir. | Tap the moles after your carrots. Leave the rabbits alone, they are guests. | Toca los topos que buscan tus zanahorias. A los conejos no, son invitados. | Tippe auf die Maulwürfe. Die Hasen nicht, die sind Gäste. | Touche les taupes qui visent tes carottes. Pas les lapins, ce sont des invités. | Toque nas toupeiras atrás das cenouras. Nos coelhos não, eles são visitas.
tractor Üç şerit arasında geç, başakları topla, kayalardan kaç. Biletler çok puan verir. | Switch between three lanes, collect the wheat and dodge the rocks. Tickets score more. | Cambia entre tres carriles, recoge el trigo y esquiva las rocas. Los boletos valen más. | Wechsle zwischen drei Spuren, sammle Ähren, weich Steinen aus. Lose bringen mehr. | Change de voie, ramasse le blé et évite les rochers. Les tickets rapportent plus. | Troque entre três faixas, colha o trigo e desvie das pedras. Bilhetes valem mais.
tins Nişan tenekelerin üstüne gelince dokun ve topu at. Alttakini vurursan üsttekiler de düşer. | Tap to throw when the aim is over the tins. Hit a lower one and those above fall too. | Toca para lanzar cuando la mira esté sobre las latas. Si das a una de abajo, caen las de arriba. | Tippe zum Werfen, wenn das Ziel über den Dosen ist. Triffst du unten, fallen die oberen mit. | Touche pour lancer quand la cible est sur les boîtes. Vise en bas, celles du dessus tombent aussi. | Toque para lançar quando a mira estiver nas latas. Acerte uma de baixo e as de cima caem também.
`);
block('kit.', `
stove Ocak | Stove | Cocina | Herd | Cuisinière | Fogão
oven Taş Fırın | Stone Oven | Horno de Piedra | Steinofen | Four en Pierre | Forno de Pedra
fridge Buzdolabı | Fridge | Nevera | Kühlschrank | Réfrigérateur | Geladeira
pans Döküm Tava Takımı | Cast Iron Pans | Sartenes de Hierro | Gusseisenpfannen | Poêles en Fonte | Panelas de Ferro
`);
block('kitd.', `
stove Çorba, tava ve tencere yemekleri için. | For soups, pan dishes and stews. | Para sopas, sartenes y guisos. | Für Suppen, Pfannen- und Topfgerichte. | Pour soupes, poêlées et plats mijotés. | Para sopas, frituras e ensopados.
oven Pizza, börek, fırında balık ve tatlılar için. | For pizza, pies, baked fish and desserts. | Para pizza, empanadas, pescado al horno y postres. | Für Pizza, Pasteten, Ofenfisch und Süßes. | Pour pizzas, tourtes, poisson au four et desserts. | Para pizza, tortas, peixe assado e doces.
fridge Kilerin {0} yerine {1} malzeme alır. | Your pantry holds {1} ingredients instead of {0}. | En tu despensa caben {1} ingredientes en vez de {0}. | Dein Vorrat fasst {1} statt {0} Zutaten. | Ton garde-manger contient {1} ingrédients au lieu de {0}. | Sua despensa passa de {0} para {1} ingredientes.
pans Pişirirken yıldız bölgesi genişler. | The star zone gets wider while cooking. | La zona de estrella es más ancha al cocinar. | Der Sternbereich beim Kochen wird breiter. | La zone étoile est plus large en cuisinant. | A área da estrela fica maior ao cozinhar.
`);
block('book.', `
village Köy Mutfağı | Village Kitchen | Cocina de Pueblo | Dorfküche | Cuisine du Village | Cozinha da Vila
lake Göl Sofrası | Lakeside Table | Mesa del Lago | Tafel am See | La Table du Lac | Mesa do Lago
sweet Tatlı Defteri | The Sweet Book | Cuaderno Dulce | Das süße Buch | Carnet Sucré | Caderno Doce
`);
block('ing.', `
tomato Domates | Tomato | Tomate | Tomate | Tomate | Tomate
potato Patates | Potato | Patata | Kartoffel | Pomme de terre | Batata
onion Soğan | Onion | Cebolla | Zwiebel | Oignon | Cebola
pepper Biber | Pepper | Pimiento | Paprika | Poivron | Pimentão
carrot Havuç | Carrot | Zanahoria | Karotte | Carotte | Cenoura
eggplant Patlıcan | Eggplant | Berenjena | Aubergine | Aubergine | Berinjela
spinach Ispanak | Spinach | Espinaca | Spinat | Épinard | Espinafre
garlic Sarımsak | Garlic | Ajo | Knoblauch | Ail | Alho
mushroom Mantar | Mushroom | Champiñón | Pilz | Champignon | Cogumelo
lemon Limon | Lemon | Limón | Zitrone | Citron | Limão
apple Elma | Apple | Manzana | Apfel | Pomme | Maçã
strawberry Çilek | Strawberry | Fresa | Erdbeere | Fraise | Morango
pumpkin Balkabağı | Pumpkin | Calabaza | Kürbis | Citrouille | Abóbora
corn Mısır | Corn | Maíz | Mais | Maïs | Milho
milk Süt | Milk | Leche | Milch | Lait | Leite
egg Yumurta | Egg | Huevo | Ei | Œuf | Ovo
cheese Peynir | Cheese | Queso | Käse | Fromage | Queijo
butter Tereyağı | Butter | Mantequilla | Butter | Beurre | Manteiga
yogurt Yoğurt | Yogurt | Yogur | Joghurt | Yaourt | Iogurte
honey Bal | Honey | Miel | Honig | Miel | Mel
flour Un | Flour | Harina | Mehl | Farine | Farinha
rice Pirinç | Rice | Arroz | Reis | Riz | Arroz
pasta Makarna | Pasta | Pasta | Nudeln | Pâtes | Massa
sugar Şeker | Sugar | Azúcar | Zucker | Sucre | Açúcar
oil Zeytinyağı | Olive Oil | Aceite | Olivenöl | Huile d’olive | Azeite
spice Baharat | Spices | Especias | Gewürze | Épices | Temperos
chocolate Çikolata | Chocolate | Chocolate | Schokolade | Chocolat | Chocolate
`);
block('dish.', `
menemen Menemen | Menemen | Menemen | Menemen | Menemen | Menemen
tomato_soup Domates Çorbası | Tomato Soup | Sopa de Tomate | Tomatensuppe | Soupe de Tomates | Sopa de Tomate
fries Patates Kızartması | French Fries | Patatas Fritas | Pommes frites | Frites | Batata Frita
omelette Ispanaklı Omlet | Spinach Omelette | Tortilla de Espinacas | Spinatomelett | Omelette aux Épinards | Omelete de Espinafre
pilaf Tereyağlı Pilav | Butter Pilaf | Arroz con Mantequilla | Butterreis | Riz au Beurre | Arroz na Manteiga
compote Elma Kompostosu | Apple Compote | Compota de Manzana | Apfelkompott | Compote de Pommes | Compota de Maçã
baked_potato Kumpir | Loaded Baked Potato | Patata Asada Rellena | Ofenkartoffel | Pomme de Terre Garnie | Batata Recheada
baked_fish Fırında Balık | Baked Fish | Pescado al Horno | Ofenfisch | Poisson au Four | Peixe Assado
yogurt_eggplant Yoğurtlu Patlıcan | Eggplant with Yogurt | Berenjena con Yogur | Aubergine mit Joghurt | Aubergine au Yaourt | Berinjela com Iogurte
stuffed_pepper Biber Dolması | Stuffed Peppers | Pimientos Rellenos | Gefüllte Paprika | Poivrons Farcis | Pimentão Recheado
pumpkin_soup Balkabağı Çorbası | Pumpkin Soup | Crema de Calabaza | Kürbissuppe | Soupe de Citrouille | Sopa de Abóbora
imam İmambayıldı | Stuffed Eggplant | Berenjena Rellena | Gefüllte Aubergine | Aubergine Farcie | Berinjela Recheada
mushroom_pasta Mantarlı Makarna | Mushroom Pasta | Pasta con Champiñones | Pilznudeln | Pâtes aux Champignons | Massa com Cogumelos
spinach_pie Ispanaklı Börek | Spinach Pie | Pastel de Espinacas | Spinatpastete | Tourte aux Épinards | Torta de Espinafre
pizza Köy Pizzası | Village Pizza | Pizza Campesina | Landpizza | Pizza Paysanne | Pizza da Roça
perch_pan Tavada Tatlı Su Levreği | Pan-Fried Perch | Perca a la Sartén | Gebratener Barsch | Perche Poêlée | Perca na Frigideira
fish_soup Balık Çorbası | Fish Soup | Sopa de Pescado | Fischsuppe | Soupe de Poisson | Sopa de Peixe
trout_butter Tereyağlı Alabalık | Butter Trout | Trucha a la Mantequilla | Forelle in Butter | Truite au Beurre | Truta na Manteiga
carp_bake Fırında Sazan | Baked Carp | Carpa al Horno | Ofenkarpfen | Carpe au Four | Carpa Assada
pike_cakes Turna Köftesi | Pike Cakes | Croquetas de Lucio | Hechtfrikadellen | Galettes de Brochet | Bolinhos de Lúcio
wels_stew Yayın Güveç | Catfish Stew | Guiso de Siluro | Welseintopf | Ragoût de Silure | Ensopado de Siluro
pancakes Ballı Pankek | Honey Pancakes | Tortitas con Miel | Honigpfannkuchen | Pancakes au Miel | Panquecas com Mel
rice_pudding Fırın Sütlaç | Baked Rice Pudding | Arroz con Leche al Horno | Ofen-Milchreis | Riz au Lait au Four | Arroz-Doce de Forno
corn_bread Ballı Mısır Ekmeği | Honey Cornbread | Pan de Maíz con Miel | Honig-Maisbrot | Pain de Maïs au Miel | Broa de Milho com Mel
apple_pie Elmalı Turta | Apple Pie | Tarta de Manzana | Apfelkuchen | Tarte aux Pommes | Torta de Maçã
strawberry_cake Çilekli Pasta | Strawberry Cake | Pastel de Fresas | Erdbeertorte | Gâteau aux Fraises | Bolo de Morango
souffle Çikolatalı Sufle | Chocolate Soufflé | Suflé de Chocolate | Schokoladensoufflé | Soufflé au Chocolat | Suflê de Chocolate
`);
block('drink.', `
tea İnce Belli Çay | Glass of Tea | Vaso de Té | Glas Tee | Verre de Thé | Copo de Chá
coffee Köpüklü Kahve | Foamy Coffee | Café con Espuma | Schaumkaffee | Café Mousseux | Café com Espuma
lemonade Ev Limonatası | Homemade Lemonade | Limonada Casera | Hausgemachte Limonade | Citronnade Maison | Limonada Caseira
hotchoc Sıcak Çikolata | Hot Chocolate | Chocolate Caliente | Heiße Schokolade | Chocolat Chaud | Chocolate Quente
muffin Yaban Mersinli Kek | Blueberry Muffin | Muffin de Arándanos | Blaubeermuffin | Muffin aux Myrtilles | Muffin de Mirtilo
cheesecake Dilim Pasta | Slice of Cake | Porción de Tarta | Stück Torte | Part de Gâteau | Fatia de Bolo
`);
block('item.', `
farm_wreath Hasat Çelengi | Harvest Wreath | Corona de Cosecha | Erntekranz | Couronne des Moissons | Guirlanda da Colheita
farm_scarecrow Neşeli Korkuluk | Cheerful Scarecrow | Espantapájaros Alegre | Fröhliche Vogelscheuche | Épouvantail Joyeux | Espantalho Alegre
farm_jams Reçel Kavanozları | Jam Jars | Tarros de Mermelada | Marmeladengläser | Pots de Confiture | Potes de Geleia
farm_rooster Seramik Horoz | Ceramic Rooster | Gallo de Cerámica | Keramikhahn | Coq en Céramique | Galo de Cerâmica
farm_fruitbowl Meyve Kâsesi | Fruit Bowl | Frutero | Obstschale | Coupe de Fruits | Fruteira
farm_pitcher Papatyalı Sürahi | Daisy Pitcher | Jarra con Margaritas | Krug mit Margeriten | Pichet de Marguerites | Jarra de Margaridas
farm_curtainbell Pirinç Çan | Brass Bell | Campana de Latón | Messingglocke | Cloche en Laiton | Sino de Latão
farm_recipeboard Tarif Tahtası | Recipe Board | Pizarra de Recetas | Rezepttafel | Ardoise à Recettes | Quadro de Receitas
farm_sunflower Ayçiçeği Saksısı | Potted Sunflower | Girasol en Maceta | Sonnenblume im Topf | Tournesol en Pot | Girassol no Vaso
farm_lavender Lavanta Kasası | Lavender Box | Caja de Lavanda | Lavendelkasten | Bac de Lavande | Caixa de Lavanda
farm_tulips Lale Vazosu | Vase of Tulips | Jarrón de Tulipanes | Tulpenvase | Vase de Tulipes | Vaso de Tulipas
farm_cactus Çiçekli Kaktüs | Blooming Cactus | Cactus en Flor | Blühender Kaktus | Cactus en Fleur | Cacto Florido
farm_dryflowers Kurutulmuş Çiçekler | Dried Flowers | Flores Secas | Trockenblumen | Fleurs Séchées | Flores Secas
farm_pressed Çiçek Tablosu | Pressed Flower Frame | Cuadro de Flores | Blütenbild | Herbier Encadré | Quadro de Flores
farm_duck Şanslı Ördek | Lucky Duck | Pato de la Suerte | Glücksente | Canard Porte-Bonheur | Pato da Sorte
farm_balloon Minik Balon | Tiny Hot-Air Balloon | Globo en Miniatura | Kleiner Heißluftballon | Mini-Montgolfière | Balãozinho
farm_tractor_model Oyuncak Traktör | Toy Tractor | Tractor de Juguete | Spielzeugtraktor | Tracteur Miniature | Trator de Brinquedo
farm_goldwheat Altın Başak Plaketi | Golden Wheat Plaque | Placa Espiga de Oro | Goldene Ährenplakette | Plaque de l’Épi d’Or | Placa Espiga de Ouro
farm_gingham Mavi Pötikare Gömlek | Blue Gingham Shirt | Camisa Azul de Cuadros | Blaues Karohemd | Chemise Vichy Bleue | Camisa Xadrez Azul
farm_overalls Yeşil Bahçıvan Tulumu | Green Overalls | Peto Verde | Grüne Latzhose | Salopette Verte | Macacão Verde
farm_floral Çiçekli Bluz | Floral Blouse | Blusa de Flores | Blumenbluse | Blouse à Fleurs | Blusa Florida
farm_knitvest Örgü Yelek | Knitted Vest | Chaleco de Punto | Strickweste | Gilet Tricoté | Colete de Tricô
farm_denim Kot Ceket | Denim Jacket | Chaqueta Vaquera | Jeansjacke | Veste en Jean | Jaqueta Jeans
farm_champion Panayır Şampiyonu Kazağı | Fair Champion Sweater | Jersey de Campeón | Champion-Pullover | Pull de Champion | Suéter de Campeão
farm_cowboy Kovboy Şapkası | Cowboy Hat | Sombrero Vaquero | Cowboyhut | Chapeau de Cow-boy | Chapéu de Vaqueiro
farm_strawbow Kurdeleli Hasır Şapka | Straw Hat with Ribbon | Sombrero de Paja con Lazo | Strohhut mit Schleife | Chapeau de Paille à Ruban | Chapéu de Palha com Laço
farm_sunhat Ayçiçekli Şapka | Sunflower Hat | Sombrero de Girasol | Sonnenblumenhut | Chapeau Tournesol | Chapéu de Girassol
farm_bluebandana Mavi Bandana | Blue Bandana | Bandana Azul | Blaues Bandana | Bandana Bleu | Bandana Azul
farm_cornhat Mısır Şapkası | Corn Hat | Gorro de Maíz | Maismütze | Bonnet Maïs | Gorro de Milho
`);
block('fish.', `
lake_perch Tatlı Su Levreği | European Perch | Perca | Flussbarsch | Perche | Perca
lake_trout Alabalık | Brown Trout | Trucha Común | Bachforelle | Truite Fario | Truta-Marrom
lake_carp Sazan | Common Carp | Carpa Común | Karpfen | Carpe Commune | Carpa Comum
lake_pike Turna | Northern Pike | Lucio | Hecht | Brochet | Lúcio
lake_wels Yayın | Wels Catfish | Siluro | Wels | Silure Glane | Siluro
lake_goldcarp Altın Sazan | Golden Carp | Carpa Dorada | Goldkarpfen | Carpe Dorée | Carpa Dourada
`);
block('fishd.', `
lake_perch Çizgili gövdesi ve turuncu yüzgeçleriyle sazlıkların meraklı avcısı. | A curious hunter of the reeds with stripes and orange fins. | Cazadora curiosa de los juncos, con rayas y aletas naranjas. | Ein neugieriger Jäger im Schilf mit Streifen und orangen Flossen. | Une chasseuse curieuse des roseaux, rayée et aux nageoires orange. | Caçadora curiosa dos juncos, com listras e nadadeiras laranja.
lake_trout Serin ve temiz suyu sever, yakalanınca sudan sıçrar. | Loves cool, clean water and leaps when hooked. | Le gusta el agua fresca y limpia, y salta al picar. | Liebt kühles, klares Wasser und springt am Haken. | Aime l’eau fraîche et claire, et bondit une fois ferrée. | Gosta de água fria e limpa, e salta quando é fisgada.
lake_carp Bıyıklarıyla dibi yoklar, ağır ve sabırlı çeker. | Feels the bottom with its barbels and pulls slow and heavy. | Tantea el fondo con sus barbillas y tira con calma y fuerza. | Tastet mit den Barteln den Grund ab und zieht ruhig und schwer. | Fouille le fond avec ses barbillons et tire lentement, avec force. | Tateia o fundo com os barbilhões e puxa com calma e força.
lake_pike Sazların arasında kıpırdamadan bekler, sonra ok gibi fırlar. | Waits motionless among the reeds, then shoots out like an arrow. | Espera inmóvil entre los juncos y sale como una flecha. | Lauert reglos im Schilf und schießt dann los wie ein Pfeil. | Attend immobile dans les roseaux, puis file comme une flèche. | Espera imóvel entre os juncos e dispara como uma flecha.
lake_wels Gölün derin çukurlarının dev bıyıklısı. Sağlam olta ister. | The whiskered giant of the lake's deep holes. Bring a strong rod. | El gigante bigotudo de las pozas del lago. Lleva una caña fuerte. | Der bärtige Riese der tiefen Löcher. Bring eine starke Rute mit. | Le géant moustachu des fosses du lac. Il faut une canne solide. | O gigante bigodudo dos poços fundos. Leve uma vara forte.
lake_goldcarp Köylüler onu görenin hasadının bol olacağını söyler. Çok nadirdir. | Villagers say whoever sees it will have a rich harvest. Very rare. | Dicen que quien la ve tendrá una gran cosecha. Muy rara. | Wer ihn sieht, dem winkt eine reiche Ernte, sagt man. Sehr selten. | On dit que la voir promet une belle récolte. Très rare. | Dizem que quem a vê terá boa colheita. Muito rara.
`);
block('fishhint.', `
lake_perch Sazlıkta sık görülür | Common in the reeds | Frecuente en los juncos | Häufig im Schilf | Fréquente dans les roseaux | Comum nos juncos
lake_trout İskelede daha sık | More often at the jetty | Más frecuente en el muelle | Öfter am Steg | Plus fréquente au ponton | Mais comum no píer
lake_carp Gölün her yerinde | All over the lake | Por todo el lago | Überall im See | Partout dans le lac | Em todo o lago
lake_pike Sandaldan uzağa at | Cast far from the rowboat | Lanza lejos desde la barca | Weit vom Boot auswerfen | Lance loin depuis la barque | Lance longe do barco
lake_wels Derin suda, güçlü oltayla | Deep water, strong rod | Aguas hondas, caña fuerte | Tiefes Wasser, starke Rute | Eau profonde, canne solide | Água funda, vara forte
lake_goldcarp Çok nadir, derinde | Very rare, in the deep | Muy rara, en lo hondo | Sehr selten, in der Tiefe | Très rare, en profondeur | Muito rara, no fundo
`);
block('spot.', `
lake_reeds Sazlık Kıyı | Reed Bank | Orilla de Juncos | Schilfufer | Rive aux Roseaux | Margem dos Juncos
lake_jetty Göl İskelesi | Lake Jetty | Muelle del Lago | Seesteg | Ponton du Lac | Píer do Lago
lake_deep Derin Su | Deep Water | Aguas Hondas | Tiefes Wasser | Eau Profonde | Água Funda
`);
/* mimariyle kullanılmayan eski farm.* anahtarı kalmasın */
for (const l of LANGS) for (const k of Object.keys(L[l])) if (k.startsWith('farm.') && !seen.has(k)) delete L[l][k];
fs.writeFileSync(LOC, src.slice(0, at) + 'window.LOCALE_DATA=' + JSON.stringify(L) + ';\n'); console.log(n + ' anahtar × 6 dil yazıldı');
