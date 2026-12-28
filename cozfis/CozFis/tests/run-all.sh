#!/usr/bin/env bash
# Tüm doğrulamalar (sırayla). Çıktılar reports/ altında.  Kullanım: bash tests/run-all.sh
set -u; cd "$(dirname "$0")/.."; rc=0
step() { echo "=== $1"; shift; "$@" || { echo "!!! BAŞARISIZ: $*"; rc=1; }; }
step "çevrimdışı statik tarama" node tools/validate/offline-check.js
step "dağıtım (dist/)"           node tools/build/build.js
step "piksel doğrulama B↔C (+A=v1 bilgi)"    node tools/validate/pixel-validate.js
step "ekran atlas↔prosedürel (11 ekran × 6 dil)" node tests/screens-ab.js
step "QA 149 × 6 dil"            node tests/qa-langs.js
step "kayıt uyumluluğu"          node tests/save-compat.js
step "duman testleri"            node tests/smoke.js
step "Android kabuğu (simülasyon)"  node tests/android-shell.js
step "Faz 4 akışı (rehber, hareket, adlar)" node tests/v5-flow.js
step "titreşim + konum etiketi"     node tests/haptics.js
step "arka plan dönüşü + yürüme bırakma" node tests/resume-hold.js
step "pencere ✕ + ekran klavyesi" node tests/kb-modal.js
step "Devam et (kayıttan açılış)" node tests/continue-save.js
step "VC13 event + monetization logic" node tests/production-vc13-unit.js
step "Yılbaşı etkinliği günlük tempo" node tests/wf27-pace.js
step "kasaba haritası"              node tests/town-map.js
step "gerçek zaman (enerji, gün, ışık, şenlik, filo)" node tests/realtime.js
step "yakında açılacak bölgeler"     node tests/coming-soon.js
step "Başak Kasabası (yeni kasaba)"   node tests/farm-town.js
step "reklam ve Premium akışı"     node tests/ads-flow.js
step "gece: karakter ışıkların önünde" node tests/night-front.js
step "performans"                node tests/perf.js --runs 3
exit $rc
