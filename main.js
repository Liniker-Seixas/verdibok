(() => {
  "use strict";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  document.documentElement.classList.add("js");
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const check = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* ---------- nav: blur once scrolled, light over paper sections ---------- */
  const nav = $("#nav");
  const sections = $$("main > section");
  const onScroll = () => {
    nav.classList.toggle("scrolled", window.scrollY > 20);
    const probe = 36;
    const current = sections.find((s) => { const r = s.getBoundingClientRect(); return r.top <= probe && r.bottom > probe; });
    nav.classList.toggle("on-paper", !!current && !current.classList.contains("dark"));
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- start each card's own small animation when it is seen ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add("in-view");
      io.unobserve(en.target);
    });
  }, { threshold: 0.25 });
  $$(".io").forEach((el) => io.observe(el));

  /* ---------- hero: a receipt is read and booked ---------- */
  const receipts = [
    {
      supplier: "Exempelgrönt AB", sub: "Org.nr 55XXXX-XXXX · Kassa 2",
      lines: [["Tomater 3 kg", "147,00"], ["Koriander 12 st", "228,00"], ["Gul lök 10 kg", "189,00"], ["Potatis 25 kg", "412,50"], ["Citroner 40 st", "271,50"]],
      total: "1 248,00", vatLabel: "Moms 12 %", vat: "133,71", date: "2026-11-28 14:02",
      ver: "A-142", hash: "#9f3a…", conf: 0.98,
      rows: [["4010", "Inköp råvaror", "1 114,29", ""], ["2641", "Ingående moms", "133,71", ""], ["1930", "Företagskonto", "", "1 248,00"]],
    },
    {
      supplier: "Exempelgrossisten AB", sub: "Org.nr 55XXXX-XXXX · Butik 1",
      lines: [["Kockkniv 21 cm", "1 450,00"], ["Skärbräda ek", "2 000,00"]],
      total: "3 450,00", vatLabel: "Moms 25 %", vat: "690,00", date: "2026-11-30 09:41",
      ver: "A-143", hash: "#c27e…", conf: 0.97,
      rows: [["5410", "Förbrukningsinventarier", "2 760,00", ""], ["2641", "Ingående moms", "690,00", ""], ["1930", "Företagskonto", "", "3 450,00"]],
    },
    {
      supplier: "Exempeltaxi AB", sub: "Org.nr 55XXXX-XXXX · Bil 214",
      lines: [["Resa till köket", "318,00"], ["Sträcka 11,4 km", ""]],
      total: "318,00", vatLabel: "Moms 6 %", vat: "18,00", date: "2026-12-02 22:17",
      ver: "A-144", hash: "#5b10…", conf: 0.99,
      rows: [["5800", "Resekostnader", "300,00", ""], ["2641", "Ingående moms", "18,00", ""], ["1930", "Företagskonto", "", "318,00"]],
    },
  ];
  const stage = $(".hero-stage");
  const rc = $("#receipt"), chips = $("#chips"), lrows = $("#l-rows"), status = $("#l-status");
  const confFill = $("#conf-fill"), confNum = $("#conf-num");
  let heroVisible = true;
  new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; }).observe(stage);

  const fillReceipt = (d) => {
    $(".r-head", rc).textContent = d.supplier;
    $(".r-sub", rc).textContent = d.sub;
    $("#r-lines").innerHTML = d.lines.map(([a, b]) => `<div class="r-row"><span>${a}</span><span>${b}</span></div>`).join("");
    $("#r-total").textContent = d.total;
    $("#r-vatlabel").textContent = d.vatLabel;
    $("#r-vat").textContent = d.vat;
    $("#r-date").textContent = d.date;
    $("#l-ver").textContent = d.ver;
  };
  const rowHtml = ([acc, name, dr, cr]) => `<div class="l-grid l-row"><span>${acc}<small>${name}</small></span><span>${dr}</span><span>${cr}</span></div>`;
  const setStatus = (html, done) => { status.innerHTML = html; status.classList.toggle("done", !!done); };

  const flyChip = (field, label) => {
    const el = $(`[data-f="${field}"]`, rc);
    el.classList.add("hit");
    const s = stage.getBoundingClientRect(), a = el.getBoundingClientRect(), b = $("#ledger").getBoundingClientRect();
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.textContent = label;
    chip.style.left = a.left - s.left + a.width * 0.35 + "px";
    chip.style.top = a.top - s.top - 4 + "px";
    chips.appendChild(chip);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const dx = b.left - a.left + 30 - a.width * 0.35, dy = b.top - a.top + 20;
      chip.style.transform = `translate(${dx}px, ${dy}px) scale(.85)`;
      chip.style.opacity = "0";
    }));
    setTimeout(() => chip.remove(), 1200);
  };

  const showFinal = (d) => {
    fillReceipt(d);
    lrows.innerHTML = d.rows.map(rowHtml).join("");
    $$(".l-row", lrows).forEach((r) => r.classList.add("in"));
    confFill.style.width = d.conf * 100 + "%";
    confNum.textContent = d.conf.toFixed(2);
    $("#l-hash").textContent = d.hash;
    setStatus(check + " Booked", true);
  };

  const heroLoop = async () => {
    let i = 0;
    for (;;) {
      while (!heroVisible || document.hidden) await sleep(400);
      const d = receipts[i % receipts.length];
      fillReceipt(d);
      lrows.innerHTML = "";
      confFill.style.width = "0";
      confNum.textContent = "0.00";
      setStatus('<span class="spinner"></span> Reading');
      rc.classList.remove("out");
      await sleep(500);
      const beam = $(".scanbeam", rc);
      beam.classList.remove("go"); void beam.offsetWidth; beam.classList.add("go");
      await sleep(250); flyChip("supplier", "Supplier " + d.supplier.split(" ")[0]);
      await sleep(350); flyChip("total", "Total " + d.total);
      await sleep(300); flyChip("vat", d.vatLabel.replace("Moms", "VAT"));
      await sleep(300); flyChip("date", "Date " + d.date.slice(0, 10));
      await sleep(700);
      setStatus('<span class="spinner"></span> Applying rules');
      for (const r of d.rows) {
        lrows.insertAdjacentHTML("beforeend", rowHtml(r));
        const el = lrows.lastElementChild;
        await sleep(30); el.classList.add("in");
        await sleep(320);
      }
      confFill.style.width = d.conf * 100 + "%";
      const t0 = performance.now();
      const tick = (now) => { const p = Math.min(1, (now - t0) / 900); confNum.textContent = (d.conf * p).toFixed(2); if (p < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
      await sleep(900);
      $("#l-hash").textContent = d.hash;
      setStatus(check + " Booked automatically", true);
      await sleep(2600);
      $$(".hit", rc).forEach((e) => e.classList.remove("hit"));
      rc.classList.add("out");
      await sleep(700);
      i++;
    }
  };
  if (reduce) showFinal(receipts[0]); else heroLoop();

  /* ---------- autopilot story: the step in the middle of the screen drives the stage ---------- */
  const steps = $$(".step"), panels = $$(".panel");
  const activate = (n) => {
    steps.forEach((s) => s.classList.toggle("active", s.dataset.step === String(n)));
    panels.forEach((p) => p.classList.toggle("show", p.dataset.panel === String(n)));
  };
  activate(0);
  const stepIo = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) activate(en.target.dataset.step); });
  }, { rootMargin: window.matchMedia("(max-width: 1020px)").matches ? "-68% 0px -28% 0px" : "-45% 0px -45% 0px" });
  steps.forEach((s) => stepIo.observe(s));

  /* ---------- Eva conversation ---------- */
  const body = $("#chat-body"), input = $("#chat-typing"), inputBox = $(".chat-input");
  const placeholder = input.textContent;
  const script = [
    { me: "How much VAT do we owe for Q3?" },
    { work: ["vat_report · period 2026-Q3", "cross-check · ledger vs boxes", "deadlines · next filing"] },
    { eva: "You owe <b>18 420 kr</b> for Q3 (box 49): 46 050 kr output VAT minus 27 630 kr input VAT, checked twice against the ledger. It is due on <b>12 November</b>. Shall I prepare the eSKD file?" },
    { me: "Ja tack. Och hur mycket kan vi dela ut i år?" },
    { work: ["vat_eskd · 2026-Q3", "dividend_capacity · ABL 17:3", "tax_projection · year end"] },
    { eva: "Klart, eSKD-filen ligger under Moms. Utdelningsutrymmet är <b>212 000 kr</b> enligt ABL 17:3, efter skatt och periodiseringsfond. Vill du se hur mycket som ryms inom 3:12-reglerna?" },
  ];
  const add = (cls, html) => { const d = document.createElement("div"); d.className = cls; d.innerHTML = html; body.appendChild(d); while (body.children.length > 7) body.firstElementChild.remove(); return d; };
  const typeInto = async (text) => {
    inputBox.classList.add("typing");
    input.textContent = "";
    for (const ch of text) { input.textContent += ch; await sleep(28 + Math.random() * 40); }
    await sleep(350);
    input.textContent = placeholder;
    inputBox.classList.remove("typing");
  };
  const runChat = async () => {
    for (;;) {
      body.innerHTML = "";
      for (const step of script) {
        if (step.me) { await typeInto(step.me); add("msg me", step.me); await sleep(500); }
        if (step.work) {
          const w = add("work", step.work.map((t) => `<div><span class="spinner"></span>${t}</div>`).join(""));
          for (const row of $$("div", w)) { row.classList.add("in"); await sleep(650); row.querySelector(".spinner").outerHTML = check; }
          await sleep(300);
        }
        if (step.eva) { const t = add("msg eva dots", "<i></i><i></i><i></i>"); await sleep(900); t.className = "msg eva"; t.innerHTML = step.eva; await sleep(2600); }
      }
      await sleep(5000);
    }
  };
  const chatStatic = () => {
    script.forEach((s) => {
      if (s.me) add("msg me", s.me);
      if (s.work) add("work", s.work.map((t) => `<div class="in">${check}${t}</div>`).join(""));
      if (s.eva) add("msg eva", s.eva);
    });
  };
  if (reduce) chatStatic();
  else {
    const chatIo = new IntersectionObserver(([e]) => { if (e.isIntersecting) { runChat(); chatIo.disconnect(); } }, { threshold: 0.35 });
    chatIo.observe($("#chat"));
  }

  /* ---------- AI orbit ---------- */
  const rings = [{ el: $(".r1"), speed: 0.00016 }, { el: $(".r2"), speed: -0.00011 }];
  rings.forEach((r) => { r.spans = $$("span", r.el); });
  const place = (now) => {
    rings.forEach(({ el, spans, speed }) => {
      const R = el.clientWidth / 2;
      spans.forEach((sp, k) => {
        const a = (k / spans.length) * Math.PI * 2 + (reduce ? 0 : now * speed) - Math.PI / 2 + (speed < 0 ? 0.6 : 0);
        sp.style.transform = `translate(-50%, -50%) translate(${Math.cos(a) * R}px, ${Math.sin(a) * R}px)`;
      });
    });
    if (!reduce) requestAnimationFrame(place);
  };
  requestAnimationFrame(place);
  if (reduce) window.addEventListener("resize", () => place(0));
})();
