export const PT = `
#el Fogo / Gelo / Raio / Natureza / Terra / Água / Luz / Sombra
#elp Brasa / Geada / Arco / Espinho / Rocha / Maré / Aurora / Noite
#role Guardião / Guerreiro / Atirador / Mago / Assassino / Suporte
#u.guard Sentinela de escória / Escudo de geada / Para-raios / Guardião de casca / Baluarte de basalto / Baluarte da maré / Altar de safira / Baluarte noturno
#u.warrior Machado de brasa / Garra gélida / Cortador de arco / Espada de espinhos / Fendedor de rochas / Lâmina da corrente / Mestre da aurora / Lâmina noturna
#u.archer Arqueiro de brasa / Agulha de gelo / Lanceiro volt / Lançador de sementes / Funda de seixos / Arqueiro das ondas / Caçador de feixes / Arqueiro da névoa
#u.mage Tecelão de chamas / Engenheiro da geada / Vidente das tempestades / Tecelão de esporos / Mestre dos cristais / Sábio das marés / Vidente do prisma / Tecelão de sombras
#u.assassin Espectro de carvão / Rastro frio / Batedor de faíscas / Sombra de espinhos / Pedra partida / Espectro do fluxo / Faca de brilho / Crepúsculo
#u.support Curandeiro de brasa / Manto de gelo / Técnico volt / Zelador de brotos / Reparador rúnico / Médico da água / Portador da lanterna / Sacerdote noturno
#skn Baluarte: {e} / Talho: {e} / Disparo: {e} / Explosão: {e} / Salto: {e} / Cura: {e}
#diff Fácil / Normal / Difícil / Pesadelo / Dilúvio
#r Condução / Estilhaço / Fogaréu / Congelamento / Clarão solar / Decadência / Vapor / Eclipse
#st Queimadura / Frio / Choque / Veneno / Rachadura / Molhado / Maldição / Marca de luz / Vapor / Decadência / Eclipse
#title Aprendiz / Oficial / Foguista / Mestre fundidor / Operário das runas / Mestre forjador / Arquiteto do Aether / O último forjador
#arch Infante / Pesado / À distância / Corredor / Conjurador / Suporte
#fam Cristal / Energia / Geometria / Ciclo / Fusão / Tática
#pfam Economia / Energia / Física / Carga elemental / Fusão de unidades / Combate de classe / Combate elemental / Defesa / Arkana / Híbrido
#doc Equilibrado / Blindados primeiro / À distância primeiro
#wk Normal / Elite / Chefe
#m Cristal de brasa / Cristal de geada / Cristal de faísca / Cristal de flor / Cristal de pedra / Cristal de maré / Cristal da aurora / Cristal de sombra / Lente dupla / Neutralizador / Capacitor / Ressonador / Dínamo / Contrapeso / Bobina de arco / Condensador / Bateria / Transbordo / Banco de carga / Temperador / Aleta esquerda / Aleta direita / Rebatedor / Almofada / Ímã / Repulsor / Rampa / Rolo / Porta de mão única / Freio / Divisor / Espelho gêmeo / Porta do eco / Elevador / Mola de retorno / Incubadora / Relé / Laço de irmãos / Decantador / Lente de resgate / Infusor de brasa / Infusor de geada / Infusor de tempestade / Infusor de flor / Infusor de pedra / Infusor de maré / Infusor da aurora / Infusor de sombra / Misturador de prisma / Lente de foco / Chip de sucata / Selo de fundição / Farol do batedor / Marca do artesão / Chave do guardião / Chave do atirador / Chave do suporte / Relé selvagem / Farol de fusão / Sobrecarga
@mt
crystal Ao tocar: +{v} de carga de {el} e +2 de energia.
secondEl +{v} de carga para o segundo elemento mais forte do orbe.
neutralize Transforma a carga mais fraca em energia (até {v}).
energy Ao tocar: +{v} de energia.
resonate Cada cristal tocado em sequência dá +{v} de energia.
fastE +{v} de energia se o orbe chegar rápido.
heavyE +{v} de energia se um orbe pesado tocar.
metalE +{v} de energia a cada toque em um módulo de metal.
slowE +{v} de energia se o orbe passar devagar.
batteryE O primeiro orbe da onda começa com +{v} de energia.
overflowE +{v} de energia se o orbe tiver mais de {min}.
bankE Guarda até {v} de energia que sobrou para o próximo lançamento.
tripleE +{v} de energia quando o orbe já tocou 3 cristais diferentes.
pushL Lança o orbe para a esquerda.
pushR Lança o orbe para a direita.
bounceUp Faz o orbe quicar para cima.
cushion Desacelera o orbe e facilita acertar os portais.
attract Puxa os orbes próximos.
repel Empurra os orbes próximos.
ramp Desliza o orbe para o centro do tabuleiro.
roller Acelera o orbe na direção em que ele vai.
gate Aberta só por cima; o orbe que vem de baixo volta. Passar dá +{v} de energia.
brake Reduz um orbe rápido a {v} no máximo.
split Solta um orbe irmão com {share}% da energia.
mirror Divide o orbe em duas metades iguais que se separam.
echoUp Manda o orbe de volta para cima uma vez.
lift Leva para cima um orbe com menos de {v} de energia.
spring Lança o orbe para cima como uma mola.
hatch Logo depois nasce um pequeno orbe irmão.
relayE Cada orbe nascido de uma divisão ganha +{v} de energia.
sibling +{v} de energia quando os dois irmãos chegam a um portal.
decantE +{v} de energia a cada retorno do orbe.
rescueE Um orbe preso é guiado até a sua classe-alvo e ganha +{v} de energia.
infuse Transforma a carga mais fraca em {el} e soma +{v}.
prismMix +{v} de carga para os dois elementos mais fortes.
focus +{v} de carga para o seu elemento escolhido.
salvage +{v} de Ouro por cada um dos dois primeiros toques diferentes.
seal Um orbe que chega com {min} de energia ou mais rende +{v} de Ouro.
scout Um orbe que cai na sua classe-alvo rende +{v} de Ouro.
artisan O primeiro lançamento após vencer uma elite dá +{v} de Arkana (uma vez por região).
keyRole Um orbe no portal {role} ganha +{v} de energia.
wildPush Empurra o orbe para a classe que você menos tem.
mergeBeacon +{v} de energia se você já tem a unidade invocada.
overload Após {min} batidas, o orbe ganha +{v} de energia e pousa.
@@orb
ORB01 Orbe normal | Simples e confiável. Um é grátis a cada onda.
ORB02 Orbe pesado | Pesado, quica pouco. Quebra pedras: cada uma dá +5 de energia.
ORB03 Orbe do eco | Solta um irmão no primeiro cristal ou módulo de ciclo que tocar.
ORB04 Orbe fantasma | Atravessa os dois primeiros pinos, mas ainda coleta cristais.
ORB05 Orbe magnético | É atraído por módulos de metal próximos.
ORB06 Orbe de fogo | Começa com 8 de carga de fogo.
ORB07 Orbe prismático | Ao pousar, +2 de energia pelos seus dois elementos mais fortes.
ORB08 Orbe do caos | Age como pesado ou transbordante. Você sabe qual antes de lançar.
ORB09 Orbe de gelo | Começa com 8 de carga de gelo e cai mais devagar.
ORB10 Orbe transbordante | Cada um dos três primeiros cristais dá +2 de energia.
ORB11 Orbe âncora | Quase não desvia. As aletas o empurram com mais força.
ORB12 Orbe gêmeo | Cai como dois irmãos pequenos que dividem a energia.
@@f
F01 Forja antiga | Tabuleiro equilibrado. Começa com Capacitor, Aleta esquerda e Lente de foco.
F02 Forja de magma | Orbes pesados ganham +4 de energia. No centro há um leito macio.
F03 Forja da tempestade | Orbes nascidos de uma divisão ganham +4 de energia. O trilho é estreito.
F04 Forja do vazio | Orbes que voltam a subir ganham +1 de energia. A descida é longa e sinuosa.
F05 Forja da vida | O primeiro orbe começa com +2 de carga de natureza. Muitos pinos, pouca velocidade.
F06 Forja de cristal | Os orbes desviam menos e quicam menos.
F07 Forja do sol | O primeiro orbe começa com +2 de carga de luz. Uma porta está invertida.
F08 Forja do caos | +1 de carga para os dois elementos mais fortes. Ângulos tortos dificultam a mira.
@@b
garden Jardins esquecidos | As raízes abraçaram as engrenagens. A primeira faísca da forja nasceu aqui.
ash Fundições de cinza | Os caldeirões ainda fervem, mas ninguém cuida deles.
frost Fortaleza congelada | O sopro dos últimos companheiros ainda paira no gelo.
storm Ilhas da tempestade | Entre as pontes partidas, só o raio ainda viaja.
void Cidade do vazio | Cada nome esquecido espera aqui atrás de uma máscara.
core Núcleo do mundo | O coração do Aether ainda bate. É hora de forjá-lo de novo.
@@mode
campaign Campanha | Três regiões, trinta ondas, três chefes.
endless Sem fim | Ondas que nunca param. Até onde você leva o seu recorde?
daily Partida diária | Tabuleiro e regras fixos de hoje. O dia muda à meia-noite UTC; os recordes ficam neste aparelho.
mastery Maestria | 30 provas curtas, cada uma com um único objetivo.
sandbox Campo de testes | Recursos ilimitados para testar à vontade. Não dá progresso.
@@s
S01 Primeira guarda | Vença 5 ondas.
S02 Três em um | Funda 3 vezes e passe da onda 6.
S03 Duas raízes | Mantenha 2 laços de elemento ativos ao mesmo tempo.
S04 Cerca firme | Vença 5 ondas sem que o núcleo sofra dano.
S05 Quatro sentinelas | Vença o chefe com no máximo 4 unidades em campo.
S06 Quatro chamas | Coloque 4 unidades de fogo diferentes.
S07 Mão pesada | Lance o Orbe pesado 5 vezes.
S08 Sala das caldeiras | Provoque a reação Vapor 3 vezes.
S09 Trabalho fino | Leve um módulo ao nível 3.
S10 Contra o relógio | Vença o chefe em 60 segundos.
S11 Geada dupla | Coloque 2 unidades de gelo diferentes e passe da onda 7.
S12 Tempestade de vidro | Provoque a reação Estilhaço 5 vezes.
S13 Mãos quentes | Cure 3 vezes com Suportes.
S14 Inquebrável | Termine a onda 5 com pelo menos 80 de vida no núcleo.
S15 Exército humilde | Vença o chefe sem unidades acima de 2 estrelas.
S16 Aguaceiro | Faça 6 orbes chegarem com um só lançamento. Os orbes começam com +18 de energia.
S17 Condutor | Provoque a reação Condução 5 vezes.
S18 Quatro arcos | Coloque 4 Atiradores.
S19 Versátil | Use 3 famílias de módulos ao mesmo tempo.
S20 Dois portões | Mantenha pelo menos 2 faixas fechadas na onda do chefe.
S21 Bumerangue | Faça orbes subirem 5 vezes.
S22 Sussurro | Aplique 4 maldições.
S23 Sol negro | Provoque a reação Eclipse 3 vezes.
S24 Bolsa vazia | Vença 6 ondas gastando no máximo 100 de Ouro.
S25 Lusco-fusco | Vença o chefe com 3 unidades de sombra e 2 de luz em campo.
S26 Quatro ofícios | Mantenha 4 laços de classe ativos ao mesmo tempo.
S27 Cinco cores | Coloque 5 elementos diferentes.
S28 A quarta estrela | Consiga uma unidade de 4 estrelas por fusão.
S29 Orbe cheio | Alcance 50 de energia com um só orbe. Os orbes começam com +18 de energia.
S30 Os quatro finais | Vença o último chefe com no máximo 4 unidades em campo.
@@p
P001 Livre comércio | O Orbe normal custa {v} de Ouro a menos.
P002 Caldeireiro | +{v} de Ouro a cada onda.
P003 Paga de elite | +{v} de Ouro ao vencer uma onda de elite.
P004 Parte do chefe | +{v} de Ouro ao vencer um chefe.
P005 Recuperação | As unidades são vendidas por {v}% a mais.
P006 Vitória limpa | +{v} de Ouro se o núcleo não sofrer dano.
P007 Gasto medido | +{v} de Ouro com no máximo um lançamento pago por onda.
P008 Volta na bancada | Uma renovação da loja é grátis por onda.
P009 Poupança | +{v} de Ouro se você tiver 100 de Ouro no fim da onda.
P010 Bom comprador | O primeiro orbe pago da onda custa {v} de Ouro a menos.
P011 Primeira faísca | Cada orbe começa com +{v} de energia.
P012 Contato rápido | Os dois primeiros toques rápidos em pinos dão +{v} de energia cada.
P013 Contato lento | O primeiro toque lento em um pino dá +{v} de energia.
P014 Alta tensão | +{v} de energia quando um orbe chega a 25.
P015 Tríade | +{v} de energia após tocar 3 cristais.
P016 Primeiro portão | O primeiro orbe a chegar na onda ganha +{v} de energia.
P017 Corrente fraca | Um orbe que chega com menos de 12 de energia ganha +{v}.
P018 Tiro cedo | O primeiro lançamento da onda começa com +{v} de energia.
P019 Indústria pesada | Orbes pesados ganham +{v} de energia.
P020 Corrente circular | +{v} de energia a cada retorno do orbe.
P021 Mão firme | Os orbes desviam {v}% menos.
P022 Trilho largo | Acrescenta duas posições de lançamento.
P023 Quique vivo | O primeiro quique é {v}% mais forte.
P024 Casco lubrificado | Orbes pesados perdem {v}% menos velocidade no ar.
P025 Véu fino | O Orbe fantasma atravessa mais um pino.
P026 Campo forte | Os ímãs puxam {v}% mais forte.
P027 Primeiro impulso | O primeiro módulo tocado acelera o orbe em {v}%.
P028 Resgate rápido | Orbes presos são guiados mais cedo.
P029 Irmão caçula | O primeiro orbe nascido de uma divisão ganha +{v} de energia.
P030 Circuito fechado | Cada retorno dá mais +{v} de energia.
P031 Veio de fogo | O primeiro cristal de fogo dá +{v} de carga.
P032 Veio de gelo | O primeiro cristal de gelo dá +{v} de carga.
P033 Veio de raio | O primeiro cristal de raio dá +{v} de carga.
P034 Veio de natureza | O primeiro cristal de natureza dá +{v} de carga.
P035 Veio de terra | O primeiro cristal de terra dá +{v} de carga.
P036 Veio de água | O primeiro cristal de água dá +{v} de carga.
P037 Veio de luz | O primeiro cristal de luz dá +{v} de carga.
P038 Veio de sombra | O primeiro cristal de sombra dá +{v} de carga.
P039 Ressonância dupla | +{v} de energia quando dois elementos estão quase iguais.
P040 Foco | Cada orbe começa com {v} de carga do seu elemento.
P041 Quartel extra | +{v} vaga na reserva.
P042 Prêmio de fusão | A primeira fusão de cada onda rende +{v} de Ouro.
P043 Terceira estrela | Sua primeira fusão de 3 estrelas dá +{v} de Arkana.
P044 Quarta estrela | Sua primeira fusão de 4 estrelas dá +{v} de Ouro.
P045 Quinta estrela | Sua primeira fusão de 5 estrelas repara {v} do núcleo.
P046 Chamado da família | Um orbe que combina com uma unidade sua ganha +{v} de energia.
P047 Primeiro negócio | A primeira venda de cada onda rende +{v} de Ouro.
P048 Três ofícios | Com 3 classes em campo, vagas no campo +{v}.
P049 Seis cores | Com 6 elementos em campo, vagas na reserva +{v}.
P050 Veterano | Unidades de 2 estrelas têm +{v}% de vida.
P051 Armadura grossa | Guardiões têm +{v}% de vida.
P052 Escudo pronto | Guardiões começam com {v} de escudo.
P053 Aço afiado | Guerreiros têm +{v}% de ataque.
P054 Primeiro golpe | O primeiro golpe de um Guerreiro causa +{v}% de dano.
P055 Longo alcance | Atiradores têm +{v} de alcance.
P056 Olho afiado | Atiradores têm +{v} pontos de crítico.
P057 Conjuração rápida | Magos usam habilidades {v}% mais cedo.
P058 Explosão ampla | As áreas dos Magos são {v}% maiores.
P059 Passo sombrio | Assassinos atacam {v}% mais rápido.
P060 Mestre curandeiro | Cura dos Suportes +{v}%.
P061 Brasas vivas | Dano de queimadura +{v}%.
P062 Frio cortante | O frio desacelera {v} pontos a mais.
P063 Corrente longa | O raio em cadeia salta para +{v} alvo.
P064 Veneno profundo | Dano de veneno +{v}%.
P065 Pele de pedra | Unidades de terra têm +{v} de armadura.
P066 Primeira chuva | A primeira cura de água da onda devolve +{v}.
P067 Escudo brilhante | As barreiras de luz são {v}% mais fortes.
P068 A noite se alimenta | Unidades de sombra recuperam {v}% do dano que causam.
P069 Reação ágil | As reações acontecem {v}% mais vezes.
P070 Primeira reação | A primeira reação do combate causa +{v}% de dano.
P071 Núcleo forte | Vida máxima do núcleo +{v}.
P072 Reparo de região | Uma nova região repara {v} a mais no núcleo.
P073 Fileiras prontas | A linha de frente começa com {v} de escudo.
P074 Tranca dupla | O primeiro vazamento da onda causa {v}% menos dano.
P075 Última cortina | Abaixo de metade da vida, o núcleo começa com {v} de escudo.
P076 Caçador de gigantes | Chefes causam {v}% menos dano.
P077 Saber das elites | O primeiro golpe de uma elite em cada unidade é {v}% mais fraco.
P078 Mãos limpas | Suportes removem efeitos nocivos {v} vez por onda.
P079 Estandarte caído | Se alguém da frente cai, os outros ganham {v} de escudo.
P080 Última sentinela | A última unidade de pé tem +{v}% de ataque.
P081 Veio de elite | +{v} de Arkana ao vencer uma onda de elite.
P082 Veio de chefe | +{v} de Arkana ao vencer um chefe.
P083 Primeiro pedido | O primeiro módulo de cada região custa {v} de Arkana a menos.
P084 Primeira melhoria | A primeira melhoria de cada região custa {v} de Arkana a menos.
P085 Primeiro encaixe | O primeiro encaixe de cada região custa {v} de Arkana a menos.
P086 Segunda mão | Módulos são vendidos por {v} pontos a mais.
P087 Três famílias | Com 3 famílias de módulos, o primeiro orbe da onda ganha +{v} de energia.
P088 Encaixe vazio | Com um encaixe vazio, o orbe grátis ganha +{v} de energia.
P089 Obra-prima | O primeiro toque em um módulo de nível 3 dá +{v} de energia.
P090 Ferramentas novas | O primeiro toque em um módulo recém-colocado dá +{v} de energia.
P091 Luz de estrela | Com uma unidade de 3 estrelas, o núcleo repara {v} por onda.
P092 Quatro classes | Com 4 classes em campo, ataque +{v}%.
P093 Quatro elementos | Com 4 elementos em campo, vida +{v}%.
P094 Um de cada | Sem repetidas em campo, movimento +{v}%.
P095 Fileiras em ordem | Com 2 unidades na frente e 2 atrás, a frente ganha escudo de {v}% da vida.
P096 Primeira caçada | A primeira elite da partida rende +{v} de Ouro.
P097 Contato do chefe | A primeira unidade atingida por um chefe ganha {v} de escudo.
P098 Fartura | Um orbe que chega com 50 de energia rende +{v} de Ouro.
P099 Proteger o fraco | A unidade com menos vida começa com {v} de escudo.
P100 Reação tripla | Com 3 reações diferentes em um combate, o próximo primeiro orbe ganha +{v} de energia.
@tw
burn2 Queima quem atinge. Queimadura dupla com 3 estrelas, área de fogo com 4.
chill Esfria quem atinge. Três frios congelam.
chain O raio salta para um inimigo próximo e o eletrocuta.
poison Envenena quem atinge. Veneno duplo com 3 estrelas.
fracture Racha a armadura de quem atinge.
tide Molha os inimigos e cura um pouco o aliado mais ferido.
barrier Deixa uma marca de luz e dá uma barreira ao aliado mais ferido.
drain Amaldiçoa e recupera parte do dano como vida.
zeal O aliado curado bate mais forte por 4 segundos.
frostveil Dá uma barreira ao aliado curado e esfria os inimigos em volta.
overclock O aliado curado ataca mais rápido por 4 segundos.
regrowth A cura continua por mais 3 segundos.
harden O aliado curado tem mais armadura por 4 segundos.
twinheal Cura também um segundo ferido.
halo Dá ao aliado curado uma barreira de luz.
siphon Rouba vida do inimigo mais próximo e a repassa.
@skd
guard Atrai os inimigos próximos e ganha um escudo.
warrior Corta dois inimigos de uma vez.
archer Dá um tiro forte em um alvo distante.
mage Provoca uma explosão em volta do alvo.
assassin Salta até conjuradores, suportes e atiradores na retaguarda e esquiva dos 3 golpes seguintes.
support Cura o aliado mais ferido.
@sk3
guard 3 estrelas: também dá escudo aos aliados próximos.
warrior 3 estrelas: corta três inimigos de uma vez.
archer 3 estrelas: a flecha atravessa mais dois inimigos.
mage 3 estrelas: a explosão ecoa uma vez.
assassin 3 estrelas: prefere inimigos com pouca vida.
support 3 estrelas: remove os efeitos nocivos do aliado.
@sk5
guard 5 estrelas: protege os aliados próximos por 3 segundos.
warrior 5 estrelas: lança uma onda de choque para a frente.
archer 5 estrelas: faz chover flechas em cinco alvos.
mage 5 estrelas: solta uma explosão enorme onde há mais inimigos.
assassin 5 estrelas: golpeia três vezes e recua.
support 5 estrelas: dá barreira e vida a todos os aliados.
@esyn
fire.0 Dano +10%
fire.1 A queimadura dura 1 s a mais
fire.2 Uma pequena explosão a cada 8 s
ice.0 Lentidão +5 pontos
ice.1 Congela 15% mais cedo
ice.2 Uma lentidão ampla a cada 12 s
volt.0 Velocidade de ataque +8%
volt.1 Corrente +1 alvo
volt.2 Um golpe de tempestade a cada 10 s
nature.0 Cura +8%
nature.1 O veneno dura 1 s a mais
nature.2 Uma raiz aliada a cada 15 s
earth.0 Armadura +5
earth.1 12 de escudo inicial
earth.2 Um tremor a cada 12 s
water.0 Cura +10%
water.1 1 limpeza por onda
water.2 Uma maré de cura a cada 12 s
light.0 8 de escudo inicial
light.1 Dano +5%
light.2 15 de escudo a cada 15 s
shadow.0 Roubo de vida +5%
shadow.1 Maldição +5 pontos
shadow.2 Um estouro espectral a cada 12 s
@rsyn
guard Vida dos Guardiões +{v}%
warrior Ataque dos Guerreiros +{v}%
archer Crítico dos Atiradores +{v} pontos
mage Recarga dos Magos −{v}%
assassin Dano no primeiro alvo +{v}%
support Cura +{v}%
@rd
conduct Molhado + Choque: a eletricidade salta para dois inimigos próximos.
shatter Frio + Rachadura: muito dano extra, o gelo se quebra.
wildfire Veneno + Queimadura: as chamas passam para dois inimigos.
deepfreeze Molhado + Frio: o inimigo congela por 1 segundo.
sunburst Marca de luz + Queimadura: dano de luz em volta.
decay Maldição + Veneno: dano e menos armadura por 3 segundos.
steam Queimadura + Molhado: o inimigo erra mais por 2 segundos.
eclipse Marca de luz + Maldição: o inimigo sofre 10% mais dano por 2 segundos.
@ab
pack Três infantes juntos andam mais rápido.
taunt Atrai as unidades corpo a corpo.
statusHit Seus golpes causam: {st}.
sprint Corre de tempos em tempos.
deathZone Deixa uma área venenosa ao morrer.
doubleShot Dispara duas flechas a cada 4 tiros.
snare Prende uma unidade a cada 5 golpes.
frontArmor Blindado contra ataques de frente.
heal Cura inimigos feridos.
heavy Bate forte, mas demora a armar o golpe.
rage Ataca mais forte a cada golpe que leva.
resist Ignora metade do dano de {el}.
plated Tem armadura grossa.
zone Deixa uma área nociva sob as suas unidades.
area Seu ataque atinge uma área pequena.
shieldSelf Protege-se de tempos em tempos.
evade Esquiva do primeiro golpe.
repair Conserta máquinas.
knockback Empurra uma unidade a cada 3 golpes.
slowAura Desacelera as unidades próximas.
slick O frio não o afeta.
hitShield Bloqueia por completo os dois primeiros golpes.
cone Sopra frio em um cone amplo.
deathBurst Estoura em estilhaços ao morrer.
charge Investe por uma faixa marcada.
cleanse Remove efeitos nocivos dos inimigos.
quick Ataca mais rápido.
chain Seu tiro salta para uma segunda unidade.
tailwind Acelera os inimigos próximos.
flank Contorna a linha de frente e ataca por trás.
strike Faz cair um raio em um ponto marcado.
stun Atordoa por um instante a cada 4 golpes.
buff Faz os inimigos próximos atacarem mais rápido.
aoeHeavy Lento, mas atinge uma área ampla.
mist Absorve parte do dano à distância.
curseAura Amaldiçoa as unidades próximas.
phase Some duas vezes por um instante ao perder vida.
bigBolt Dispara um projétil lento e pesado.
lowHpSprint Acelera abaixo de metade da vida.
spawnShield Entra em combate com um escudo.
prismShot Cada tiro leva um elemento diferente.
dash Avança de repente quando nada o bloqueia.
twoStatus Alterna queimadura e frio.
twoLane Lança feixes em duas faixas ao mesmo tempo.
slowHit Seus golpes desaceleram.
@sa
shield Protege-se com um escudo.
zone Deixa uma área nociva no chão.
charge Investe por uma faixa marcada.
summon Chama dois inimigos para o seu lado.
cone Espalha um cone amplo à frente.
slam Desce um golpe pesado em uma área marcada.
toggle Liga e desliga a armadura. Ataque quando estiver desligada.
push Empurra todos à sua frente.
aura Desacelera as unidades próximas.
wall Ergue uma barreira que pode ser quebrada.
chain Lança um raio que salta entre unidades.
snipe Marca e atinge a unidade mais recuada.
lane Atinge uma faixa marcada de ponta a ponta.
curse Amaldiçoa várias unidades de uma vez.
phase Não pode ser alvo por um momento.
execute Marca e atinge a unidade com menos vida.
prism Alterna entre dois elementos.
allyShield Dá escudo aos inimigos próximos.
silence Silencia os Suportes por um momento.
volley Atira em várias unidades de uma vez.
pulse Solta uma onda por todo o campo.
rotate Sua armadura muda de elemento. O mesmo elemento quase não o afeta.
medics Chama duas máquinas que o consertam.
armordrop Sua armadura cai por um momento. É a sua chance.
@bt
B01 Raízes irrompem por uma faixa marcada. Dano em área e formação equilibrada funcionam bem.
B02 Sua armadura de cristal se renova sempre. Ataque sem parar.
B03 Segure os golpes pesados com um Guardião e ataque de longe.
B04 O vapor cobre duas faixas. Espalhe a formação e leve um Suporte.
B05 Seu sopro gelado trava a frente. Leve um Suporte que limpe e um Guardião resistente.
B06 Uma parede de gelo fecha o caminho. Ataques à distância e em área passam por ela.
B07 O raio salta entre unidades juntas. Espalhe-as pelas faixas.
B08 O vento forte empurra a frente. Um Guardião e um curandeiro seguram a linha.
B09 Remova a maldição e cure os feridos. Na segunda fase ele caça os mais fracos.
B10 Ele some duas vezes e pede ajuda. Misture as classes.
B11 Sua armadura muda de elemento. Não dependa de um só.
B12 Derrube as máquinas de reparo e ataque quando a armadura cair.
@e
N01 Saqueador de musgo
N02 Escudo de raiz
N03 Espalhador de esporos
N04 Corredor de espinhos
N05 Cogumelinho
N06 Arqueiro dos brotos
N07 Caçador de hera
N08 Besouro couraçado
N09 Pastor selvagem
N10 Quebra-toras
N11 Operário de cinza
N12 Tanque de escória
N13 Fundeiro de brasa
N14 Corredor de aço
N15 Aranha a vapor
N16 Vigia da fornalha
N17 Guarda de rebites
N18 Sombra de calor
N19 Soldador
N20 Braço de guindaste
N21 Guarda da neve
N22 Golem de geada
N23 Atirador de agulhas
N24 Raposa gelada
N25 Casco de cristal
N26 Tecelão do gelo
N27 Estátua rachada
N28 Trenozeiro
N29 Lanterna de neve
N30 Elmo congelado
N31 Soldado de arco
N32 Golem para-raios
N33 Atirador volt
N34 Saqueador da ventania
N35 Gaivota do trovão
N36 Vidente das nuvens
N37 Casco de vento
N38 Besouro relâmpago
N39 Reparador estático
N40 Sino da tempestade
N41 Sentinela da névoa
N42 Torre maldita
N43 Arqueiro sombrio
N44 Batedor noturno
N45 Fantasma partido
N46 Espírito do vazio
N47 Portador da máscara
N48 Investida do ocaso
N49 Laçador de almas
N50 Refletor
N51 Peão de Aether
N52 Casco do núcleo
N53 Flecha de prisma
N54 Mensageiro do fluxo
N55 Fera de fusão
N56 Prisma corrompido
N57 Parasita de energia
N58 Caçador do núcleo
N59 Drone de reparo
N60 Guardião da ressonância
EL01 Armadura de raiz
EL02 Cálice de veneno
EL03 Cão de espinhos
EL04 Sacerdote do bosque
EL05 Forjador de cinza
EL06 Golem guindaste
EL07 Guardião da fornalha
EL08 Tanque de pressão
EL09 General da geada
EL10 Monstro de cristal
EL11 Vidente do inverno
EL12 Lança gélida
EL13 Guardião magnético
EL14 Tempestade de arcos
EL15 Caçador do céu
EL16 Sino do trovão
EL17 O conde mascarado
EL18 Vórtice de almas
EL19 Carrasco do vazio
EL20 Forjador perdido
EL21 Sentinela do prisma
EL22 Patrulha de energia
EL23 Quebrador de fusão
EL24 Parasita de Aether
B01 Soberano das raízes
B02 Prisma do jardim
B03 Titã derretido
B04 Olho da fornalha
B05 Dragão de gelo
B06 Rainha da geada
B07 Sino do céu
B08 O moinho de vento
B09 O forjador mascarado
B10 Devorador do vazio
B11 Núcleo de Aether
B12 A última sentinela
@@pact
calm Caminho calmo | Nenhuma regra extra.
rush Caminho apressado | +20 de Arkana. Inimigos mais rápidos por duas ondas.
repair Caminho do reparo | O núcleo ganha +12 de vida.
bounty Caminho do tesouro | +70 de Ouro. Inimigos com 8% a mais de vida por três ondas.
forge Caminho do artesão | +25 de Ouro e +8 de Arkana.
@why
orb Energia própria do orbe
level Nível da forja
crystal Cristais
surge Orbe transbordante
forge Traço da forja
stone Pedra quebrada
twin Parte do gêmeo
split Parte da divisão
prism Prisma
@err
phase Agora não é possível.
gold Ouro insuficiente.
arkana Arkana insuficiente.
orbCap Você chegou ao limite de lançamentos pagos desta onda.
inbox Antes, coloque, funda ou venda as unidades em espera.
noFree Você já usou o orbe grátis desta onda.
gone Isso não é mais possível.
max Já está no máximo.
bag Sua bolsa de módulos está cheia. Venda ou coloque um.
affUsed Você já trocou de elemento nesta onda.
rule As regras desta prova não permitem isso.
slot Esse lugar ainda não está aberto.
fieldFull O campo está cheio. Mande uma unidade para a reserva.
reserveFull A reserva está cheia.
limit Não há mais nesta onda.
locked Esse encaixe está bloqueado.
three Escolha três unidades iguais para fundir.
mismatch As três precisam ter o mesmo nome e as mesmas estrelas.
last Você não pode vender sua última unidade.
noUnits Coloque pelo menos uma unidade em campo.
loc Não dá para colocar aí.
@line
base Paga da onda
even Parte da defesa
elite Elite
boss Chefe
clean Defesa limpa
@res
clear Todos os inimigos foram vencidos.
core O núcleo foi destruído.
boss O chefe continuou de pé.
timeout O tempo acabou e o resto chegou ao núcleo.
wipe Nenhuma unidade restou e o resto chegou ao núcleo.
win Trinta ondas ficaram para trás.
demo Você passou da última onda da demo.
quit Você encerrou a partida.
@ach
bestWave Chegue à onda {n}
runsDone Campanhas concluídas: {n}
merges Fusões feitas: {n}
maxOrbsCast Orbes que chegaram em um só lançamento: {n}
unitsFound Unidades diferentes descobertas: {n}
orbsTotal Orbes que chegaram no total: {n}
bossKinds Chefes diferentes vencidos: {n}
tier3Kinds Módulos diferentes no nível 3: {n}
star2Made Consiga uma unidade de 2 estrelas
star3Made Consiga uma unidade de 3 estrelas
star4Made Consiga uma unidade de 4 estrelas
star5Made Consiga uma unidade de 5 estrelas
star4Kinds Unidades diferentes com 4 estrelas: {n}
runStar4 Unidades de 4 estrelas em uma partida: {n}
runStar5 Unidades de 5 estrelas em uma partida: {n}
star5Kinds Unidades diferentes com 5 estrelas: {n}
win_easy Conclua a campanha no Fácil
win_normal Conclua a campanha no Normal
win_hard Conclua a campanha no Difícil
win_nightmare Conclua a campanha no Pesadelo
win_cataclysm Conclua a campanha no Dilúvio
forgeWins Conclua a campanha com {n} forjas diferentes
forgesOpen Desbloqueie as {n} forjas
mastery Provas de maestria vencidas: {n}
@unl
chain6 Toque 6 cristais com um orbe.
elite2 Vença 2 elites.
boss1 Vença um chefe.
boss3 Vença 3 chefes diferentes.
boss5 Vença 5 chefes diferentes.
star3 Consiga uma unidade de 3 estrelas.
star4 Consiga uma unidade de 4 estrelas.
units10 Descubra 10 unidades diferentes.
units20 Descubra 20 unidades diferentes.
voltSyn Ative o laço de raio.
merge10 Funda 10 vezes.
wave3 Chegue à onda 3.
wave6 Chegue à onda 6.
wave10 Chegue à onda 10.
wave15 Chegue à onda 15.
wave20 Chegue à onda 20.
bossAsh Vença um chefe nas Fundições de cinza.
orbs6 Faça 6 orbes chegarem em um lançamento ou jogue 15 partidas.
returns20 Faça orbes subirem 20 vezes ou vença um chefe na Cidade do vazio.
merge20 Funda 20 vezes e vença um chefe nos Jardins.
bossFrost Vença um chefe na Fortaleza congelada.
syn5run10 Ative 5 laços diferentes e jogue 10 partidas.
forge3win Conclua a campanha com 3 forjas diferentes.
win1 Conclua uma campanha.
biomeAsh Vença um chefe ou jogue 3 partidas.
biomeStorm Vença 2 chefes diferentes ou jogue 5 partidas.
biomeVoid Chegue à onda 21 ou jogue 8 partidas.
diff Conclua a campanha no {d}.
scen Vença antes {n} provas ou chegue à onda {w}.
@ui
tagline Solte orbes. Funda unidades. Proteja o núcleo.
continue Continuar
newRun Nova partida
collection Coleção
mastery Maestria
settings Ajustes
credits Sobre
help Como jogar
back Voltar
close Fechar
ok OK
cancel Cancelar
confirm Confirmar
next Avançar
skip Pular
start Começar
on Sim
off Não
free Grátis
new Novo
locked Bloqueado
maxed Máx.
level Nível {n}
xp {a} / {b} XP
offline Funciona sem internet
waveN Onda {n}
waveOf Onda {n} / {m}
core Núcleo
gold Ouro
arkana Arkana
pause Pausar
paused Pausado
resume Retomar
quitRun Encerrar partida
saveExit Salvar e sair
quitAsk A partida vai terminar e seus resultados serão salvos. Encerrar?
speed Velocidade {n}×
speedTip Velocidade do combate. Não muda o resultado.
chooseMode Escolha um modo
difficulty Dificuldade
forge Forja
affinity Elemento
affinityTip Um orbe que não toca nenhum cristal invoca uma unidade deste elemento. Você pode trocar uma vez por onda.
strategy Classe-alvo
strategyTip Define sua unidade inicial. O portal dessa classe brilha no tabuleiro.
seed Código da partida
seedTip O mesmo código traz as mesmas ondas e a mesma loja. Deixe vazio para um aleatório.
startRun Começar partida
overwrite Você tem uma partida salva. Começar outra encerra essa.
tutorialRun Começar com o tutorial
enemies Inimigos: {n}
enemiesTitle Esta onda
nextWave Próxima onda
flankWarn Alguns inimigos atacam por trás
bossIn Chefe: {n}
launch Soltar o orbe
aimHint Arraste pelo trilho e solte
oddsTitle Resultado provável
oddsNote 60 lançamentos de teste deste ponto. O real varia um pouco.
energy Energia
energyRange Energia {a}–{b}
orbsLeft Lançamentos pagos {n}/{m}
noOrbs Não há mais orbes. A loja vende outros.
chaosHeavy Este orbe será pesado
chaosSurge Este orbe vai transbordar
castResult Invocadas
castReason Por que esse resultado?
whyCharge Maior carga: {el}
whyTie Empate: vence o seu elemento
whyAff Não tocou cristais: seu elemento
energyTable Abaixo de 18: 1 unidade. 18: 2 unidades. 32: uma 2★. 50: uma 2★ e 2 unidades. 76: uma 3★ (a partir da região 2).
skipCast Ver resultado
battle Iniciar combate
battleOn Combate em andamento
shop Loja
tabOrb Orbes
tabUnit Unidades
tabMod Módulos
tabUp Melhorias
buy Comprar
sell Vender
sellFor Vender: {n} de Ouro
sellForA Vender: {n} de Arkana
refresh Renovar
refreshLeft Renovações {n}/{m}
roleFilter Filtrar por classe (uma vez por onda)
allRoles Todas
soldOut Comprado
owned Você tem {n}
upgrade Melhorar
upgradeTo Melhorar para o nível {n}
openSlot Abrir encaixe de módulo
moreField Vagas no campo +1
moreReserve Vagas na reserva +2
placeMod Escolha um encaixe
bagTitle Bolsa
bagEmpty A bolsa está vazia
perOrb {n} por orbe
perCast {n} por lançamento
perWave {n} por onda
modTier Nível {n}
field Campo {n}/{m}
reserve Reserva {n}/{m}
inbox Em espera
inboxHint A reserva está cheia. Funda, venda ou abra espaço.
merge Fundir
mergeAll Fundir tudo
mergeAsk Usa {n} unidades e cria {m} novas.
mergeReady Prontas para fundir: {n}
mergePick Escolha onde ela fica
toField Para o campo
toReserve Para a reserva
pickSlot Escolha um lugar no campo
undo Desfazer posição
hp Vida
atk Ataque
rate Ritmo
armor Armadura
range Alcance
move Movimento
dps Dano por segundo
skill Habilidade
bonds Laços
bondsTip Contam as unidades diferentes em campo. Repetidas não contam.
noBonds Coloque duas unidades diferentes do mesmo elemento ou classe.
doctrine Prioridade de ataque
starN Estrelas: {n}
perSec {n} por s
cooldown A cada {n} s
result Partida encerrada
won Onda vencida
lostWave A onda passou e atingiu o núcleo
runLost O núcleo caiu
bossLost Não deu para deter o chefe
runWon Campanha concluída
demoWon Demo concluída
coreLoss Núcleo −{n}
coreHeal Núcleo +{n}
time Tempo {n} s
dealt Dano causado
taken Dano sofrido
healed Cura
kills Vencidos
uptime De pé
reactions Reações
total Total
unitReport Relatório das unidades
choosePassive Escolha um poder
choosePassiveTip Ele fica com você até o fim da partida.
stackN {n}/{m}
rel Combina com sua equipe
chooseChapter Escolha seu caminho
chapterTip O núcleo é reparado e você entra em uma nova região.
goEndless Seguir sem fim
finish Pegar recompensas
again Nova partida
sameSeed Repetir o código
toMenu Menu principal
bestUnit Unidade mais forte
bestStar Maior estrela
mergesN Fusões {n}
orbsN Orbes que chegaram {n}
waveReached Onda alcançada
newRecord Novo recorde
newUnlock Novos desbloqueios
newAch Novas conquistas
newAch1 Nova conquista
rewards Recompensas
goal Objetivo
goalDone Objetivo cumprido
goalFail Objetivo não cumprido
passed Vencida
units Unidades
orbs Orbes
modules Módulos
passives Poderes
foes Inimigos
forges Forjas
achievements Conquistas
records Recordes
profile Perfil
unknown Ainda não descoberto
bestWave Melhor onda
playedRuns Partidas jogadas
wonRuns Campanhas concluídas
timePlayed Tempo em combate
filterAll Tudo
abilities Capacidades
phase1 Fase 1
phase2 Fase 2
appears Região
usedN Usado {n} vezes
today Hoje: {d}
bestToday Melhor de hoje: {n}
tries Tentativas: {n}
sfx Efeitos
music Música
mute Sem som
fsOn Tela cheia
fsOff Sair da tela cheia
fsNo Este navegador não permite tela cheia. Em um endereço da web, use “Adicionar à Tela de Início”.
motion Menos movimento
motionSys Como no sistema
shake Tremor da tela
flash Brilho dos golpes
dmgNums Números de dano
contrast Alto contraste
autoMerge Fusão automática
amOff Não
amReserve Só a reserva
amAll Incluir o campo
quality Qualidade visual
qAuto Automática
qLow Baixa
qMid Média
qHigh Alta
language Idioma
controls Teclas
pressKey Aperte uma tecla
resetKeys Restaurar teclas
k.cast Soltar o orbe
k.battle Iniciar combate
k.pause Pausar
k.left Mirar à esquerda
k.right Mirar à direita
k.s1 Velocidade 1×
k.s2 Velocidade 2×
k.s3 Velocidade 3×
k.shop Loja
k.merge Fundir tudo
data Dados salvos
export Exportar
import Importar
exportDone Seu arquivo está pronto.
saveTextTip Se salvar arquivos estiver bloqueado aqui, copie este texto e guarde.
copy Copiar
copied Copiado.
saveFile Salvar arquivo
pickFile Escolher arquivo
loadTextTip Cole aqui o texto salvo ou escolha o arquivo.
importAsk O arquivo vai substituir seu progresso atual. Continuar?
importBad Não foi possível ler o arquivo. Seu progresso não mudou.
importDone Progresso carregado.
resetAll Apagar progresso
reset1 Todo o seu progresso, sua coleção e sua partida salva serão apagados.
reset2 Última pergunta: apagar tudo?
saveOff Este navegador não consegue salvar. O progresso se perde ao fechar a página.
saveFixed O arquivo estava danificado e a última cópia foi recuperada.
saveLost Não foi possível ler o arquivo. Um novo perfil foi criado.
fullGame Jogo completo
demoLabel Demo
demoGate Esta parte abre no jogo completo.
demoEnd Você terminou as dez primeiras ondas. No jogo completo esperam mais cinco regiões, oito forjas e todos os modos.
buyFull Desbloquear o jogo completo
restore Restaurar compra
noStore Nenhuma loja está conectada nesta versão.
storePending A compra aguarda aprovação.
storeCancelled A compra não foi concluída.
storeNothing Nenhuma compra anterior foi encontrada.
storeError Não foi possível acessar a loja. Tente daqui a pouco.
devBuild VERSÃO DE DESENVOLVIMENTO
devDemo Agir como a demo
creditsBody Projeto, código, desenhos e sons foram feitos para este jogo. Nenhuma imagem, fonte, música ou gravação de fora foi usada. Nenhum dado pessoal é coletado; seu progresso fica neste aparelho.
rotate Vire o aparelho na horizontal para jogar.
sandbox Campo de testes
sbSkip Ir para a onda
sbBoss Onda de chefe
sbBiome Região
sbReset Reiniciar o campo
sbInfo Medições
sbAll Todos os orbes
sbFoe Escolha um inimigo
miss Errou
block Bloqueado
phaseUp SEGUNDA FASE
eliteIn ELITE
bossComing CHEFE
readyBoss {b} se aproxima
hintMerge Três unidades iguais estão prontas
tut1 Arraste pelo trilho para mirar e solte o orbe. O primeiro é por nossa conta.
tut2 O portal define a classe, os cristais o elemento e a energia as estrelas.
tut2b Solte mais um. Falta a terceira unidade igual.
tut3 Três unidades iguais viram uma com uma estrela a mais. Funda!
tut4 Arraste a unidade até um lugar que brilha, ou toque nela e escolha. Guardiões na frente, atiradores atrás.
tut5 Inicie o combate. Suas unidades lutam sozinhas; você assiste e escolhe a velocidade.
tut6 A loja tem orbes, unidades e módulos. Módulos ampliam o tabuleiro; o Ouro, seu exército.
tut7 Com Arkana você melhora um módulo ou abre um encaixe. A forja agora é sua.
tutSkip Pular tutorial
tutReplay Repetir tutorial
tutDone Tutorial concluído. Boa forja!
help1 Solte um orbe: o portal dá a classe, os cristais o elemento, a energia as estrelas.
help2 Funda três unidades com o mesmo nome e as mesmas estrelas. O máximo são 5 estrelas.
help3 Unidades diferentes do mesmo elemento ou classe formam laços.
help4 Quando dois efeitos diferentes se encontram em um inimigo, surge uma reação.
help5 As áreas vermelhas aparecem antes do golpe. Monte a formação pensando nelas.
help6 O núcleo não se cura entre as ondas. Chefes e novas regiões o reparam.
fps Quadro {n} ms
power Potência {n}
plusE +{n} de energia
bootErr Não foi possível iniciar o jogo. Recarregue a página.
discovered Descoberto {n}/{m}
stat.speed Velocidade
stat.role Classe
`;
