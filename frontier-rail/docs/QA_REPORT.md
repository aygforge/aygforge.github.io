# QA raporu

Son çalıştırma: Node v22.24.0, Intel(R) Xeon(R) Processor @ 2.30GHz, Chromium (başsız, yazılımla çizim), Linux sanal makine. Fiziksel telefon kullanılmadı.

| Paket | Geçen | Toplam |
|---|---:|---:|
| Motor (`npm test`) | 202 | 202 |
| Tarayıcı (`npm run test:ui`) | 38 | 38 |

Testler oyunun gerçek komutlarını kullanır. Senaryo altınları, kariyer ve öğretici; para, hedef veya teslimat değeri elle değiştirilmeden kazanıldı. Trafik, yük, finans ve stres gibi laboratuvar testlerinde para ve lisans test kurulumu için yükseltilir; bunlar ilerleme kanıtı sayılmaz.

## Test edilmeyenler

- Gerçek Android ve iOS telefonlar, Safari ve Firefox. Tarayıcı öykünmesi cihaz başarımını kanıtlamaz.
- 30 dakikalık gerçek zamanlı bellek koşusu. Yerine 80 oyun günlük (1x hızda 160 dakikaya denk) hızlandırılmış bellek koşusu yapıldı; bkz. PERFORMANCE_REPORT.
- GDD hedef üst sınırı olan 300 istasyon, 1.800 kenar, 10.000 yolcu grubu ve 5.000 yük partisi. Denenen en büyük ağ 174 tren, 60 düğüm, 126 kenar.
- Ekran okuyucu ile tam kullanım.
- Gerçek oyuncularla eğlence ve zorluk denemesi. Senaryo dengesi üç tohumda bot planlarıyla ölçüldü.
- Kariyerde 6. derece C05 bölgesinden bir tohumda görüldü. Bot C01'de 5., C04'te 4. dereceye ulaştı; insan oyuncu için üst sınır değildir.

## Test sırasında bulunan ve düzeltilen önemli hatalar

- Bölgeler arası koridor kurulunca çizim çöküyordu.
- P1 ve F1 araştırmalarının oyunda etkisi yoktu.
- Rakipler hiç sözleşme almıyordu; eski test 0 sözleşmeyle geçiyordu. Seçim kuralı yeniden yazıldı, test artık en az 6 alım ve çoğunlukla tamamlanma istiyor.
- Geniş ağlarda sözleşme teklifi neredeyse bitiyordu.
- "Yeni şirket" ekranı 4 kat yavaş işlemcide 1,4 sn donuyordu; yaklaşık 0,1 sn oldu.
- Yüklemeden sonra boş arazi blokları görünebiliyordu.
- Ray önüne ağaç gelebiliyordu.

## Tarayıcı testleri

