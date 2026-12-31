export const ES = `
#el Fuego / Hielo / Rayo / Naturaleza / Tierra / Agua / Luz / Sombra
#elp Ascua / Escarcha / Arco / Espina / Roca / Marea / Alba / Noche
#role Guardián / Guerrero / Tirador / Mago / Asesino / Apoyo
#u.guard Centinela de escoria / Escudo de escarcha / Pararrayos / Guardián de corteza / Baluarte de basalto / Baluarte de marea / Altar de zafiro / Baluarte nocturno
#u.warrior Hacha de ascuas / Garra helada / Cortador de arco / Espada de espinas / Hendedor de rocas / Hoja de la corriente / Maestro del alba / Hoja nocturna
#u.archer Arquero de ascuas / Aguja de hielo / Lancero voltio / Lanzasemillas / Hondero de guijarros / Arquero de las olas / Cazador de rayos / Arquero de niebla
#u.mage Tejedor de llamas / Ingeniero de escarcha / Vidente de tormentas / Tejedor de esporas / Maestro cristalero / Sabio de las mareas / Vidente del prisma / Tejedor de sombras
#u.assassin Espectro de carbón / Rastro frío / Explorador de chispas / Sombra de espinas / Piedra rota / Espectro del flujo / Cuchillo de brillo / Crepúsculo
#u.support Sanador de ascuas / Manto de hielo / Técnico voltio / Cuidador de brotes / Reparador rúnico / Médico del agua / Portador del farol / Sacerdote nocturno
#skn Baluarte: {e} / Tajo: {e} / Disparo: {e} / Explosión: {e} / Salto: {e} / Cura: {e}
#diff Fácil / Normal / Difícil / Pesadilla / Diluvio
#r Conducción / Estallido / Incendio / Helada profunda / Destello solar / Deterioro / Vapor / Eclipse
#st Quemadura / Frío / Descarga / Veneno / Grieta / Mojado / Maldición / Marca de luz / Vapor / Deterioro / Eclipse
#title Aprendiz / Oficial / Fogonero / Maestro fundidor / Obrero de runas / Maestro forjador / Arquitecto del Aether / El último forjador
#arch Infante / Pesado / A distancia / Corredor / Hechicero / Apoyo
#fam Cristal / Energía / Geometría / Ciclo / Fusión / Táctica
#pfam Economía / Energía / Física / Carga elemental / Fusión de unidades / Combate de clase / Combate elemental / Defensa / Arkana / Híbrido
#doc Equilibrado / Blindados primero / A distancia primero
#wk Normal / Élite / Jefe
#m Cristal de ascuas / Cristal de escarcha / Cristal de chispas / Cristal de flor / Cristal de piedra / Cristal de marea / Cristal del alba / Cristal de sombra / Lente doble / Neutralizador / Condensador / Resonador / Dinamo / Contrapeso / Bobina de arco / Concentrador / Batería / Rebosadero / Banco de carga / Templador / Aleta izquierda / Aleta derecha / Rebotador / Cojín / Imán / Repulsor / Rampa / Rodillo / Puerta de un sentido / Freno / Separador / Espejo gemelo / Puerta del eco / Elevador / Muelle de retorno / Incubadora / Relé / Lazo fraterno / Decantador / Lente de rescate / Infusor de ascuas / Infusor de escarcha / Infusor de tormenta / Infusor de flor / Infusor de piedra / Infusor de marea / Infusor del alba / Infusor de sombra / Mezclador de prisma / Lente focal / Chip de chatarra / Sello de fundición / Baliza de explorador / Marca de artesano / Llave de guardián / Llave de tirador / Llave de apoyo / Relé salvaje / Baliza de fusión / Sobrecarga
@mt
crystal Al tocarlo: +{v} de carga de {el} y +2 de energía.
secondEl +{v} de carga al segundo elemento más fuerte del orbe.
neutralize Convierte la carga más débil en energía (hasta {v}).
energy Al tocarlo: +{v} de energía.
resonate Cada cristal tocado seguido da +{v} de energía.
fastE +{v} de energía si el orbe llega rápido.
heavyE +{v} de energía si lo toca un orbe pesado.
metalE +{v} de energía cada vez que toca un módulo de metal.
slowE +{v} de energía si el orbe pasa despacio.
batteryE El primer orbe de la oleada empieza con +{v} de energía.
overflowE +{v} de energía si el orbe tiene más de {min}.
bankE Guarda hasta {v} de energía sobrante para el siguiente lanzamiento.
tripleE +{v} de energía cuando el orbe ha tocado 3 cristales distintos.
pushL Lanza el orbe hacia la izquierda.
pushR Lanza el orbe hacia la derecha.
bounceUp Hace rebotar el orbe hacia arriba.
cushion Frena el orbe, así es más fácil acertar en los portales.
attract Atrae los orbes cercanos.
repel Aparta los orbes cercanos.
ramp Desliza el orbe hacia el centro del tablero.
roller Acelera el orbe en la dirección que lleva.
gate Abierta solo desde arriba; el orbe que viene de abajo se vuelve. Pasar da +{v} de energía.
brake Frena un orbe rápido hasta {v} como máximo.
split Suelta un orbe hermano con el {share} % de la energía.
mirror Parte el orbe en dos mitades iguales que se separan.
echoUp Devuelve el orbe hacia arriba una vez.
lift Sube un orbe con menos de {v} de energía.
spring Lanza el orbe hacia arriba como un muelle.
hatch Poco después nace un pequeño orbe hermano.
relayE Cada orbe nacido de una división recibe +{v} de energía.
sibling +{v} de energía cuando los dos hermanos llegan a un portal.
decantE +{v} de energía cada vez que el orbe regresa.
rescueE Un orbe atascado va hacia tu clase objetivo y recibe +{v} de energía.
infuse Convierte la carga más débil en {el} y añade +{v}.
prismMix +{v} de carga a los dos elementos más fuertes.
focus +{v} de carga a tu elemento elegido.
salvage +{v} de Oro por cada uno de los dos primeros toques distintos.
seal Un orbe que llega con {min} de energía o más da +{v} de Oro.
scout Un orbe que cae en tu clase objetivo da +{v} de Oro.
artisan El primer lanzamiento tras vencer a una élite da +{v} de Arkana (una vez por región).
keyRole Un orbe en el portal {role} recibe +{v} de energía.
wildPush Empuja el orbe hacia la clase que menos tienes.
mergeBeacon +{v} de energía si ya tienes la unidad invocada.
overload Tras {min} choques, el orbe recibe +{v} de energía y aterriza.
@@orb
ORB01 Orbe normal | Sencillo y fiable. Uno es gratis en cada oleada.
ORB02 Orbe pesado | Pesa y rebota poco. Rompe piedras: cada una da +5 de energía.
ORB03 Orbe de eco | Suelta un hermano en el primer cristal o módulo de ciclo que toca.
ORB04 Orbe fantasma | Atraviesa las dos primeras clavijas, pero recoge los cristales.
ORB05 Orbe magnético | Se siente atraído por los módulos de metal cercanos.
ORB06 Orbe de fuego | Empieza con 8 de carga de fuego.
ORB07 Orbe prismático | Al aterrizar, +2 de energía por tus dos elementos más fuertes.
ORB08 Orbe del caos | Se comporta como pesado o desbordante. Lo sabes antes de lanzarlo.
ORB09 Orbe de hielo | Empieza con 8 de carga de hielo y cae más despacio.
ORB10 Orbe desbordante | Cada uno de los tres primeros cristales da +2 de energía.
ORB11 Orbe ancla | Apenas se desvía. Las aletas lo empujan más.
ORB12 Orbe gemelo | Cae como dos hermanos pequeños que comparten la energía.
@@f
F01 Forja ancestral | Tablero equilibrado. Empieza con Condensador, Aleta izquierda y Lente focal.
F02 Forja de magma | Los orbes pesados reciben +4 de energía. En el centro hay un lecho blando.
F03 Forja de tormenta | Los orbes nacidos de una división reciben +4 de energía. El carril es estrecho.
F04 Forja del vacío | Los orbes que vuelven a subir reciben +1 de energía. La bajada es larga y sinuosa.
F05 Forja de la vida | El primer orbe empieza con +2 de carga de naturaleza. Muchas clavijas, poca velocidad.
F06 Forja de cristal | Los orbes se desvían menos y rebotan menos.
F07 Forja del sol | El primer orbe empieza con +2 de carga de luz. Una puerta está al revés.
F08 Forja del caos | +1 de carga a los dos elementos más fuertes. Los ángulos raros dificultan apuntar.
@@b
garden Jardines olvidados | Las raíces abrazaron los engranajes. Aquí nació la primera chispa de la forja.
ash Fundiciones de ceniza | Los calderos aún hierven, pero nadie los vigila.
frost Fortaleza helada | El aliento de los últimos compañeros sigue suspendido en el hielo.
storm Islas de la tormenta | Entre los puentes rotos solo viaja el rayo.
void Ciudad del vacío | Cada nombre olvidado espera aquí tras una máscara.
core Núcleo del mundo | El corazón del Aether aún late. Es hora de forjarlo de nuevo.
@@mode
campaign Campaña | Tres regiones, treinta oleadas, tres jefes.
endless Sin fin | Oleadas que nunca terminan. ¿Hasta dónde llevarás tu récord?
daily Partida diaria | Tablero y reglas fijos para hoy. El día cambia a medianoche UTC; los récords quedan en este dispositivo.
mastery Maestría | 30 pruebas breves, cada una con un solo objetivo.
sandbox Campo de pruebas | Recursos ilimitados para probar con libertad. No da progreso.
@@s
S01 Primera guardia | Gana 5 oleadas.
S02 Tres en uno | Fusiona 3 veces y supera la oleada 6.
S03 Dos raíces | Mantén 2 lazos de elemento activos a la vez.
S04 Valla firme | Gana 5 oleadas sin que el núcleo sufra daño.
S05 Cuatro centinelas | Vence al jefe con 4 unidades como máximo en el campo.
S06 Cuatro llamas | Coloca 4 unidades de fuego distintas.
S07 Mano pesada | Lanza el Orbe pesado 5 veces.
S08 Sala de calderas | Provoca la reacción Vapor 3 veces.
S09 Trabajo fino | Sube un módulo al nivel 3.
S10 Contrarreloj | Vence al jefe en 60 segundos.
S11 Doble escarcha | Coloca 2 unidades de hielo distintas y supera la oleada 7.
S12 Tormenta de cristal | Provoca la reacción Estallido 5 veces.
S13 Manos cálidas | Cura 3 veces con Apoyos.
S14 Irrompible | Termina la oleada 5 con al menos 80 de vida en el núcleo.
S15 Ejército humilde | Vence al jefe sin unidades de más de 2 estrellas.
S16 Aguacero | Haz llegar 6 orbes con un solo lanzamiento. Los orbes empiezan con +18 de energía.
S17 Conductor | Provoca la reacción Conducción 5 veces.
S18 Cuatro arcos | Coloca 4 Tiradores.
S19 Versátil | Usa 3 familias de módulos a la vez.
S20 Dos puertas | Mantén cerrados al menos 2 carriles en la oleada del jefe.
S21 Bumerán | Haz subir orbes 5 veces.
S22 Susurro | Aplica 4 maldiciones.
S23 Sol negro | Provoca la reacción Eclipse 3 veces.
S24 Bolsa vacía | Gana 6 oleadas gastando 100 de Oro como máximo.
S25 Entre dos luces | Vence al jefe con 3 unidades de sombra y 2 de luz en el campo.
S26 Cuatro oficios | Mantén 4 lazos de clase activos a la vez.
S27 Cinco colores | Coloca 5 elementos distintos.
S28 La cuarta estrella | Consigue una unidad de 4 estrellas fusionando.
S29 Orbe lleno | Alcanza 50 de energía con un solo orbe. Los orbes empiezan con +18 de energía.
S30 Los últimos cuatro | Vence al último jefe con 4 unidades como máximo en el campo.
@@p
P001 Libre comercio | El Orbe normal cuesta {v} de Oro menos.
P002 Calderero | +{v} de Oro en cada oleada.
P003 Paga de élite | +{v} de Oro por ganar una oleada de élite.
P004 Parte del jefe | +{v} de Oro por vencer a un jefe.
P005 Recuperación | Las unidades se venden un {v} % más caras.
P006 Victoria limpia | +{v} de Oro si el núcleo no sufre daño.
P007 Gasto medido | +{v} de Oro con un lanzamiento de pago como máximo por oleada.
P008 Ronda de banco | Una renovación de tienda gratis por oleada.
P009 Ahorro | +{v} de Oro si tienes 100 de Oro al final de la oleada.
P010 Buen comprador | El primer orbe de pago de la oleada cuesta {v} de Oro menos.
P011 Primera chispa | Cada orbe empieza con +{v} de energía.
P012 Contacto rápido | Los dos primeros golpes rápidos contra clavijas dan +{v} de energía cada uno.
P013 Contacto lento | El primer golpe lento contra una clavija da +{v} de energía.
P014 Alta tensión | +{v} de energía cuando un orbe llega a 25.
P015 Tríada | +{v} de energía tras tocar 3 cristales.
P016 Primera puerta | El primer orbe que llega en la oleada recibe +{v} de energía.
P017 Corriente débil | Un orbe que llega con menos de 12 de energía recibe +{v}.
P018 Disparo temprano | El primer lanzamiento de la oleada empieza con +{v} de energía.
P019 Industria pesada | Los orbes pesados reciben +{v} de energía.
P020 Corriente circular | +{v} de energía cada vez que el orbe regresa.
P021 Mano firme | Los orbes se desvían un {v} % menos.
P022 Carril ancho | Añade dos posiciones de lanzamiento.
P023 Rebote vivo | El primer rebote es un {v} % más fuerte.
P024 Casco engrasado | Los orbes pesados pierden un {v} % menos de velocidad en el aire.
P025 Velo fino | El Orbe fantasma atraviesa una clavija más.
P026 Campo fuerte | Los imanes atraen un {v} % más.
P027 Primer impulso | El primer módulo tocado acelera el orbe un {v} %.
P028 Rescate rápido | Los orbes atascados se guían antes.
P029 Hermano menor | El primer orbe nacido de una división recibe +{v} de energía.
P030 Circuito cerrado | Cada regreso da otros +{v} de energía.
P031 Veta de fuego | El primer cristal de fuego da +{v} de carga.
P032 Veta de hielo | El primer cristal de hielo da +{v} de carga.
P033 Veta de rayo | El primer cristal de rayo da +{v} de carga.
P034 Veta de naturaleza | El primer cristal de naturaleza da +{v} de carga.
P035 Veta de tierra | El primer cristal de tierra da +{v} de carga.
P036 Veta de agua | El primer cristal de agua da +{v} de carga.
P037 Veta de luz | El primer cristal de luz da +{v} de carga.
P038 Veta de sombra | El primer cristal de sombra da +{v} de carga.
P039 Doble resonancia | +{v} de energía cuando dos elementos están casi iguales.
P040 Enfoque | Cada orbe empieza con {v} de carga de tu elemento.
P041 Cuartel extra | +{v} hueco de reserva.
P042 Prima de fusión | La primera fusión de cada oleada da +{v} de Oro.
P043 Tercera estrella | Tu primera fusión de 3 estrellas da +{v} de Arkana.
P044 Cuarta estrella | Tu primera fusión de 4 estrellas da +{v} de Oro.
P045 Quinta estrella | Tu primera fusión de 5 estrellas repara {v} del núcleo.
P046 Llamada familiar | Un orbe que coincide con una unidad tuya recibe +{v} de energía.
P047 Primer trato | La primera venta de cada oleada da +{v} de Oro.
P048 Tres oficios | Con 3 clases en el campo, huecos de campo +{v}.
P049 Seis colores | Con 6 elementos en el campo, huecos de reserva +{v}.
P050 Veterano | Las unidades de 2 estrellas tienen +{v} % de vida.
P051 Armadura gruesa | Los Guardianes tienen +{v} % de vida.
P052 Escudo listo | Los Guardianes empiezan con {v} de escudo.
P053 Acero afilado | Los Guerreros tienen +{v} % de ataque.
P054 Primer golpe | El primer golpe de un Guerrero hace +{v} % de daño.
P055 Largo alcance | Los Tiradores tienen +{v} de alcance.
P056 Ojo agudo | Los Tiradores tienen +{v} puntos de crítico.
P057 Conjuro rápido | Los Magos usan sus habilidades un {v} % antes.
P058 Explosión amplia | Las zonas de los Magos son un {v} % más amplias.
P059 Paso de sombra | Los Asesinos atacan un {v} % más rápido.
P060 Maestro sanador | Curación de los Apoyos +{v} %.
P061 Ascuas vivas | Daño de quemadura +{v} %.
P062 Frío cortante | El frío ralentiza {v} puntos más.
P063 Cadena larga | El rayo en cadena salta a +{v} objetivo.
P064 Veneno profundo | Daño de veneno +{v} %.
P065 Piel de piedra | Las unidades de tierra tienen +{v} de armadura.
P066 Primera lluvia | La primera cura de agua de la oleada devuelve +{v}.
P067 Escudo brillante | Las barreras de luz son un {v} % más fuertes.
P068 La noche se alimenta | Las unidades de sombra recuperan el {v} % del daño que hacen.
P069 Reacción ágil | Las reacciones ocurren un {v} % más a menudo.
P070 Primera reacción | La primera reacción del combate hace +{v} % de daño.
P071 Núcleo fuerte | Vida máxima del núcleo +{v}.
P072 Reparación regional | Una región nueva repara {v} más del núcleo.
P073 Filas listas | La primera línea empieza con {v} de escudo.
P074 Doble cerrojo | La primera filtración de la oleada hace un {v} % menos de daño.
P075 Último telón | Con menos de media vida, el núcleo empieza con {v} de escudo.
P076 Cazador de gigantes | Los jefes hacen un {v} % menos de daño.
P077 Saber de élites | El primer golpe de una élite a cada unidad es un {v} % más débil.
P078 Manos limpias | Los Apoyos quitan efectos dañinos {v} vez por oleada.
P079 Estandarte caído | Si cae alguien de la primera línea, los demás ganan {v} de escudo.
P080 Último centinela | La última unidad en pie tiene +{v} % de ataque.
P081 Veta de élite | +{v} de Arkana por ganar una oleada de élite.
P082 Veta de jefe | +{v} de Arkana por vencer a un jefe.
P083 Primer pedido | El primer módulo de cada región cuesta {v} de Arkana menos.
P084 Primera mejora | La primera mejora de cada región cuesta {v} de Arkana menos.
P085 Primer engaste | El primer hueco de cada región cuesta {v} de Arkana menos.
P086 Segunda mano | Los módulos se venden {v} puntos más caros.
P087 Tres familias | Con 3 familias de módulos, el primer orbe de la oleada recibe +{v} de energía.
P088 Engaste vacío | Con un hueco vacío, el orbe gratis recibe +{v} de energía.
P089 Obra maestra | El primer toque a un módulo de nivel 3 da +{v} de energía.
P090 Herramientas nuevas | El primer toque a un módulo recién puesto da +{v} de energía.
P091 Luz de estrella | Con una unidad de 3 estrellas, el núcleo repara {v} por oleada.
P092 Cuatro clases | Con 4 clases en el campo, ataque +{v} %.
P093 Cuatro elementos | Con 4 elementos en el campo, vida +{v} %.
P094 Uno de cada | Sin repetidas en el campo, movimiento +{v} %.
P095 Filas ordenadas | Con 2 unidades delante y 2 detrás, el frente gana un escudo del {v} % de su vida.
P096 Primera caza | La primera élite de la partida da +{v} de Oro.
P097 Contacto del jefe | La primera unidad golpeada por un jefe gana {v} de escudo.
P098 Abundancia | Un orbe que llega con 50 de energía da +{v} de Oro.
P099 Cuidar al débil | La unidad con menos vida empieza con {v} de escudo.
P100 Triple reacción | Si hay 3 reacciones distintas en un combate, el próximo primer orbe recibe +{v} de energía.
@tw
burn2 Quema a quien golpea. Doble quemadura con 3 estrellas, zona de fuego con 4.
chill Enfría a quien golpea. Tres fríos congelan.
chain El rayo salta a un enemigo cercano y lo electriza.
poison Envenena a quien golpea. Doble veneno con 3 estrellas.
fracture Agrieta la armadura de quien golpea.
tide Moja a los enemigos y cura un poco al aliado más herido.
barrier Deja una marca de luz y da una barrera al aliado más herido.
drain Maldice y recupera como vida parte del daño.
zeal El aliado curado golpea más fuerte durante 4 segundos.
frostveil Da una barrera al aliado curado y enfría a los enemigos a su alrededor.
overclock El aliado curado ataca más rápido durante 4 segundos.
regrowth La cura continúa durante 3 segundos.
harden El aliado curado tiene más armadura durante 4 segundos.
twinheal Cura también a un segundo herido.
halo Da al aliado curado una barrera de luz.
siphon Roba vida al enemigo más cercano y la entrega.
@skd
guard Atrae a los enemigos cercanos y gana un escudo.
warrior Corta a dos enemigos a la vez.
archer Hace un disparo potente a un objetivo lejano.
mage Provoca una explosión alrededor del objetivo.
assassin Salta hacia hechiceros, apoyos y tiradores de la retaguardia y esquiva los 3 golpes siguientes.
support Cura al aliado más herido.
@sk3
guard 3 estrellas: también da escudo a los aliados cercanos.
warrior 3 estrellas: corta a tres enemigos a la vez.
archer 3 estrellas: la flecha atraviesa a dos enemigos más.
mage 3 estrellas: la explosión resuena una vez.
assassin 3 estrellas: prefiere enemigos con poca vida.
support 3 estrellas: quita los efectos dañinos del aliado.
@sk5
guard 5 estrellas: protege a los aliados cercanos durante 3 segundos.
warrior 5 estrellas: lanza una onda de choque hacia delante.
archer 5 estrellas: hace llover flechas sobre cinco objetivos.
mage 5 estrellas: suelta una explosión enorme donde hay más enemigos.
assassin 5 estrellas: golpea tres veces y se retira.
support 5 estrellas: da barrera y vida a todos los aliados.
@esyn
fire.0 Daño +10 %
fire.1 La quemadura dura 1 s más
fire.2 Una explosión pequeña cada 8 s
ice.0 Ralentización +5 puntos
ice.1 Congela un 15 % antes
ice.2 Una ralentización amplia cada 12 s
volt.0 Velocidad de ataque +8 %
volt.1 Cadena +1 objetivo
volt.2 Un golpe de tormenta cada 10 s
nature.0 Curación +8 %
nature.1 El veneno dura 1 s más
nature.2 Una raíz aliada cada 15 s
earth.0 Armadura +5
earth.1 12 de escudo inicial
earth.2 Un temblor cada 12 s
water.0 Curación +10 %
water.1 1 limpieza por oleada
water.2 Una marea curativa cada 12 s
light.0 8 de escudo inicial
light.1 Daño +5 %
light.2 15 de escudo cada 15 s
shadow.0 Robo de vida +5 %
shadow.1 Maldición +5 puntos
shadow.2 Un estallido espectral cada 12 s
@rsyn
guard Vida de los Guardianes +{v} %
warrior Ataque de los Guerreros +{v} %
archer Crítico de los Tiradores +{v} puntos
mage Espera de los Magos −{v} %
assassin Daño al primer objetivo +{v} %
support Curación +{v} %
@rd
conduct Mojado + Descarga: la electricidad salta a dos enemigos cercanos.
shatter Frío + Grieta: mucho daño extra, el hielo se rompe.
wildfire Veneno + Quemadura: las llamas pasan a dos enemigos.
deepfreeze Mojado + Frío: el enemigo se congela 1 segundo.
sunburst Marca de luz + Quemadura: daño de luz alrededor.
decay Maldición + Veneno: daño y menos armadura durante 3 segundos.
steam Quemadura + Mojado: el enemigo falla más durante 2 segundos.
eclipse Marca de luz + Maldición: el enemigo recibe un 10 % más de daño durante 2 segundos.
@ab
pack Tres infantes juntos avanzan más rápido.
taunt Atrae a las unidades cuerpo a cuerpo.
statusHit Sus golpes causan: {st}.
sprint Corre a ratos.
deathZone Deja una zona venenosa al morir.
doubleShot Dispara dos flechas cada 4 tiros.
snare Inmoviliza a una unidad cada 5 golpes.
frontArmor Blindado contra ataques de frente.
heal Cura a los enemigos heridos.
heavy Golpea fuerte, pero tarda en cargar.
rage Ataca más fuerte con cada golpe que recibe.
resist Ignora la mitad del daño de {el}.
plated Lleva armadura gruesa.
zone Deja una zona dañina bajo tus unidades.
area Su ataque alcanza una zona pequeña.
shieldSelf Se protege cada cierto tiempo.
evade Esquiva el primer golpe.
repair Repara máquinas.
knockback Empuja a una unidad cada 3 golpes.
slowAura Ralentiza a las unidades cercanas.
slick El frío no le afecta.
hitShield Bloquea por completo los dos primeros golpes.
cone Sopla frío en un cono amplio.
deathBurst Estalla en fragmentos al morir.
charge Embiste por un carril marcado.
cleanse Quita los efectos dañinos de los enemigos.
quick Ataca más rápido.
chain Su disparo salta a una segunda unidad.
tailwind Acelera a los enemigos cercanos.
flank Rodea la primera línea y ataca por detrás.
strike Hace caer un rayo en un punto marcado.
stun Aturde un instante cada 4 golpes.
buff Hace que los enemigos cercanos ataquen más rápido.
aoeHeavy Lento, pero alcanza una zona amplia.
mist Absorbe parte del daño a distancia.
curseAura Maldice a las unidades cercanas.
phase Desaparece dos veces por un instante al perder vida.
bigBolt Dispara un proyectil lento y pesado.
lowHpSprint Acelera con menos de media vida.
spawnShield Entra en combate con un escudo.
prismShot Cada disparo lleva un elemento distinto.
dash Se lanza hacia delante si nadie le cierra el paso.
twoStatus Alterna quemadura y frío.
twoLane Lanza rayos por dos carriles a la vez.
slowHit Sus golpes ralentizan.
@sa
shield Se protege con un escudo.
zone Deja una zona dañina en el suelo.
charge Embiste por un carril marcado.
summon Llama a dos enemigos a su lado.
cone Rocía un cono amplio hacia delante.
slam Descarga un golpe pesado en una zona marcada.
toggle Activa y apaga su armadura. Golpea cuando esté apagada.
push Empuja a todos los que tiene delante.
aura Ralentiza a las unidades cercanas.
wall Levanta una barrera que se puede romper.
chain Lanza un rayo que salta entre unidades.
snipe Marca y dispara a la unidad más retrasada.
lane Golpea un carril marcado de punta a punta.
curse Maldice a varias unidades a la vez.
phase No se le puede apuntar durante un momento.
execute Marca y golpea a la unidad con menos vida.
prism Alterna entre dos elementos.
allyShield Da escudo a los enemigos cercanos.
silence Silencia a los Apoyos por un momento.
volley Dispara a varias unidades a la vez.
pulse Suelta una onda por todo el campo.
rotate Su armadura cambia de elemento. El mismo elemento apenas le afecta.
medics Llama a dos máquinas que lo reparan.
armordrop Su armadura cae un momento. Es tu oportunidad.
@bt
B01 Las raíces brotan por un carril marcado. El daño en zona y una formación equilibrada funcionan bien.
B02 Su armadura de cristal se renueva a menudo. Golpea sin parar.
B03 Aguanta los golpes fuertes con un Guardián y ataca de lejos.
B04 El vapor cubre dos carriles. Abre la formación y lleva un Apoyo.
B05 Su aliento helado frena el frente. Lleva un Apoyo que limpie y un Guardián resistente.
B06 Un muro de hielo cierra el paso. El daño a distancia y en zona lo supera.
B07 El rayo salta entre unidades juntas. Repártelas por los carriles.
B08 Un viento fuerte empuja el frente. Un Guardián y un sanador sostienen la línea.
B09 Quita la maldición y cura a los heridos. En la segunda fase busca a los más débiles.
B10 Desaparece dos veces y pide ayuda. Mezcla tus clases.
B11 Su armadura cambia de elemento. No dependas de uno solo.
B12 Derriba las máquinas de reparación y golpea cuando caiga su armadura.
@e
N01 Saqueador de musgo
N02 Escudo de raíz
N03 Esparcidor de esporas
N04 Corredor de espinas
N05 Setita
N06 Arquero de brotes
N07 Cazador de hiedra
N08 Escarabajo acorazado
N09 Pastor salvaje
N10 Rompetroncos
N11 Obrero de ceniza
N12 Tanque de escoria
N13 Hondero de ascuas
N14 Corredor de acero
N15 Araña de vapor
N16 Vigía del horno
N17 Guardia remachado
N18 Sombra de calor
N19 Soldador
N20 Brazo de grúa
N21 Guardia de nieve
N22 Gólem de escarcha
N23 Tirador de agujas
N24 Zorro helado
N25 Caparazón de cristal
N26 Tejedor de hielo
N27 Estatua agrietada
N28 Trineísta
N29 Farol de nieve
N30 Yelmo congelado
N31 Soldado de arco
N32 Gólem pararrayos
N33 Tirador voltio
N34 Saqueador del vendaval
N35 Gaviota del trueno
N36 Vidente de las nubes
N37 Caparazón de viento
N38 Escarabajo relámpago
N39 Reparador estático
N40 Campana de tormenta
N41 Centinela de niebla
N42 Torre maldita
N43 Arquero de sombra
N44 Explorador nocturno
N45 Fantasma roto
N46 Espíritu del vacío
N47 Portador de máscara
N48 Embestidor del ocaso
N49 Atador de almas
N50 Reflector
N51 Peón de Aether
N52 Caparazón del núcleo
N53 Flecha de prisma
N54 Mensajero del flujo
N55 Bestia de fusión
N56 Prisma corrupto
N57 Parásito de energía
N58 Cazador del núcleo
N59 Dron reparador
N60 Guardián de resonancia
EL01 Armadura de raíz
EL02 Cuenco de veneno
EL03 Sabueso de espinas
EL04 Sacerdote del bosque
EL05 Forjador de ceniza
EL06 Gólem grúa
EL07 Guardián del horno
EL08 Tanque de presión
EL09 General de escarcha
EL10 Monstruo de cristal
EL11 Vidente del invierno
EL12 Lanza helada
EL13 Guardián magnético
EL14 Tormenta de arcos
EL15 Cazador del cielo
EL16 Campana del trueno
EL17 El conde enmascarado
EL18 Vórtice de almas
EL19 Verdugo del vacío
EL20 Forjador perdido
EL21 Centinela del prisma
EL22 Patrulla de energía
EL23 Rompedor de fusión
EL24 Parásito de Aether
B01 Soberano de las raíces
B02 Prisma del jardín
B03 Titán fundido
B04 Ojo del horno
B05 Dragón de hielo
B06 Reina de escarcha
B07 Campana del cielo
B08 El molino de viento
B09 El forjador enmascarado
B10 Devorador del vacío
B11 Núcleo de Aether
B12 El último centinela
@@pact
calm Camino tranquilo | Sin reglas extra.
rush Camino veloz | +20 de Arkana. Enemigos más rápidos durante dos oleadas.
repair Camino de reparación | El núcleo gana +12 de vida.
bounty Camino del botín | +70 de Oro. Enemigos con un 8 % más de vida durante tres oleadas.
forge Camino del artesano | +25 de Oro y +8 de Arkana.
@why
orb Energía propia del orbe
level Nivel de la forja
crystal Cristales
surge Orbe desbordante
forge Rasgo de la forja
stone Piedra rota
twin Parte del gemelo
split Parte de la división
prism Prisma
@err
phase Ahora no es posible.
gold No tienes suficiente Oro.
arkana No tienes suficiente Arkana.
orbCap Has llegado al límite de lanzamientos de pago de esta oleada.
inbox Antes coloca, fusiona o vende las unidades en espera.
noFree Ya usaste el orbe gratis de esta oleada.
gone Eso ya no es posible.
max Ya está al máximo.
bag Tu bolsa de módulos está llena. Vende o coloca uno.
affUsed Ya cambiaste de elemento en esta oleada.
rule Las reglas de esta prueba no lo permiten.
slot Ese lugar aún no está abierto.
fieldFull El campo está lleno. Pasa una unidad a la reserva.
reserveFull La reserva está llena.
limit No más en esta oleada.
locked Ese hueco está bloqueado.
three Elige tres unidades iguales para fusionar.
mismatch Las tres deben tener el mismo nombre y las mismas estrellas.
last No puedes vender tu última unidad.
noUnits Coloca al menos una unidad en el campo.
loc Ahí no se puede poner.
@line
base Paga de la oleada
even Parte de la defensa
elite Élite
boss Jefe
clean Defensa limpia
@res
clear Todos los enemigos cayeron.
core El núcleo fue destruido.
boss El jefe quedó en pie.
timeout Se acabó el tiempo y el resto llegó al núcleo.
wipe No quedó ninguna unidad y el resto llegó al núcleo.
win Treinta oleadas han quedado atrás.
demo Superaste la última oleada de la demo.
quit Terminaste la partida.
@ach
bestWave Llega a la oleada {n}
runsDone Campañas completadas: {n}
merges Fusiones hechas: {n}
maxOrbsCast Orbes llegados con un solo lanzamiento: {n}
unitsFound Unidades distintas descubiertas: {n}
orbsTotal Orbes llegados en total: {n}
bossKinds Jefes distintos vencidos: {n}
tier3Kinds Módulos distintos en nivel 3: {n}
star2Made Consigue una unidad de 2 estrellas
star3Made Consigue una unidad de 3 estrellas
star4Made Consigue una unidad de 4 estrellas
star5Made Consigue una unidad de 5 estrellas
star4Kinds Unidades distintas con 4 estrellas: {n}
runStar4 Unidades de 4 estrellas en una partida: {n}
runStar5 Unidades de 5 estrellas en una partida: {n}
star5Kinds Unidades distintas con 5 estrellas: {n}
win_easy Completa la campaña en Fácil
win_normal Completa la campaña en Normal
win_hard Completa la campaña en Difícil
win_nightmare Completa la campaña en Pesadilla
win_cataclysm Completa la campaña en Diluvio
forgeWins Completa la campaña con {n} forjas distintas
forgesOpen Desbloquea las {n} forjas
mastery Pruebas de maestría superadas: {n}
@unl
chain6 Toca 6 cristales con un orbe.
elite2 Vence a 2 élites.
boss1 Vence a un jefe.
boss3 Vence a 3 jefes distintos.
boss5 Vence a 5 jefes distintos.
star3 Consigue una unidad de 3 estrellas.
star4 Consigue una unidad de 4 estrellas.
units10 Descubre 10 unidades distintas.
units20 Descubre 20 unidades distintas.
voltSyn Activa el lazo de rayo.
merge10 Fusiona 10 veces.
wave3 Llega a la oleada 3.
wave6 Llega a la oleada 6.
wave10 Llega a la oleada 10.
wave15 Llega a la oleada 15.
wave20 Llega a la oleada 20.
bossAsh Vence a un jefe en las Fundiciones de ceniza.
orbs6 Haz llegar 6 orbes con un lanzamiento o juega 15 partidas.
returns20 Haz subir orbes 20 veces o vence a un jefe en la Ciudad del vacío.
merge20 Fusiona 20 veces y vence a un jefe en los Jardines.
bossFrost Vence a un jefe en la Fortaleza helada.
syn5run10 Activa 5 lazos distintos y juega 10 partidas.
forge3win Completa la campaña con 3 forjas distintas.
win1 Completa una campaña.
biomeAsh Vence a un jefe o juega 3 partidas.
biomeStorm Vence a 2 jefes distintos o juega 5 partidas.
biomeVoid Llega a la oleada 21 o juega 8 partidas.
diff Completa la campaña en {d}.
scen Supera antes {n} pruebas o llega a la oleada {w}.
@ui
tagline Suelta orbes. Fusiona unidades. Protege el núcleo.
continue Continuar
newRun Nueva partida
collection Colección
mastery Maestría
settings Ajustes
credits Acerca de
help Cómo se juega
back Atrás
close Cerrar
ok OK
cancel Cancelar
confirm Confirmar
next Siguiente
skip Saltar
start Empezar
on Sí
off No
free Gratis
new Nuevo
locked Bloqueado
maxed Máx.
level Nivel {n}
xp {a} / {b} XP
offline Se juega sin conexión
waveN Oleada {n}
waveOf Oleada {n} / {m}
core Núcleo
gold Oro
arkana Arkana
pause Pausa
paused En pausa
resume Reanudar
quitRun Terminar partida
saveExit Guardar y salir
quitAsk La partida terminará y se guardarán tus resultados. ¿Terminar?
speed Velocidad {n}×
speedTip Velocidad del combate. No cambia el resultado.
chooseMode Elige un modo
difficulty Dificultad
forge Forja
affinity Elemento
affinityTip Un orbe que no toca ningún cristal invoca una unidad de este elemento. Puedes cambiarlo una vez por oleada.
strategy Clase objetivo
strategyTip Decide tu unidad inicial. El portal de esa clase brilla en el tablero.
seed Código de partida
seedTip El mismo código da las mismas oleadas y la misma tienda. Déjalo vacío para uno al azar.
startRun Empezar partida
overwrite Tienes una partida guardada. Si empiezas otra, esa termina.
tutorialRun Empezar con el tutorial
enemies Enemigos: {n}
enemiesTitle Esta oleada
nextWave Siguiente oleada
flankWarn Algunos enemigos atacan por detrás
bossIn Jefe: {n}
launch Soltar el orbe
aimHint Arrastra por el carril y suelta
oddsTitle Resultado probable
oddsNote 60 lanzamientos de prueba desde aquí. El real varía un poco.
energy Energía
energyRange Energía {a}–{b}
orbsLeft Lanzamientos de pago {n}/{m}
noOrbs No quedan orbes. La tienda vende más.
chaosHeavy Este orbe será pesado
chaosSurge Este orbe se desbordará
castResult Invocadas
castReason ¿Por qué este resultado?
whyCharge Carga más alta: {el}
whyTie Empate: gana tu elemento
whyAff No tocó cristales: tu elemento
energyTable Menos de 18: 1 unidad. 18: 2 unidades. 32: una 2★. 50: una 2★ y 2 unidades. 76: una 3★ (desde la región 2).
skipCast Ver resultado
battle Iniciar combate
battleOn Combate en curso
shop Tienda
tabOrb Orbes
tabUnit Unidades
tabMod Módulos
tabUp Mejoras
buy Comprar
sell Vender
sellFor Vender: {n} de Oro
sellForA Vender: {n} de Arkana
refresh Renovar
refreshLeft Renovaciones {n}/{m}
roleFilter Filtrar por clase (una vez por oleada)
allRoles Todas
soldOut Comprado
owned Tienes {n}
upgrade Mejorar
upgradeTo Mejorar a nivel {n}
openSlot Abrir un hueco de módulo
moreField Huecos de campo +1
moreReserve Huecos de reserva +2
placeMod Elige un hueco
bagTitle Bolsa
bagEmpty La bolsa está vacía
perOrb {n} por orbe
perCast {n} por lanzamiento
perWave {n} por oleada
modTier Nivel {n}
field Campo {n}/{m}
reserve Reserva {n}/{m}
inbox En espera
inboxHint La reserva está llena. Fusiona, vende o haz sitio.
merge Fusionar
mergeAll Fusionar todo
mergeAsk Usa {n} unidades y crea {m} nuevas.
mergeReady Listas para fusionar: {n}
mergePick Elige dónde se queda
toField Al campo
toReserve A la reserva
pickSlot Elige un lugar en el campo
undo Deshacer colocación
hp Vida
atk Ataque
rate Ritmo
armor Armadura
range Alcance
move Movimiento
dps Daño por segundo
skill Habilidad
bonds Lazos
bondsTip Cuentan las unidades distintas del campo. Las repetidas no cuentan.
noBonds Coloca dos unidades distintas del mismo elemento o clase.
doctrine Prioridad de ataque
starN Estrellas: {n}
perSec {n} por s
cooldown Cada {n} s
result Partida terminada
won Oleada ganada
lostWave La oleada pasó y golpeó el núcleo
runLost El núcleo ha caído
bossLost No se pudo detener al jefe
runWon Campaña completada
demoWon Demo completada
coreLoss Núcleo −{n}
coreHeal Núcleo +{n}
time Tiempo {n} s
dealt Daño hecho
taken Daño recibido
healed Curación
kills Vencidos
uptime En pie
reactions Reacciones
total Total
unitReport Informe de unidades
choosePassive Elige un poder
choosePassiveTip Se queda contigo hasta el final de la partida.
stackN {n}/{m}
rel Encaja con tu equipo
chooseChapter Elige tu camino
chapterTip El núcleo se repara y entras en una región nueva.
goEndless Seguir sin fin
finish Recoger recompensas
again Nueva partida
sameSeed Repetir código
toMenu Menú principal
bestUnit Unidad más fuerte
bestStar Estrella más alta
mergesN Fusiones {n}
orbsN Orbes llegados {n}
waveReached Oleada alcanzada
newRecord Nuevo récord
newUnlock Nuevos desbloqueos
newAch Nuevos logros
newAch1 Nuevo logro
rewards Recompensas
goal Objetivo
goalDone Objetivo cumplido
goalFail Objetivo no cumplido
passed Superada
units Unidades
orbs Orbes
modules Módulos
passives Poderes
foes Enemigos
forges Forjas
achievements Logros
records Récords
profile Perfil
unknown Aún sin descubrir
bestWave Mejor oleada
playedRuns Partidas jugadas
wonRuns Campañas completadas
timePlayed Tiempo en combate
filterAll Todo
abilities Capacidades
phase1 Fase 1
phase2 Fase 2
appears Región
usedN Usado {n} veces
today Hoy: {d}
bestToday Mejor de hoy: {n}
tries Intentos: {n}
sfx Efectos
music Música
mute Silenciar
fsOn Pantalla completa
fsOff Salir de pantalla completa
fsNo Este navegador no permite la pantalla completa. Desde una dirección web, usa «Añadir a pantalla de inicio».
motion Reducir movimiento
motionSys Según el sistema
shake Temblor de pantalla
flash Destello de golpes
dmgNums Números de daño
contrast Alto contraste
autoMerge Fusión automática
amOff No
amReserve Solo reserva
amAll También el campo
quality Calidad visual
qAuto Automática
qLow Baja
qMid Media
qHigh Alta
language Idioma
controls Teclas
pressKey Pulsa una tecla
resetKeys Restaurar teclas
k.cast Soltar el orbe
k.battle Iniciar combate
k.pause Pausa
k.left Apuntar a la izquierda
k.right Apuntar a la derecha
k.s1 Velocidad 1×
k.s2 Velocidad 2×
k.s3 Velocidad 3×
k.shop Tienda
k.merge Fusionar todo
data Datos guardados
export Exportar
import Importar
exportDone Tu archivo de guardado está listo.
saveTextTip Si aquí no se pueden guardar archivos, copia este texto y guárdalo.
copy Copiar
copied Copiado.
saveFile Guardar archivo
pickFile Elegir archivo
loadTextTip Pega aquí tu texto guardado o elige el archivo.
importAsk El archivo sustituirá tu progreso actual. ¿Continuar?
importBad No se pudo leer el archivo. Tu progreso no ha cambiado.
importDone Partida cargada.
resetAll Borrar progreso
reset1 Se borrarán todo tu progreso, tu colección y tu partida guardada.
reset2 Última pregunta: ¿borrarlo todo?
saveOff Este navegador no puede guardar. El progreso se pierde al cerrar la página.
saveFixed El guardado estaba dañado y se recuperó la última copia.
saveLost No se pudo leer el guardado. Se creó un perfil nuevo.
fullGame Juego completo
demoLabel Demo
demoGate Esta parte se abre en el juego completo.
demoEnd Terminaste las diez primeras oleadas. En el juego completo te esperan cinco regiones más, ocho forjas y todos los modos.
buyFull Desbloquear el juego completo
restore Restaurar compra
noStore Esta versión no tiene ninguna tienda conectada.
storePending La compra espera aprobación.
storeCancelled La compra no se completó.
storeNothing No se encontró ninguna compra anterior.
storeError No se pudo contactar con la tienda. Inténtalo en un momento.
devBuild VERSIÓN DE DESARROLLO
devDemo Comportarse como la demo
creditsBody El diseño, el código, los dibujos y los sonidos se hicieron para este juego. No se usaron imágenes, tipografías, músicas ni grabaciones ajenas. No se recogen datos personales; tu progreso se queda en este dispositivo.
rotate Gira tu dispositivo en horizontal para jugar.
sandbox Campo de pruebas
sbSkip Ir a la oleada
sbBoss Oleada de jefe
sbBiome Región
sbReset Reiniciar el campo
sbInfo Mediciones
sbAll Todos los orbes
sbFoe Elige un enemigo
miss Fallo
block Bloqueado
phaseUp SEGUNDA FASE
eliteIn ÉLITE
bossComing JEFE
readyBoss Se acerca {b}
hintMerge Tres unidades iguales están listas
tut1 Arrastra por el carril para apuntar y suelta el orbe. El primero corre de nuestra cuenta.
tut2 El portal decide la clase, los cristales el elemento y la energía las estrellas.
tut2b Suelta uno más. Falta la tercera unidad igual.
tut3 Tres unidades iguales se convierten en una con una estrella más. ¡Fusiónalas!
tut4 Arrastra la unidad a un lugar que brille, o tócala y elige. Guardianes delante, tiradores detrás.
tut5 Inicia el combate. Tus unidades luchan solas; tú miras y eliges la velocidad.
tut6 La tienda tiene orbes, unidades y módulos. Los módulos amplían el tablero; el Oro, tu ejército.
tut7 Con Arkana mejoras un módulo o abres un hueco. La forja ya es tuya.
tutSkip Saltar tutorial
tutReplay Repetir tutorial
tutDone Tutorial completado. ¡Buena forja!
help1 Suelta un orbe: el portal da la clase, los cristales el elemento, la energía las estrellas.
help2 Fusiona tres unidades con el mismo nombre y las mismas estrellas. El máximo son 5 estrellas.
help3 Unidades distintas del mismo elemento o clase forman lazos.
help4 Cuando dos efectos distintos se juntan en un enemigo, surge una reacción.
help5 Las zonas rojas aparecen antes del golpe. Coloca tu formación pensando en ellas.
help6 El núcleo no se cura entre oleadas. Los jefes y las regiones nuevas lo reparan.
fps Cuadro {n} ms
power Potencia {n}
plusE +{n} de energía
bootErr No se pudo iniciar el juego. Recarga la página.
discovered Descubierto {n}/{m}
stat.speed Velocidad
stat.role Clase
`;
