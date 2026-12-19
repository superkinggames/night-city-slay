// Night City Slay - Topbar & Drawer Controls (src/ui_controls.js)
(function () {
  function refitAll() {
    if (!window.fitArt) return;
    window.fitArt("header-outer", "header-inner");
    window.fitArt("enemy-outer", "enemy-inner");
    window.fitArt("v-outer", "v-inner");
  }

  document.getElementById("btnView").onclick = () => {
    const p7 = document.getElementById("shell").classList.toggle("pixel7");
    document.getElementById("btnView").textContent = p7 ? "PIXEL 7" : "FULL";
    setTimeout(refitAll, 40);
  };

  document.getElementById("btnCrt").onclick = () => {
    const on = document.body.classList.toggle("crt");
    document.getElementById("btnCrt").textContent = "CRT:" + (on ? "ON" : "OFF");
  };

  document.getElementById("btnDeck").onclick = () => {
    const st = window.state;
    if (!st) return;
    document.getElementById("deck-cnt").textContent = st.deck.length;
    document.getElementById("deck-grid").innerHTML = st.deck.map(c =>
      '<div class="card ' + c.type + '"><div class="card-hdr"><span>' + c.name + '</span><span class="ram-tag">' + c.cost + 'R</span></div><div style="font-size:9px;color:var(--muted);">' + c.desc + '</div></div>'
    ).join("");
    document.getElementById("drawer-deck").classList.add("open");
  };

  document.getElementById("btnCloseDeck").onclick = () => {
    document.getElementById("drawer-deck").classList.remove("open");
  };

  document.getElementById("btnGlitch").onclick = () => {
    if (window.toggleGlitch) window.toggleGlitch();
  };

  document.getElementById("btnReset").onclick = () => {
    window.state = makeState("Corpo");
    if (window.renderApp) window.renderApp();
  };

  window.addEventListener("resize", refitAll);
})();