| Test | Sonuç | Ölçülen |
|---|---|---|
| portrait phone, en: turn-the-phone screen, game paused, returns in landscape | GEÇTİ | Frontier Rail yatay oynanır  Rotate to play  The game is pau |
| portrait phone, tr: turn-the-phone screen, game paused, returns in landscape | GEÇTİ | Frontier Rail yatay oynanır  Rotate to play  Oyun duraklatıl |
| storage switched off: warning stays, game goes on, save never claimed | GEÇTİ | Cannot save: browser storage is turned off.Retry |
| scenario from the menu, finish, medal stored, free play | GEÇTİ | gold stored; choices: Try again / Main menu / Keep playing |
| database blocked: falls back to local storage and still reloads | GEÇTİ |  |
| keyboard: space, 1-3, B, F, Esc one layer; dialog keeps focus and freezes time | GEÇTİ |  |
| slot deletion asks first and cancel keeps the save | GEÇTİ |  |
| storage full in the browser: visible warning, retry succeeds later | GEÇTİ | Not saved: the device has no free space.Retry |
| drag, wheel and pinch move the map; a drag never selects | GEÇTİ |  |
| shipped file: starts offline from disk, no test handles, no outside request, no console error | GEÇTİ | 452 KB, one file |
| saving, leaving and coming back after closing the page (IndexedDB) | GEÇTİ | manual save at tick 399, sudden close kept tick 407 |
| first game by touch on a phone, tr | GEÇTİ | 44 passengers, tutorial steps 1-6 by taps only |
| first game by touch on a phone, en | GEÇTİ | 39 passengers, tutorial steps 1-6 by taps only |
| layout 640x360 en | GEÇTİ | 43 screens clean |
| layout 667x375 en | GEÇTİ | 43 screens clean |
| layout 667x375 tr | GEÇTİ | 43 screens clean |
| layout 640x360 tr | GEÇTİ | 43 screens clean |
| layout 740x360 en | GEÇTİ | 43 screens clean |
| layout 740x360 tr | GEÇTİ | 43 screens clean |
| layout 844x390 tr | GEÇTİ | 43 screens clean |
| layout 844x390 en | GEÇTİ | 43 screens clean |
| layout 896x414 tr | GEÇTİ | 43 screens clean |
| layout 896x414 en | GEÇTİ | 43 screens clean |
| layout 932x430 en | GEÇTİ | 43 screens clean |
| layout 932x430 tr | GEÇTİ | 43 screens clean |
| layout 1024x768 tr | GEÇTİ | 43 screens clean |
| layout 1024x768 en | GEÇTİ | 43 screens clean |
| layout 1280x720 en | GEÇTİ | 43 screens clean |
| layout 1280x720 tr | GEÇTİ | 43 screens clean |
| layout 1920x1080 tr | GEÇTİ | 43 screens clean |
| layout 1920x1080 en | GEÇTİ | 43 screens clean |
| the layout audit itself catches planted faults | GEÇTİ | 35 buttons on the sample screen, 5 of 5 planted faults found |
| frame times, desktop high | GEÇTİ | frame p50/p95 16.7/16.8 ms, drawing 1.4/3.6 ms, simulation 0.1/0.3 ms per frame, 18 trains, 4x speed, moving camera |
| frame times, phone size high | GEÇTİ | frame p50/p95 16.7/16.7 ms, drawing 1.4/3.1 ms, simulation 0.1/0.3 ms per frame, 18 trains, 4x speed, moving camera |
| frame times, phone size low | GEÇTİ | frame p50/p95 16.7/16.8 ms, drawing 1.1/2.8 ms, simulation 0.1/0.2 ms per frame, 18 trains, 4x speed, moving camera |
| frame times, phone size high, 4x slower CPU | GEÇTİ | frame p50/p95 16.7/50 ms, drawing 6.7/31.7 ms, simulation 0.3/1.4 ms per frame, 18 trains, 4x speed, moving camera |
| frame times, desktop high, largest network | GEÇTİ | frame p50/p95 16.7/16.7 ms, drawing 0.9/12.5 ms, simulation 0.1/0.3 ms per frame, 174 trains, 4x speed, moving camera |
| frame times, phone size low, largest network, 4x slower CPU | GEÇTİ | frame p50/p95 16.7/66.7 ms, drawing 5.9/50.3 ms, simulation 0.6/1.4 ms per frame, 174 trains, 4x speed, moving camera |

## Motor testleri

