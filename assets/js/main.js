/* Hairpin Cabs: concept site by Ember Codes. No libraries. */
(function () {
  "use strict";
  var q = function (s, r) { return (r || document).querySelector(s); };
  var qa = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var NET = JSON.parse(q("#net-data").textContent), FULL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var params = new URLSearchParams(location.search);
  function money(n) { return "₹" + Math.round(n).toLocaleString("en-IN"); }
  function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function hm(h) { var m = Math.round(h * 60 / 15) * 15; return Math.floor(m / 60) + " h" + (m % 60 ? " " + String(m % 60).padStart(2, "0") + " min" : ""); }

  /* shortest path on the road graph */
  var G = {};
  NET.edges.forEach(function (e) { (G[e[0]] = G[e[0]] || []).push([e[1], e[2], e[3]]); (G[e[1]] = G[e[1]] || []).push([e[0], e[2], e[3]]); });
  function route(a, b) {
    var dist = {}, prev = {}, hrs = {}, done = {}, k;
    Object.keys(G).forEach(function (n) { dist[n] = Infinity; }); dist[a] = 0; hrs[a] = 0;
    while (true) {
      var u = null; for (k in dist) if (!done[k] && (u === null || dist[k] < dist[u])) u = k;
      if (u === null || dist[u] === Infinity) break; if (u === b) break; done[u] = 1;
      G[u].forEach(function (e) { var nd = dist[u] + e[1]; if (nd < dist[e[0]]) { dist[e[0]] = nd; prev[e[0]] = u; hrs[e[0]] = hrs[u] + e[1] / NET.speed[e[2]]; } });
    }
    var path = [b]; while (path[0] !== a) path.unshift(prev[path[0]]);
    return { km: dist[b], hrs: hrs[b], path: path };
  }
  function fare(km, car, from, opts) {
    opts = opts || {};
    var base = Math.round((NET.base + km * NET.cars[car].rate) / 50) * 50, extra = 0, notes = [];
    if (from === "bagdogra" || from === "njp") { extra += 150; notes.push("parking"); }
    if (opts.night) { extra += Math.round(base * 0.15 / 50) * 50; notes.push("night"); }
    if (opts.ret) { extra += Math.round(base * 0.6 / 50) * 50; notes.push("same-day return"); }
    return { base: base, extra: extra, total: base + extra, notes: notes };
  }
  function name(k) { return NET.nodes[k][0]; }

  var mb = q(".menu-btn"), nav = q("#nav");
  if (mb) mb.addEventListener("click", function () { var o = nav.classList.toggle("open"); mb.setAttribute("aria-expanded", o ? "true" : "false"); mb.textContent = o ? "Close" : "Menu"; });

  /* quick fare (home) */
  var qf = q("#quick");
  if (qf) {
    function quick() {
      if (qf.from.value === qf.to.value) { q("#q-fare").textContent = "–"; q("#q-meta").textContent = "Pick two different places"; return; }
      var r = route(qf.from.value, qf.to.value), f = fare(r.km, qf.car.value, qf.from.value);
      var nf = money(f.total), nm = r.km + " km · about " + hm(r.hrs);
      if (q("#q-fare").textContent !== nf) q("#q-fare").textContent = nf;
      if (q("#q-meta").textContent !== nm) q("#q-meta").textContent = nm;
      q("#q-go").href = "book.html?from=" + qf.from.value + "&to=" + qf.to.value + "&car=" + qf.car.value;
    }
    qf.addEventListener("change", quick); quick();
  }

  /* full fare calculator */
  var ff = q("#fare");
  if (ff) {
    if (params.get("from")) ff.from.value = params.get("from");
    if (params.get("to")) ff.to.value = params.get("to");
    var d = new Date(); d.setDate(d.getDate() + 1); ff.date.value = iso(d); ff.date.min = iso(new Date());
    function calc() {
      var err = q("#f-err"), pax = +ff.pax.value || 1, bags = +ff.bags.value || 0;
      qa('input[name="car"]', ff).forEach(function (i) { var c = NET.cars[i.value]; i.disabled = pax > c.seats || bags > c.bags; });
      var cur = q('input[name="car"]:checked', ff);
      if (!cur || cur.disabled) { var ok = qa('input[name="car"]:not(:disabled)', ff)[0]; if (ok) ok.checked = true; cur = ok; }
      if (ff.from.value === ff.to.value) { err.textContent = "Pick two different places."; return; }
      err.textContent = "";
      var r = route(ff.from.value, ff.to.value), hr = +(ff.time.value || "10:00").split(":")[0], f = fare(r.km, cur.value, ff.from.value, { night: hr >= 21 || hr < 6, ret: ff.ret.checked });
      q("#r-title").textContent = name(ff.from.value) + (ff.ret.checked ? " ⇄ " : " → ") + name(ff.to.value);
      q("#r-km").textContent = r.km + " km" + (ff.ret.checked ? " each way" : ""); q("#r-time").textContent = "about " + hm(r.hrs);
      q("#r-via").textContent = r.path.slice(1, -1).map(name).join(", ") || "direct";
      q("#r-base").textContent = money(f.base); q("#r-extra").textContent = f.extra ? money(f.extra) + " (" + f.notes.join(", ") + ")" : "none"; q("#r-total").textContent = money(f.total);
      q("#r-note").textContent = "For a " + NET.cars[cur.value].name.toLowerCase() + ", " + pax + (pax === 1 ? " passenger" : " passengers") + ". Includes fuel, driver and tolls" + (f.notes.indexOf("parking") > -1 ? " and parking" : "") + ". Pay the driver by UPI or cash at the end of the trip.";
      q("#r-book").href = "book.html?from=" + ff.from.value + "&to=" + ff.to.value + "&car=" + cur.value + "&date=" + ff.date.value + "&time=" + ff.time.value + (ff.ret.checked ? "&ret=1" : "");
      var on = {}; for (var i = 0; i < r.path.length - 1; i++) { on[r.path[i] + "-" + r.path[i + 1]] = 1; on[r.path[i + 1] + "-" + r.path[i]] = 1; }
      qa("#map .edge").forEach(function (e) { var a = on[e.dataset.e]; e.setAttribute("stroke", a ? "#121212" : "#9A968C"); e.setAttribute("stroke-width", a ? 9 : 5); });
      qa("#map .node circle").forEach(function (c) { var k = c.parentNode.dataset.n; c.setAttribute("fill", k === ff.from.value || k === ff.to.value ? "#FFC800" : "#fff"); c.setAttribute("r", k === ff.from.value || k === ff.to.value ? 12 : 9); });
      q("#map").setAttribute("aria-label", "Map: route from " + name(ff.from.value) + " to " + name(ff.to.value) + " via " + (r.path.slice(1, -1).map(name).join(", ") || "the direct road") + ", " + r.km + " km");
    }
    ff.addEventListener("input", calc); ff.addEventListener("change", calc); calc();
  }

  /* leave-by planner (airport page) */
  var lf = q("#leave");
  if (lf) {
    function leave() {
      var t = (lf.flight.value || "14:30").split(":"), dep = +t[0] * 60 + +t[1], r = route(lf.from.value, "bagdogra"), drive = Math.round(r.hrs * 60 / 15) * 15, buffer = lf.monsoon.checked ? 60 : 30, check = 120;
      var go = dep - check - drive - buffer; while (go < 0) go += 1440;
      var f = function (m) { m = ((m % 1440) + 1440) % 1440; var h = Math.floor(m / 60), mm = m % 60; return ((h + 11) % 12 + 1) + ":" + String(mm).padStart(2, "0") + (h >= 12 ? " pm" : " am"); };
      q("#l-time").textContent = f(go);
      q("#l-steps").innerHTML = "<li><span>Leave " + name(lf.from.value) + "</span><b>" + f(go) + "</b></li><li><span>Drive, " + r.km + " km</span><b>" + hm(r.hrs) + "</b></li><li><span>" + (lf.monsoon.checked ? "Monsoon buffer" : "Traffic buffer") + "</span><b>" + buffer + " min</b></li><li><span>Reach Bagdogra</span><b>" + f(dep - check) + "</b></li><li><span>Flight departs</span><b>" + f(dep) + "</b></li>";
    }
    lf.addEventListener("input", leave); lf.addEventListener("change", leave); leave();
  }

  /* booking */
  var bf = q("#book");
  if (bf) {
    ["from", "to", "time"].forEach(function (k) { if (params.get(k)) bf[k].value = params.get(k); });
    if (params.get("car")) { var c = q('input[name="car"][value="' + params.get("car") + '"]', bf); if (c) c.checked = true; }
    if (params.get("ret")) bf.ret.checked = true;
    bf.date.min = iso(new Date()); bf.date.value = params.get("date") || iso(new Date(Date.now() + 864e5));
    function sum() {
      var pax = +bf.pax.value || 1;
      qa('input[name="car"]', bf).forEach(function (i) { i.disabled = pax > NET.cars[i.value].seats; });
      var cur = q('input[name="car"]:checked', bf); if (!cur || cur.disabled) { cur = qa('input[name="car"]:not(:disabled)', bf)[0]; if (cur) cur.checked = true; }
      if (bf.from.value === bf.to.value) { q("#b-title").textContent = "Pick two different places"; return null; }
      var r = route(bf.from.value, bf.to.value), hr = +(bf.time.value || "10:00").split(":")[0], f = fare(r.km, cur.value, bf.from.value, { night: hr >= 21 || hr < 6, ret: bf.ret.checked });
      q("#b-title").textContent = name(bf.from.value) + (bf.ret.checked ? " ⇄ " : " → ") + name(bf.to.value);
      q("#b-km").textContent = r.km + " km"; q("#b-time").textContent = "about " + hm(r.hrs); q("#b-car").textContent = NET.cars[cur.value].name; q("#b-total").textContent = money(f.total);
      return { r: r, f: f, car: NET.cars[cur.value].name };
    }
    bf.addEventListener("input", sum); bf.addEventListener("change", sum); sum();
    bf.addEventListener("submit", function (e) {
      e.preventDefault();
      var s = sum(), dd = bf.date.value ? new Date(bf.date.value + "T00:00") : null, today = new Date(); today.setHours(0, 0, 0, 0);
      q("#k-date-err").textContent = dd && dd >= today ? "" : "Pick today or a later date.";
      q("#k-name-err").textContent = bf.name.value.trim().length > 1 ? "" : "Please add your name.";
      q("#k-phone-err").textContent = /^[0-9 +-]{10,15}$/.test(bf.phone.value.trim()) ? "" : "Enter a 10-digit mobile number.";
      if (!s) return bf.to.focus();
      if (q("#k-date-err").textContent) return bf.date.focus();
      if (q("#k-name-err").textContent) return bf.name.focus();
      if (q("#k-phone-err").textContent) return bf.phone.focus();
      var box = q("#book-ok");
      q(".ref", box).textContent = "HC-" + (5200 + Math.floor(Math.random() * 700));
      q(".ok-text", box).textContent = s.car + " from " + name(bf.from.value) + " to " + name(bf.to.value) + ", " + FULL[dd.getDay()] + " " + dd.getDate() + " " + MON[dd.getMonth()] + " at " + bf.time.value + ". Fixed fare " + money(s.f.total) + ", paid to the driver. On a real site we would call to confirm within 15 minutes. This is a concept, so nothing was sent.";
      bf.hidden = true; box.hidden = false; box.focus();
    });
  }
})();
