// Rust TV-wachter (v1.7)
// Draait als apart proces naast Rust TV en houdt het scherm in het oog.
//
// Wat hij doet:
//  - Komt de tv uit de slaapstand, dan haalt hij Rust TV terug. De tv toont dan
//    vaak de Chromecast, HDMI of Samsung TV Plus in plaats van onze app.
//  - Open je vanuit Rust TV een andere app (Netflix, YouTube, ...), dan laat hij
//    die gerust en brengt hij Rust TV terug zodra die app weer weg is.
//  - Verdwijnt Rust TV van het scherm zonder dat hij zelf een app opende
//    (Home-knop, TV Plus, een stemcommando), dan komt Rust TV na 3 s terug.
//
// De tv vertelt zelf welke app op het scherm staat:
//   http://127.0.0.1:8001/api/v2/applications/<app-id>  ->  { running, visible }
// Die dienst antwoordt alleen vanop de tv zelf. Antwoordt hij niet (oudere
// firmware), dan blijven het wakker-worden en het volgen van apps via de lijst
// van draaiende apps nog over.
//
// Bij het opstarten van de tv zelf meelopen kan niet: de tv start alleen diensten
// op die met een Partner-certificaat van Samsung zijn ondertekend. Daarom start
// Rust TV deze wachter zelf, elke keer dat de app opent.
var http = require('http');

var RUST = "RustTVjvh1.RustTV";
// Schermen van de tv zelf. Als die in beeld komen, is er geen app geopend die we
// moeten volgen: dan hoort Rust TV terug te komen.
var THUIS = ['com.samsung.tv.coba.newhome', 'com.samsung.tv.home', 'com.samsung.tv.homescreen',
  'org.tizen.homescreen', 'com.samsung.tv.smarthub', 'com.samsung.tv.home.sidebar', 'com.samsung.tv.csfs',
  'org.tizen.tv-viewer', 'org.tizen.menu', 'HEPsqFNie0.tvplusstandalone'];
var TIK = 1000;          // elke seconde kijken
var WAKKER_NA = 20000;   // zoveel stilte tussen twee tikken = de tv sliep
var SETTLE = 4000;       // na het wakker worden even wachten voor we ingrijpen
var WEG_NA = 3000;       // zolang mag Rust TV weg zijn voor we terugkomen
var COOLDOWN = 12000;    // niet twee keer kort na elkaar starten
var POORT = 8131;        // hier kan Rust TV het logboek van de wachter lezen

var timer = null;
var laatsteTik = Date.now();
var laatsteStart = 0;
var wegSinds = 0;
var wakkerSinds = 0;
var gezien = false;      // Rust TV stond al eens op het scherm
var stil = false;        // Rust TV gaf het scherm bewust weg (HDMI)
var taak = null;         // de app die we volgen: { id, sinds, gezien, wegSinds }
var api = null;          // null = nog niet geprobeerd, true/false = werkt of niet
var missers = 0;
var bewezen = false;     // de tv heeft al eens "deze app staat op het scherm" gezegd
var laatste = "net gestart";
var regels = [];

function log(t) {
  var d = new Date(), twee = function (n) { return (n < 10 ? "0" : "") + n; };
  laatste = twee(d.getHours()) + ":" + twee(d.getMinutes()) + ":" + twee(d.getSeconds()) + " " + t;
  regels.push(laatste);
  if (regels.length > 40) regels.shift();
  console.log("[Wachter] " + t);
}

// ---------- aan de tv vragen wat er op het scherm staat ----------
function vraag(appId, klaar) {
  var af = false;
  function einde(w) { if (!af) { af = true; klaar(w); } }
  var verzoek;
  try {
    verzoek = http.get({
      host: "127.0.0.1", port: 8001,
      path: "/api/v2/applications/" + encodeURIComponent(appId),
      headers: { "Cache-Control": "no-cache" }
    }, function (res) {
      var body = "";
      res.setEncoding("utf8");
      res.on("data", function (stuk) { body += stuk; });
      res.on("end", function () {
        try {
          var d = JSON.parse(body);
          if (typeof d.running !== "boolean") return einde(null);
          einde({ draait: d.running, zichtbaar: !!d.visible });
        } catch (e) { einde(null); }
      });
    });
    verzoek.setTimeout(1500, function () { verzoek.abort(); einde(null); });
    verzoek.on("error", function () { einde(null); });
  } catch (e) { einde(null); }
}