| Paket | Test | Sonuç | Ölçülen |
|---|---|---|---|
| world | registry counts match the design (36 cities, 24 facilities, 18 trains, 24 research, 40 achievements, 16 events, 12 contracts, 12 scenarios, 16 cargo, 8 wagons, 14 recipes, 6 licences, 6 regions) | GEÇTİ | 36 24 18 24 40 16 12 12 16 8 14 6 6 |
| world | C01: every city and facility can be reached at licence 1 rules, seeds 1-3 | GEÇTİ | 24 links built, dearest R$ 568665 |
| world | C02: every city and facility can be reached at licence 1 rules, seeds 1-3 | GEÇTİ | 24 links built, dearest R$ 493492 |
| world | C03: every city and facility can be reached at licence 1 rules, seeds 1-3 | GEÇTİ | 24 links built, dearest R$ 754824 |
| world | C04: every city and facility can be reached at licence 1 rules, seeds 1-3 | GEÇTİ | 24 links built, dearest R$ 538362 |
| world | C05: every city and facility can be reached at licence 1 rules, seeds 1-3 | GEÇTİ | 24 links built, dearest R$ 431595 |
| world | C06: every city and facility can be reached at licence 1 rules, seeds 1-3 | GEÇTİ | 24 links built, dearest R$ 711871 |
| world | C01: first passenger line affordable with normal starting cash and earns fares | GEÇTİ | passengers after 2 days: 1190, 1159, 1209 |
| world | C02: first passenger line affordable with normal starting cash and earns fares | GEÇTİ | passengers after 2 days: 336, 357, 346 |
| world | C03: first passenger line affordable with normal starting cash and earns fares | GEÇTİ | passengers after 2 days: 1230, 1195, 1245 |
| world | C04: first passenger line affordable with normal starting cash and earns fares | GEÇTİ | passengers after 2 days: 142, 143, 156 |
| world | C05: first passenger line affordable with normal starting cash and earns fares | GEÇTİ | passengers after 2 days: 1608, 1626, 1627 |
| world | C06: first passenger line affordable with normal starting cash and earns fares | GEÇTİ | passengers after 2 days: 345, 382, 377 |
| world | seven border corridors: fee, transit distance and a through train | GEÇTİ | XC01C02 12.0 km, XC02C03 12.0 km, XC04C05 12.0 km, XC05C06 12.0 km, XC01C04 12.0 km, XC02C05 12.0 km, XC03C06 12.0 km |
| world | deterministic terrain and state per seed | GEÇTİ |  |
| graph | zero length and unknown endpoints are refused | GEÇTİ | sameAnchor, anchor, anchor |
| graph | refused commands leave state untouched | GEÇTİ |  |
| graph | open water cannot be a track end | GEÇTİ | 1395 of 1395 sample points refused |
| graph | stale price is refused at confirmation | GEÇTİ |  |
| graph | junction splits an edge and joins the network; total length is kept | GEÇTİ | length 19.39 km kept |
| graph | crossing another track without a junction builds an overpass, not a connection | GEÇTİ | overpass on C01C-C01F |
| graph | upgrade waits for a train in the section, then completes; no train is lost | GEÇTİ |  |
| graph | electric train needs wire on the whole path | GEÇTİ |  |
| graph | wrong station family, long train, wrong licence, too many wagons are refused | GEÇTİ | tooLongTrain |
| graph | station limits: owner slots per city and per facility | GEÇTİ |  |
| graph | track in use cannot be sold; idle track and station can, with refund | GEÇTİ |  |
| traffic | opposing trains on one track never share it (7 days) | GEÇTİ | trips 231/230 |
| traffic | passing siding lets opposite trains meet between stations | GEÇTİ | 2520 minutes with both loops occupied, trips 252/252 |
| traffic | double track carries both directions at once | GEÇTİ | 2414 minutes with both directions |
| traffic | 2 trains over a three-way junction for 7 days without deadlock or leak | GEÇTİ | trips 236/223 |
| traffic | 3 trains over a three-way junction for 7 days without deadlock or leak | GEÇTİ | trips 286/191/191 |
| traffic | 4 trains over a three-way junction for 7 days without deadlock or leak | GEÇTİ | trips 163/160/160/154 |
| traffic | 5 trains over a three-way junction for 7 days without deadlock or leak | GEÇTİ | trips 210/176/176/208/176 |
| traffic | 6 trains over a three-way junction for 7 days without deadlock or leak | GEÇTİ | trips 173/184/173/173/180/170 |
| traffic | 7 trains over a three-way junction for 7 days without deadlock or leak | GEÇTİ | trips 205/166/156/206/168/156/204 |
| traffic | 8 trains over a three-way junction for 7 days without deadlock or leak | GEÇTİ | trips 156/180/153/154/179/153/153/178 |
| traffic | train through a tunnel and over a bridge keeps its reservation through the portals | GEÇTİ | 4 tunnel sections driven |
| traffic | changing or pausing a route under way releases every block | GEÇTİ |  |
| travel | 1x, 2x and 4x stepping reach the same state (30 days, rivals and events active) | GEÇTİ | 536dfce59c60fe59 |
| travel | reload in the middle of a run continues identically | GEÇTİ |  |
| travel | arrival time is close to the plan and dwell time is real | GEÇTİ | 207 runs, mean 16.0 min, 73 km/h |
| travel | chosen headway is respected | GEÇTİ | smallest gap 241 min |
| travel | every coach follows the rails around curves and couplings stay closed | GEÇTİ | 2097 couplings, largest spacing error 0.001 tiles |
| pax | each traveller ends in exactly one place: rail, road, turned away, gave up or still travelling (30 days) | GEÇTİ | 184743 generated: rail 27079, road 155055, full platform 0, gave up 2482; 5071 transfers |
| pax | no service, no fare; an empty train only costs money | GEÇTİ |  |
| pax | full platform turns people away and waiting passengers give up | GEÇTİ | peak 220/220, turned away 3821, gave up 8586 |
| pax | higher price lowers the rail share, lower price raises it | GEÇTİ | 56.8% > 54.9% > 50.2% |
| pax | a journey is paid once, at the end, split by leg | GEÇTİ | 5387 passengers, 348 unique receipts |
| pax | closing a route never strands or duplicates passengers | GEÇTİ |  |
| pax | fares follow distance, class and price band | GEÇTİ |  |
| freight | mass balance to the kilogram at all 24 facilities and for all loads, 30 days | GEÇTİ | shipped = delivered + spoiled + under way for 4 cargoes; 51120 plant balances exact: GR 11079.2 t, OR 2497.4 t, CT 4887.7 t, FD 4458.2 t |
| freight | recipe GRAIN: output only from inputs, in proportion | GEÇTİ | GR 575.0 t |
| freight | recipe FOOD: output only from inputs, in proportion | GEÇTİ | FD 179.7 t on road supply only |
| freight | recipe QUARRY: output only from inputs, in proportion | GEÇTİ | AG 718.8 t |
| freight | recipe BUILD: output only from inputs, in proportion | GEÇTİ | CE 299.5 t on road supply only |
| freight | recipe PORT: output only from inputs, in proportion | GEÇTİ | CT 359.4 t, FU 191.7 t |
| freight | recipe LOGI: output only from inputs, in proportion | GEÇTİ | CG 179.7 t, ML 24.0 t on road supply only |
| freight | recipe COLD: output only from inputs, in proportion | GEÇTİ | RF 149.7 t on road supply only |
| freight | recipe MINE: output only from inputs, in proportion | GEÇTİ | OR 670.8 t |
| freight | recipe STEEL: output only from inputs, in proportion | GEÇTİ | ST 209.6 t on road supply only |
| freight | recipe TIMBER: output only from inputs, in proportion | GEÇTİ | WD 431.3 t |
| freight | recipe TEXTILE: output only from inputs, in proportion | GEÇTİ | TX 164.7 t on road supply only |
| freight | recipe AUTO: output only from inputs, in proportion | GEÇTİ | AU 143.8 t on road supply only |
| freight | recipe ELEC: output only from inputs, in proportion | GEÇTİ | EL 89.8 t on road supply only |
| freight | recipe ENERGY: output only from inputs, in proportion | GEÇTİ | EN 143.7 t on road supply only |
| freight | wagon and cargo compatibility: only listed goods are loaded | GEÇTİ |  |
| freight | train never exceeds wagon space or haulage limit | GEÇTİ | peak 160 t of 160 t haulage |
| freight | refrigerated goods lose value after 12 h, last 15 h with cold research | GEÇTİ |  |
| freight | freight transfer between two routes keeps every kilogram | GEÇTİ | 2637.5 t transferred |
| freight | removing a route mid-journey rebooks or stores the load, never copies it | GEÇTİ | delivered 399999 kg, stored 0 kg, disposed 0 kg |
| freight | failed and cancelled supply contract returns or forfeits the deposit once | GEÇTİ | K05: deposit R$ 3000 |
| cargo16 | GR Grain: loaded in HOP, delivered, paid | GEÇTİ | F01A to F01B: 2187.5 t in 12 days, R$ 28218 |
| cargo16 | FD Packaged food: loaded in BOX, delivered, paid | GEÇTİ | F02C to C02B: 692.1 t in 12 days, R$ 10147 |
| cargo16 | OR Ore: loaded in HOP, delivered, paid | GEÇTİ | F03A to F03B: 1372.4 t in 12 days, R$ 16153 |
| cargo16 | ST Steel: loaded in FLAT, delivered, paid | GEÇTİ | F03B to C03A: 379.0 t in 12 days, R$ 4263 |
| cargo16 | WD Timber: loaded in FLAT, delivered, paid | GEÇTİ | F03C to F03D: 273.4 t in 12 days, R$ 8125 |
| cargo16 | AG Aggregate: loaded in HOP, delivered, paid | GEÇTİ | F06B to C06B: 164.7 t in 12 days, R$ 1709 |
| cargo16 | CE Construction materials: loaded in BOX, delivered, paid | GEÇTİ | F03D to C03F: 550.7 t in 12 days, R$ 5203 |
| cargo16 | TX Textiles: loaded in BOX, delivered, paid | GEÇTİ | F04B to C04B: 112.4 t in 12 days, R$ 2390 |
| cargo16 | CT Containers: loaded in INT, delivered, paid | GEÇTİ | F06C to C06C: 1836.8 t in 12 days, R$ 37901 |
| cargo16 | CG Consumer goods: loaded in BOX, delivered, paid | GEÇTİ | F02B to C02C: 734.2 t in 12 days, R$ 13819 |
| cargo16 | RF Refrigerated goods: loaded in REF, delivered, paid | GEÇTİ | F02D to C02D: 140.5 t in 12 days, R$ 4084 |
| cargo16 | AU Automobiles: loaded in AUTO, delivered, paid | GEÇTİ | F05B to C05D: 572.8 t in 12 days, R$ 14355 |
| cargo16 | EL Electronics: loaded in BOX, delivered, paid | GEÇTİ | F05D to C05B: 328.5 t in 12 days, R$ 9567 |
| cargo16 | EN Energy equipment: loaded in HEAVY, delivered, paid | GEÇTİ | F06D to C06E: 83.4 t in 12 days, R$ 2080 |
| cargo16 | FU Liquid fuel: loaded in TANK, delivered, paid | GEÇTİ | F02A to C02C: 460.2 t in 12 days, R$ 14939 |
| cargo16 | ML Mail parcels: loaded in BOX, delivered, paid | GEÇTİ | F02B to C02C: 89.7 t in 12 days, R$ 1978 |
| finance | buying is an investment, not an operating cost; books always balance | GEÇTİ |  |
| finance | running a loaded train costs more than an empty one | GEÇTİ | 10 km: empty 5320.0, full 10640.0 cents |
| finance | selling a train returns less than it cost and an older one less again | GEÇTİ | new 180000 -> 108000, two years 95429 |
| finance | not enough money: refused, nothing changes | GEÇTİ |  |
| finance | loan L1: instalments and interest close the debt exactly | GEÇTİ | R$ 250000 over 12 months, interest R$ 9479 |
| finance | loan L2: instalments and interest close the debt exactly | GEÇTİ | offer rule: profit30 |
| finance | loan L3: instalments and interest close the debt exactly | GEÇTİ | offer rule: profit30 |
| finance | loan LR: instalments and interest close the debt exactly | GEÇTİ | offer rule: notNeeded |
| finance | early repayment closes a loan once | GEÇTİ |  |
| finance | negative cash: warning, rescue offer, bankruptcy only after the grace period | GEÇTİ | offer on day 7, closed on day 30 |
| finance | a receipt cannot be paid twice | GEÇTİ |  |
| finance | neglect wears trains down; service restores them and costs time and money | GEÇTİ | 90 days: 24%, after inspection 53% (R$ 5454, 4 h) |
| finance | difficulty changes money, never the physics | GEÇTİ | easy R$ 3000000, normal R$ 2400000, hard R$ 1850000 |
| growth | growth stages follow population thresholds and only then | GEÇTİ |  |
| growth | unserved cities barely grow in 12 months; population stays inside its limits | GEÇTİ | growth 2.4% 2.4% 2.4% 2.4% 2.4% 2.4% |
| growth | population floor and ceiling, stage never skips | GEÇTİ |  |
| growth | each of the 30 day/price/reliability inputs moves growth in the documented direction | GEÇTİ |  |
| growthQ | 12 months of good service grow the city to a new stage and raise demand | GEÇTİ | population x1.22 x1.25 x1.20 x1.20; stage days {"C01A2":150,"C01B2":150,"C01C2":180,"C01D2":180,"C01B3":300,"C01A3":360,"C01D3":360} |
| ai | rivals pay for everything they own; books balance (240 days) | GEÇTİ | Meridian Express: 5 sites, 2 trains, spent R$ 2844k; HarborLink: 6 sites, 2 trains, spent R$ 2613k; Atlas Regional: 6 sites, 3 trains, spent R$ 2724k |
| ai | rival service takes real passengers from the same city | GEÇTİ | alone 3106; with rival 1854 + 2074 |
| ai | no-rival mode stays empty | GEÇTİ |  |
| ai | track of another company needs an access deal, charges a toll and ends on expiry | GEÇTİ | toll R$ 1342.17, access income R$ 1342.17; after expiry 0 passengers |
| ai | rivals take open contracts under the same deposit rule and finish most of them | GEÇTİ | 80 taken in 3 x 200 days: 76 completed, 2 failed, 2 still running |
| progress | licence purchase needs every listed condition, then opens an adjacent region | GEÇTİ | missing after volume only: routes |
| progress | regions unlock only along real borders | GEÇTİ |  |
| progress | 24 research items: order, price and licence rule, single purchase | GEÇTİ | 24 bought, R$ 1535000 |
| progress | every research item has an effect in the game | GEÇTİ | 24 of 24 used (P1 and F1 unlock information in the city and facility panels) |
| progress | 40 achievements: each unlocks from its own counter and not before | GEÇTİ | lab licence only: A35 |
| progress | an achievement is granted once | GEÇTİ | A02, A13 |
| progress | events: announced first, both directions of effect, end on time | GEÇTİ | 10 different events in one region-year |
| career | career from licence 1 with public commands only, seed 3, C05 | GEÇTİ | licence days {"1":1,"2":65,"3":91,"4":158,"5":224,"6":380}, 1463746 passengers, 88688 t, cash R$ 959694 |
| career | career from licence 1 with public commands only, seed 1, C01 | GEÇTİ | licence days {"1":1,"2":54,"3":79,"4":244,"5":400}, 778105 passengers, 26036 t, cash R$ 905042 |
| career | career from licence 1 with public commands only, seed 2, C04 | GEÇTİ | licence days {"1":1,"2":98,"3":143,"4":498}, 412752 passengers, 33618 t, cash R$ 882393 |
| tutorial | all tutorial steps complete from real events on normal starting cash | GEÇTİ | finished on day 3, lowest cash R$ 1283988 |
| scnGold1 | S01 First Rail: Gold with a real command plan, seed 1 | GEÇTİ | day 2 of 10 |
| scnGold1 | S02 Grain Line: Gold with a real command plan, seed 1 | GEÇTİ | day 6 of 12 |
| scnGold1 | S03 Container Bridge: Gold with a real command plan, seed 1 | GEÇTİ | day 13 of 18 |
| scnGold1 | S04 Holiday Express: Gold with a real command plan, seed 1 | GEÇTİ | day 5 of 14 |
| scnGold1 | S05 The Passes: Gold with a real command plan, seed 1 | GEÇTİ | day 11 of 20 |
| scnGold1 | S06 Snowlight: Gold with a real command plan, seed 1 | GEÇTİ | day 13 of 18 |
| scnGold1 | S07 Harvest Distribution: Gold with a real command plan, seed 1 | GEÇTİ | day 13 of 20 |
| scnGold1 | S08 Cold Chain: Gold with a real command plan, seed 1 | GEÇTİ | day 15 of 18 |
| scnGold1 | S09 Rush Hour: Gold with a real command plan, seed 1 | GEÇTİ | day 8 of 15 |
| scnGold1 | S10 National Express: Gold with a real command plan, seed 1 | GEÇTİ | day 12 of 30 |
| scnGold1 | S11 Hot Logistics: Gold with a real command plan, seed 1 | GEÇTİ | day 17 of 25 |
| scnGold1 | S12 Frontier National Network: Gold with a real command plan, seed 1 | GEÇTİ | day 31 of 40 |
| scnGold2 | S01 First Rail: Gold with a real command plan, seed 2 | GEÇTİ | day 2 of 10 |
| scnGold2 | S02 Grain Line: Gold with a real command plan, seed 2 | GEÇTİ | day 6 of 12 |
| scnGold2 | S03 Container Bridge: Gold with a real command plan, seed 2 | GEÇTİ | day 13 of 18 |
| scnGold2 | S04 Holiday Express: Gold with a real command plan, seed 2 | GEÇTİ | day 5 of 14 |
| scnGold2 | S05 The Passes: Gold with a real command plan, seed 2 | GEÇTİ | day 11 of 20 |
| scnGold2 | S06 Snowlight: Gold with a real command plan, seed 2 | GEÇTİ | day 13 of 18 |
| scnGold2 | S07 Harvest Distribution: Gold with a real command plan, seed 2 | GEÇTİ | day 13 of 20 |
| scnGold2 | S08 Cold Chain: Gold with a real command plan, seed 2 | GEÇTİ | day 15 of 18 |
| scnGold2 | S09 Rush Hour: Gold with a real command plan, seed 2 | GEÇTİ | day 8 of 15 |
| scnGold2 | S10 National Express: Gold with a real command plan, seed 2 | GEÇTİ | day 12 of 30 |
| scnGold2 | S11 Hot Logistics: Gold with a real command plan, seed 2 | GEÇTİ | day 17 of 25 |
| scnGold2 | S12 Frontier National Network: Gold with a real command plan, seed 2 | GEÇTİ | day 31 of 40 |
| scnGold3 | S01 First Rail: Gold with a real command plan, seed 3 | GEÇTİ | day 2 of 10 |
| scnGold3 | S02 Grain Line: Gold with a real command plan, seed 3 | GEÇTİ | day 6 of 12 |
| scnGold3 | S03 Container Bridge: Gold with a real command plan, seed 3 | GEÇTİ | day 13 of 18 |
| scnGold3 | S04 Holiday Express: Gold with a real command plan, seed 3 | GEÇTİ | day 5 of 14 |
| scnGold3 | S05 The Passes: Gold with a real command plan, seed 3 | GEÇTİ | day 11 of 20 |
| scnGold3 | S06 Snowlight: Gold with a real command plan, seed 3 | GEÇTİ | day 13 of 18 |
| scnGold3 | S07 Harvest Distribution: Gold with a real command plan, seed 3 | GEÇTİ | day 13 of 20 |
| scnGold3 | S08 Cold Chain: Gold with a real command plan, seed 3 | GEÇTİ | day 15 of 18 |
| scnGold3 | S09 Rush Hour: Gold with a real command plan, seed 3 | GEÇTİ | day 8 of 15 |
| scnGold3 | S10 National Express: Gold with a real command plan, seed 3 | GEÇTİ | day 12 of 30 |
| scnGold3 | S11 Hot Logistics: Gold with a real command plan, seed 3 | GEÇTİ | day 17 of 25 |
| scnGold3 | S12 Frontier National Network: Gold with a real command plan, seed 3 | GEÇTİ | day 31 of 40 |
| scnBronze | S01 First Rail: a slower legal run ends on Bronze (or Silver) | GEÇTİ | medal 1 on day 1, free play continues |
| scnBronze | S02 Grain Line: a slower legal run ends on Bronze (or Silver) | GEÇTİ | medal 1 on day 3, free play continues |
| scnBronze | S03 Container Bridge: a slower legal run ends on Bronze (or Silver) | GEÇTİ | medal 1 on day 5, free play continues |
| scnBronze | S04 Holiday Express: a slower legal run ends on Bronze (or Silver) | GEÇTİ | medal 1 on day 3, free play continues |
| scnBronze | S05 The Passes: a slower legal run ends on Bronze (or Silver) | GEÇTİ | medal 1 on day 5, free play continues |
| scnBronze | S06 Snowlight: a slower legal run ends on Bronze (or Silver) | GEÇTİ | medal 1 on day 7, free play continues |
| scnBronze | S07 Harvest Distribution: a slower legal run ends on Bronze (or Silver) | GEÇTİ | medal 1 on day 7, free play continues |
| scnBronze | S08 Cold Chain: a slower legal run ends on Bronze (or Silver) | GEÇTİ | medal 1 on day 7, free play continues |
| scnBronze | S09 Rush Hour: a slower legal run ends on Bronze (or Silver) | GEÇTİ | medal 1 on day 5, free play continues |
| scnBronze | S10 National Express: a slower legal run ends on Bronze (or Silver) | GEÇTİ | medal 1 on day 7, free play continues |
| scnBronze | S11 Hot Logistics: a slower legal run ends on Bronze (or Silver) | GEÇTİ | medal 1 on day 8, free play continues |
| scnBronze | S12 Frontier National Network: a slower legal run ends on Bronze (or Silver) | GEÇTİ | medal 1 on day 11, free play continues |
| scnFail | S01 First Rail: doing nothing fails at the deadline, retry starts clean | GEÇTİ | link:C01A:C01B 0/1, pax 0/450 |
| scnFail | S02 Grain Line: doing nothing fails at the deadline, retry starts clean | GEÇTİ | t:GR:F01B 0/600 |
| scnFail | S03 Container Bridge: doing nothing fails at the deadline, retry starts clean | GEÇTİ | t:CT:F02B 0/1000 |
| scnFail | S04 Holiday Express: doing nothing fails at the deadline, retry starts clean | GEÇTİ | role:T 0/1800 |
| scnFail | S05 The Passes: doing nothing fails at the deadline, retry starts clean | GEÇTİ | t:OR: 0/1400 |
| scnFail | S06 Snowlight: doing nothing fails at the deadline, retry starts clean | GEÇTİ | role:T 0/1450, ot 0/70 |
| scnFail | S07 Harvest Distribution: doing nothing fails at the deadline, retry starts clean | GEÇTİ | t:GR: 0/1400, t:FD:city 0/500 |
| scnFail | S08 Cold Chain: doing nothing fails at the deadline, retry starts clean | GEÇTİ | t:RF:city 0/450 |
| scnFail | S09 Rush Hour: doing nothing fails at the deadline, retry starts clean | GEÇTİ | pax 0/4900, ot 0/70 |
| scnFail | S10 National Express: doing nothing fails at the deadline, retry starts clean | GEÇTİ | hslink:C05A:C05F 0/1, model:P08 0/6700 |
| scnFail | S11 Hot Logistics: doing nothing fails at the deadline, retry starts clean | GEÇTİ | t:EN: 0/1000 |
| scnFail | S12 Frontier National Network: doing nothing fails at the deadline, retry starts clean | GEÇTİ | cities 0/12, pax 0/11200, tons 0/2000 |
| scnFail | goals only count real deliveries: commands cannot set them | GEÇTİ |  |
| save | database: train under way, load, 10 more days are identical | GEÇTİ | 28 KB, hash 0249e712b559a719 |
| save | local storage: train under way, load, 10 more days are identical | GEÇTİ | 28 KB, hash 0249e712b559a719 |
| save | three slots are independent; deleting one leaves the others | GEÇTİ |  |
| save | accepted contract, deposit and transfer stock survive a reload; reward paid once | GEÇTİ |  |
| save | damaged newest snapshot: the previous one opens and the player is told | GEÇTİ |  |
| save | both snapshots damaged: refused, data kept, nothing overwritten silently | GEÇTİ |  |
| save | valid checksum but broken references are rejected | GEÇTİ | save: edge e5 / save: ledger me / save: manifest t7 / save: waiting count n1 / save: edge occupancy e5 |
| save | newer game version: read only, save refused, file untouched | GEÇTİ |  |
| save | older fixture (format 0) migrates on a copy and plays on | GEÇTİ | cash R$ 1846451.94 kept, 1 trains |
| save | storage full: save reports failure, earlier save stays readable, retry works | GEÇTİ |  |
| save | storage blocked: never claims to have saved | GEÇTİ |  |
| save | page closed suddenly: the journal written on exit is newer and is used | GEÇTİ |  |
| save | write interrupted before the pointer moves: old save intact | GEÇTİ |  |
| save | settings, achievements and medals live outside the slots | GEÇTİ |  |
| save | loading twice does not mutate the stored copy | GEÇTİ |  |
| text | every inline text has both languages | GEÇTİ | 998 text pairs |
| text | names and descriptions in all registries exist in both languages | GEÇTİ | 426 entries |
| text | every refusal code of the engine has a player-facing sentence in both languages | GEÇTİ | 59 codes |
| text | no emoji, no external address, no audio, no debug names in player code | GEÇTİ |  |
| stress | 100+ active trains, all regions, 365 days: finite, balanced, no deadlock | GEÇTİ | 174 trains, 60 nodes, 126 edges, 11 passenger groups; 15.2 s for 365 days, tick mean per day p50 0.020 ms, p95 0.070 ms; save 1876 KB |
