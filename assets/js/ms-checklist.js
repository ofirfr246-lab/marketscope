/* Dashboard "Get started" checklist + empty-state actions.
   Every tick reflects something the account or this browser has really done:
   - account created: you are signed in
   - first report: your reports count from Supabase (sent by auth.js as "ms:reports")
   - example report / methodology: you opened those pages from here (remembered in this browser)
   - desk tour: the tour's own "ms_tour_v1" flag
   Hidden for accounts that already have 3+ reports, once everything is done, or after "Hide checklist".
   Nothing here is sample data. */
(function () {
  var KEY = "ms_checklist_v1", TOUR_KEY = "ms_tour_v1";
  var reports = null, shown = false;

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function save(st) { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } }
  function tourDone() { try { return localStorage.getItem(TOUR_KEY) === "done"; } catch (e) { return false; } }

  function focusReport() {
    var tab = document.querySelector('[data-report-tab="link"]');
    if (tab && !tab.classList.contains("active")) tab.click();
    var input = document.getElementById("ir-url");
    if (!input) return;
    input.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    setTimeout(function () { try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } }, 250);
  }

  function steps(st) {
    return [
      { id: "account", t: "Create your account", d: "Done — you’re signed in.", done: true },
      { id: "report", t: "Run your first report", d: "Paste a product link or describe a product. 1 credit.", done: reports > 0, btn: "Start" },
      { id: "demo", t: "Open a real example report", d: "Magnetic phone mount, US — built from live Google data.", done: !!st.demo, href: "demo.html", cta: "Open" },
      { id: "method", t: "See how scores are calculated", d: "What Demand, Competition and Saturation mean.", done: !!st.method, href: "methodology.html", cta: "Read" },
      { id: "tour", t: "Take the 1-minute desk tour", d: "Where reports, Josy and billing live.", done: tourDone(), btn: "Start tour" }
    ];
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function render() {
    var card = document.querySelector("[data-getting-started]");
    if (!card || reports == null) return;
    var st = load(), list = steps(st);
    var n = list.filter(function (s) { return s.done; }).length;
    if (st.hidden || reports >= 3 || n === list.length) { card.hidden = true; return; }
    card.hidden = false;
    shown = true;
    card.querySelector("[data-gs-count]").textContent = n + " of " + list.length + " done";
    var bar = card.querySelector("[data-gs-bar]");
    bar.setAttribute("aria-valuenow", String(n));
    bar.setAttribute("aria-valuemax", String(list.length));
    bar.firstElementChild.style.width = Math.round(n / list.length * 100) + "%";
    card.querySelector("[data-gs-list]").innerHTML = list.map(function (s) {
      var action = s.done ? "" : s.href
        ? '<a class="btn btn-sm btn-ghost" href="' + s.href + '" data-gs-mark="' + s.id + '">' + esc(s.cta) + "</a>"
        : '<button type="button" class="btn btn-sm ' + (s.id === "report" ? "btn-amber" : "btn-ghost") + '" data-gs-do="' + s.id + '">' + esc(s.btn) + "</button>";
      return '<li class="gs-item' + (s.done ? " done" : "") + '">' +
        '<span class="gs-tick" aria-hidden="true">' + (s.done ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : "") + "</span>" +
        '<span class="gs-txt"><b>' + esc(s.t) + '</b><span class="sr">' + (s.done ? " (done)" : " (to do)") + "</span><small>" + esc(s.d) + "</small></span>" +
        action + "</li>";
    }).join("");
  }

  function watchTour() {
    var t = 0, iv = setInterval(function () { if (tourDone() || ++t > 240) { clearInterval(iv); render(); } }, 500);
  }

  document.addEventListener("click", function (e) {
    var el = e.target.closest && e.target.closest("[data-focus-report],[data-gs-do],[data-gs-mark],[data-gs-hide]");
    if (!el) return;
    if (el.hasAttribute("data-focus-report")) { focusReport(); return; }
    if (el.hasAttribute("data-gs-hide")) { var st = load(); st.hidden = true; save(st); render(); return; }
    if (el.hasAttribute("data-gs-mark")) { var s2 = load(); s2[el.getAttribute("data-gs-mark")] = true; save(s2); return; }
    var what = el.getAttribute("data-gs-do");
    if (what === "report") focusReport();
    if (what === "tour" && window.MSTour && window.MSTour.start) { window.MSTour.start(); watchTour(); }
  });

  /* Deep link: dashboard.html#new-report (used by empty states on other pages) opens the
     report form once the desk has loaded, then drops the hash so a reload doesn't re-scroll. */
  var deepLinked = false;
  function maybeDeepLink() {
    if (deepLinked || location.hash !== "#new-report") return;
    var shell = document.querySelector("[data-dash-shell]");
    if (!shell || shell.hidden) return;
    deepLinked = true;
    focusReport();
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* ignore */ }
  }
  window.addEventListener("hashchange", function () { deepLinked = false; maybeDeepLink(); });

  document.addEventListener("ms:reports", function (e) {
    setTimeout(maybeDeepLink, 0);
    var d = e.detail || {};
    if (d.error) return; /* don't guess progress if reports failed to load */
    reports = typeof d.count === "number" ? d.count : 0;
    render();
  });
  /* Coming back from demo/methodology in another tab, or after the tour */
  window.addEventListener("focus", function () { if (shown) render(); });
})();