// Staat deze app op het scherm? true, false of null (= de tv zegt het niet).
function isZichtbaar(appId, klaar) {
  if (api === false) return klaar(null);
  vraag(appId, function (w) {
    if (!w) {
      if (api !== true && ++missers >= 5) { api = false; log("de tv geeft geen app-informatie; ik val terug op de lijst van draaiende apps"); }
      return klaar(null);
    }
    missers = 0; api = true;
    if (w.zichtbaar) bewezen = true;
    klaar(w.zichtbaar);
  });
}

function draaiendeApps(klaar) {
  try {
    tizen.application.getAppsContext(function (lijst) {
      klaar((lijst || []).map(function (c) { return c.appId; }));
    }, function () { klaar(null); });
  } catch (e) { klaar(null); }
}

// Welke andere app staat er nu op het scherm? "" = geen, null = onbekend.
function wieZichtbaar(klaar) {
  draaiendeApps(function (ids) {
    if (!ids) return klaar(null);
    var teDoen = ids.filter(function (id) { return id && id !== RUST; });
    if (!teDoen.length) return klaar("");
    var klaarMet = 0, gevonden = "";
    teDoen.forEach(function (id) {
      vraag(id, function (w) {
        if (!gevonden && w && w.zichtbaar && THUIS.indexOf(id) < 0) gevonden = id;
        if (++klaarMet === teDoen.length) klaar(gevonden);
      });
    });
  });
}

// ---------- Rust TV naar voren halen ----------
function openRust(reden) {
  var nu = Date.now();
  if (nu - laatsteStart < COOLDOWN) return;
  laatsteStart = nu;
  log("Rust TV openen: " + reden);
  var poging = 0;
  (function probeer() {
    poging++;
    try {
      tizen.application.launch(RUST, function () {
        gezien = true; wegSinds = 0; stil = false;
      }, function (e) {
        log("openen lukte niet (" + (e && e.message ? e.message : "?") + ")");
        if (poging < 3) setTimeout(probeer, 3000);
      });
    } catch (e) {
      if (poging < 3) setTimeout(probeer, 3000);
    }
  })();
}

// ---------- een andere app volgen ----------
function volg(appId) {
  if (!appId || appId === RUST) { taak = null; return; }
  taak = { id: appId, sinds: Date.now(), gezien: false, wegSinds: 0 };
}

function taakKlaar(t) {
  taak = null;
  log(t.id + " is weg van het scherm");
  wieZichtbaar(function (ander) {
    if (ander) { log(ander + " staat nu op het scherm; die volg ik"); volg(ander); return; }
    isZichtbaar(RUST, function (aan) {
      if (aan === true) { gezien = true; return; }
      openRust("terug na " + t.id);
    });
  });
}

function kijkTaak() {
  var t = taak;
  if (!t) return;
  isZichtbaar(t.id, function (aan) {
    if (!taak || taak.id !== t.id) return;
    if (aan === true) { t.gezien = true; t.wegSinds = 0; return; }
    if (aan === null) {
      // Oudere firmware: alleen kijken of de app nog draait.
      draaiendeApps(function (ids) {
        if (!taak || taak.id !== t.id || !ids) return;
        if (ids.indexOf(t.id) >= 0) { t.gezien = true; return; }
        if (t.gezien) taakKlaar(t);
        else if (Date.now() - t.sinds > 30000) taak = null;
      });
      return;
    }
    if (!t.gezien) {
      if (Date.now() - t.sinds > 30000) { log(t.id + " kwam niet op het scherm"); taak = null; }
      return;
    }
    if (!t.wegSinds) { t.wegSinds = Date.now(); return; }
    if (Date.now() - t.wegSinds < 2000) return;
    taakKlaar(t);
  });
}

