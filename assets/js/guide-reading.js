/* Guide pages: mark the current section in "On this page" and add copy-link anchors to h2s.
   Pure progressive enhancement: without JS the page reads exactly as before. No network calls. */
(function () {
  var toc = document.querySelector(".toc");
  var prose = document.querySelector("article.prose");
  if (!prose) return;

  /* --- copy-link anchors --- */
  var toast = document.createElement("div");
  toast.className = "copy-toast"; toast.hidden = true;
  toast.setAttribute("role", "status"); toast.setAttribute("aria-live", "polite");
  document.body.appendChild(toast);
  var toastTimer;
  function say(msg) {
    toast.textContent = msg; toast.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toast.hidden = true; }, 1800);
  }
  var icon = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6.5 9.5a3 3 0 0 0 4.2 0l2.1-2.1a3 3 0 0 0-4.2-4.2l-.7.7"/><path d="M9.5 6.5a3 3 0 0 0-4.2 0L3.2 8.6a3 3 0 0 0 4.2 4.2l.7-.7"/></svg>';
  Array.prototype.forEach.call(prose.querySelectorAll("h2[id]"), function (h) {
    var a = document.createElement("a");
    a.className = "h-anchor"; a.href = "#" + h.id; a.innerHTML = icon +
      '<span class="sr-only">Copy link to section: ' + h.textContent.replace(/[<>&"]/g, "") + "</span>";
    a.addEventListener("click", function (e) {
      var url = location.href.split("#")[0] + "#" + h.id;
      if (navigator.clipboard && window.isSecureContext) {
        e.preventDefault();
        history.replaceState(null, "", "#" + h.id);
        h.scrollIntoView({ block: "start" });
        navigator.clipboard.writeText(url).then(function () { say("Link copied"); }, function () { say("Link ready in the address bar"); });
      }
    });
    h.appendChild(a);
  });

  /* --- current section in the table of contents --- */
  if (!toc) return;
  var links = Array.prototype.filter.call(toc.querySelectorAll('a[href^="#"]'), function (a) {
    return document.getElementById(a.getAttribute("href").slice(1));
  });
  if (!links.length) return;
  var byId = {};
  links.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });
  var heads = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });
  var current = null;
  function clear() {
    if (current && byId[current]) { byId[current].classList.remove("is-current"); byId[current].removeAttribute("aria-current"); }
    current = null;
  }
  function setCurrent(id) {
    if (id === current) return;
    clear(); current = id;
    var a = byId[id]; if (!a) return;
    a.classList.add("is-current"); a.setAttribute("aria-current", "location");
    /* keep the highlighted entry visible when the sticky TOC itself scrolls (desktop only) */
    if (toc.scrollHeight > toc.clientHeight + 4) {
      var top = a.offsetTop - toc.offsetTop, h = toc.clientHeight;
      if (top < toc.scrollTop || top > toc.scrollTop + h - 40) toc.scrollTop = Math.max(0, top - h / 3);
    }
  }
  var ticking = false;
  function update() {
    ticking = false;
    var line = Math.min(140, window.innerHeight * 0.3), id = null;
    for (var i = 0; i < heads.length; i++) { if (heads[i].getBoundingClientRect().top - line <= 0) id = heads[i].id; else break; }
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
      for (var j = heads.length - 1; j >= 0; j--) { if (heads[j].getBoundingClientRect().top < window.innerHeight) { id = heads[j].id; break; } }
    }
    if (!id) { clear(); return; }
    setCurrent(id);
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener("resize", update);
  window.addEventListener("hashchange", update);
  update();
})();