// ---------- na de slaapstand ----------
function hervat() {
  var t = taak;
  if (t) {
    // Liep de app die we volgden gewoon door? Dan niets doen (Netflix bv.).
    isZichtbaar(t.id, function (aan) {
      if (aan === true) { t.gezien = true; t.wegSinds = 0; log(t.id + " liep door na de slaapstand"); return; }
      if (aan === null) {
        draaiendeApps(function (ids) {
          if (ids && ids.indexOf(t.id) >= 0) { t.gezien = true; log(t.id + " draait nog; ik laat hem staan"); return; }
          taak = null;
          openRust("de tv kwam uit slaapstand");
        });
        return;
      }
      taak = null;
      isZichtbaar(RUST, function (r) {
        if (r === true) { gezien = true; wegSinds = 0; return; }
        openRust("de tv kwam uit slaapstand");
      });
    });
    return;
  }
  isZichtbaar(RUST, function (aan) {
    if (aan === true) { gezien = true; wegSinds = 0; return; }
    openRust("de tv kwam uit slaapstand");
  });
}

// ---------- de eigenlijke tik ----------
function tik() {
  var nu = Date.now();

  if (nu - laatsteTik > WAKKER_NA) {
    log("de tv werd wakker (" + Math.round((nu - laatsteTik) / 1000) + " s stil)");
    wakkerSinds = nu;
    stil = false;
  }
  laatsteTik = nu;

  if (wakkerSinds) {
    if (nu - wakkerSinds < SETTLE) return;   // de tv is nog bezig met opstarten
    wakkerSinds = 0;
    hervat();
    return;
  }

  if (taak) { kijkTaak(); return; }

  isZichtbaar(RUST, function (aan) {
    if (aan === true) { gezien = true; wegSinds = 0; return; }
    // "Niet in beeld" pas geloven als de tv ooit bevestigde dat iets in beeld stond;
    // anders zou een tv die die informatie niet bijhoudt ons laten rondspringen.
    if (aan !== false || !gezien || !bewezen || stil) return;
    if (!wegSinds) { wegSinds = nu; return; }
    if (nu - wegSinds < WEG_NA) return;
    wegSinds = 0;
    openRust("Rust TV was weg van het scherm");
  });
}

function start() {
  laatsteTik = Date.now();
  if (!timer) timer = setInterval(tik, TIK);
  // Net gestart: staat Rust TV echt op het scherm? Zo niet, dan openen we het.
  setTimeout(function () {
    isZichtbaar(RUST, function (aan) {
      if (aan === true) { gezien = true; return; }
      if (aan === false) return openRust("de wachter startte en Rust TV stond niet op het scherm");
      draaiendeApps(function (ids) {
        if (ids && ids.indexOf(RUST) < 0) openRust("de wachter startte en Rust TV draaide niet");
      });
    });
  }, 2500);
}

// ---------- wat Rust TV ons vertelt ----------
function leesVerzoek() {
  var uit = {};
  try {
    var data = tizen.application.getCurrentApplication().getRequestedAppControl().appControl.data;
    (data || []).forEach(function (d) { uit[d.key] = (d.value && d.value[0]) || ""; });
  } catch (e) {}
  return uit;
}

function verzoek(v) {
  if ("stil" in v) {
    if (v.stil === "uit") { stil = false; log("Rust TV is weer zelf in beeld"); }
    else if (v.stil) { stil = true; taak = null; log("Rust TV gaf het scherm weg (" + v.stil + ")"); }
  }
  if (v.open) { volg(v.open); log("Rust TV opende " + v.open); }
  if (v.rust === "zichtbaar") {
    if (taak) log("Rust TV staat weer op het scherm");
    taak = null; gezien = true; wegSinds = 0;
    bewezen = true;
  }
}

// ---------- logboek voor het instellingenscherm ----------
var server = null;
try {
  server = http.createServer(function (req, res) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({
      laatste: laatste,
      regels: regels,
      api: api === null ? "onbekend" : api ? "werkt" : "werkt niet",
      volg: taak ? taak.id : "",
      gezien: gezien
    }));
  });
  server.on("error", function (e) { log("logboek-poort " + POORT + " lukte niet: " + e.message); });
} catch (e) { server = null; }

module.exports.onStart = function () {
  log("wachter gestart");
  if (server) { try { server.listen(POORT, "127.0.0.1"); } catch (e) {} }
  start();
};
module.exports.onRequest = function () { verzoek(leesVerzoek()); };
module.exports.onExit = function () { if (timer) clearInterval(timer); timer = null; };
module.exports.onStop = function () { if (timer) clearInterval(timer); timer = null; };
