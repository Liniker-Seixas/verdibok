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

  /* ---------- hero: Eva reads a receipt, the amounts fly into the ledger, the verification is chained ---------- */
  const receipts = [
    {
      supplier: "Exempelgrönt AB", sub: "Org.nr 55XXXX-XXXX · Kassa 2",
      lines: [["Tomater 3 kg", "147,00"], ["Koriander 12 st", "228,00"], ["Gul lök 10 kg", "189,00"], ["Potatis 25 kg", "412,50"], ["Citroner 40 st", "271,50"]],
      total: "1 248,00", vatLabel: "Moms 12 %", vat: "133,71", date: "2026-11-28 14:02", conf: 0.98,
      read: "Total <b>1 248,00</b> found three times. VAT 12 % adds up.",
      rule: "Groceries for the kitchen, so <b>4010 Råvaror</b>.",
      rows: [["4010", "Inköp råvaror", "1 114,29", ""], ["2641", "Ingående moms", "133,71", ""], ["1930", "Företagskonto", "", "1 248,00"]],
    },
    {
      supplier: "Exempelgrossisten AB", sub: "Org.nr 55XXXX-XXXX · Butik 1",
      lines: [["Kockkniv 21 cm", "1 450,00"], ["Skärbräda ek", "2 000,00"]],
      total: "3 450,00", vatLabel: "Moms 25 %", vat: "690,00", date: "2026-11-30 09:41", conf: 0.97,
      read: "Total <b>3 450,00</b>. VAT 25 % is 690,00, and it adds up.",
      rule: "Kitchen equipment, so <b>5410 Förbrukningsinventarier</b>.",
      rows: [["5410", "Förbrukningsinventarier", "2 760,00", ""], ["2641", "Ingående moms", "690,00", ""], ["1930", "Företagskonto", "", "3 450,00"]],
    },
    {
      supplier: "Exempeltaxi AB", sub: "Org.nr 55XXXX-XXXX · Bil 214",
      lines: [["Resa till köket", "318,00"], ["Sträcka 11,4 km", ""]],
      total: "318,00", vatLabel: "Moms 6 %", vat: "18,00", date: "2026-12-02 22:17", conf: 0.99,
      read: "A taxi: <b>318,00</b> with 6 % VAT. The numbers add up.",
      rule: "Travel for work, so <b>5800 Resekostnader</b>.",
      rows: [["5800", "Resekostnader", "300,00", ""], ["2641", "Ingående moms", "18,00", ""], ["1930", "Företagskonto", "", "318,00"]],
    },
  ];
  const SVGNS = "http://www.w3.org/2000/svg";
  const HEX = "0123456789abcdef", DIG = "0123456789";
  const stage = $("#stage"), fx = $("#fx"), tokens = $("#tokens"), rc = $("#receipt"), lrows = $("#l-rows"), status = $("#l-status");
  const confFill = $("#conf-fill"), confNum = $("#conf-num"), hashEl = $("#l-hash"), chain = $("#chain");
  const orb = $("#hero-orb"), bubble = $("#bubble");
  const TILT = "rotateY(14deg) rotateX(4deg) rotateZ(-3deg)";
  let heroVisible = true;
  new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; }).observe(stage);

  const rel = (el) => { const s = stage.getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height }; };
  const easeIO = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const say = async (html) => { bubble.classList.remove("in"); await sleep(220); bubble.innerHTML = html; bubble.classList.add("in"); };
  const setStatus = (html, done) => { status.innerHTML = html; status.classList.toggle("done", !!done); };
  const hexOf = (n) => "#" + Array.from({ length: 4 }, (_, k) => HEX[(n * 7 + k * 11 + n * k * 5) % 16]).join("") + "…";

  /* letters settle one by one out of a scramble, like a value being worked out */
  const decode = (el, final, dur = 520, set = DIG) => new Promise((done) => {
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / dur), n = Math.floor(p * final.length);
      el.textContent = final.slice(0, n) + [...final.slice(n)].map((c) => (/[\s…#,.-]/.test(c) ? c : set[(Math.random() * set.length) | 0])).join("");
      if (p < 1) requestAnimationFrame(tick); else { el.textContent = final; done(); }
    };
    requestAnimationFrame(tick);
  });

  const fillReceipt = (d) => {
    $(".r-head", rc).textContent = d.supplier;
    $(".r-sub", rc).textContent = d.sub;
    $("#r-lines").innerHTML = d.lines.map(([a, b]) => `<div class="r-row"><span>${a}</span><span>${b}</span></div>`).join("");
    $("#r-total").textContent = d.total;
    $("#r-vatlabel").textContent = d.vatLabel;
    $("#r-vat").textContent = d.vat;
    $("#r-date").textContent = d.date;
  };
  const rowHtml = ([, name]) => `<div class="l-grid l-row"><span><b class="acc">&nbsp;</b><small>${name}</small></span><span class="dr"></span><span class="cr"></span></div>`;

  /* a field is found: its outline is traced on the receipt */
  const find = (field) => $(`[data-f="${field}"]`, rc).classList.add("hit");

  /* an amount lifts off the receipt and flies along a curved trail into its ledger cell */
  const fly = (fromEl, toEl, text, dur = 820) => new Promise((done) => {
    const s = stage.getBoundingClientRect();
    fx.setAttribute("viewBox", `0 0 ${s.width} ${s.height}`);
    const a = rel(fromEl), b = rel(toEl);
    const sx = a.x + a.w * 0.82, sy = a.y + a.h / 2, tx = b.x + b.w - 26, ty = b.y + b.h / 2;
    const lift = Math.max(70, Math.abs(tx - sx) * 0.45);
    const path = document.createElementNS(SVGNS, "path");
    path.setAttribute("d", `M${sx},${sy} C${sx + (tx - sx) * 0.2},${Math.min(sy, ty) - lift} ${sx + (tx - sx) * 0.8},${ty - lift * 0.55} ${tx},${ty}`);
    path.setAttribute("class", "trail");
    fx.appendChild(path);
    const L = path.getTotalLength();
    path.style.strokeDasharray = `${L} ${L}`;
    const tok = document.createElement("span");
    tok.className = "token"; tok.textContent = text;
    tokens.appendChild(tok);
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur), e = easeIO(p), pt = path.getPointAtLength(e * L);
      tok.style.transform = `translate(${pt.x}px, ${pt.y}px) translate(-50%, -50%) scale(${1 + Math.sin(p * Math.PI) * 0.18})`;
      path.style.strokeDashoffset = String(L * (1 - e));
      if (p < 1) { requestAnimationFrame(step); return; }
      toEl.textContent = text; toEl.classList.remove("flash"); void toEl.offsetWidth; toEl.classList.add("flash");
      tok.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: "forwards" });
      path.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 900, fill: "forwards" });
      setTimeout(() => { tok.remove(); path.remove(); }, 950);
      done();
    };
    requestAnimationFrame(step);
  });

  /* the booked verification joins the hash chain, linked to the one before it */
  const chainOn = (ver, hash) => {
    $$(".hb.new", chain).forEach((b) => b.classList.remove("new"));
    const b = document.createElement("div");
    b.className = "hb new"; b.innerHTML = `<b>${ver}</b><span>${hash}</span>`;
    chain.appendChild(b);
    b.animate([{ opacity: 0, transform: "translateX(26px) scale(.9)" }, { opacity: 1, transform: "none" }], { duration: 600, easing: "cubic-bezier(.2,1.2,.4,1)" });
    while (chain.children.length > 3) {
      const old = chain.firstElementChild;
      old.remove();
    }
  };

  const reset = (d, ver) => {
    fillReceipt(d);
    lrows.innerHTML = d.rows.map(rowHtml).join("");
    $("#l-ver").textContent = ver;
    confFill.style.transform = "scaleX(0)"; confNum.textContent = "0.00";
    hashEl.textContent = "#····";
    setStatus('<span class="spinner"></span> Reading');
    tokens.innerHTML = ""; fx.innerHTML = "";
    $$(".hit", rc).forEach((e) => e.classList.remove("hit"));
  };

  const showFinal = (d) => {
    reset(d, "A-142");
    $$(".l-row", lrows).forEach((r, k) => {
      r.classList.add("in");
      $(".acc", r).textContent = d.rows[k][0]; $(".dr", r).textContent = d.rows[k][2]; $(".cr", r).textContent = d.rows[k][3];
    });
    ["supplier", "total", "vat", "date"].forEach((f) => $(`[data-f="${f}"]`, rc).classList.add("hit"));
    confFill.style.transform = `scaleX(${d.conf})`; confNum.textContent = d.conf.toFixed(2);
    hashEl.textContent = "#9f3a…";
    setStatus(check + " Booked automatically", true);
    chainOn("A-142", "#9f3a…");
    orb.classList.remove("busy");
    bubble.innerHTML = "Booked as <b>A-142</b>, locked and chained to the one before."; bubble.classList.add("in");
  };

  const heroLoop = async () => {
    for (let i = 0; ; i++) {
      while (!heroVisible || document.hidden) await sleep(400);
      const d = receipts[i % receipts.length], ver = "A-" + (142 + i), hash = i < 1 ? "#9f3a…" : hexOf(i + 3);
      reset(d, ver);
      orb.classList.add("busy");

      /* it arrives */
      rc.animate([
        { opacity: 0, transform: "translate(-40px, -70px) rotateY(26deg) rotateX(14deg) rotateZ(-16deg)" },
        { opacity: 1, transform: TILT },
      ], { duration: 950, easing: "cubic-bezier(.18,1.3,.4,1)", fill: "forwards" });
      say(i === 0 ? "A new receipt. Reading it on this machine." : "Next one. Reading it on this machine.");
      await sleep(650);

      /* it is read */
      const beam = $(".scanbeam", rc);
      beam.classList.remove("go"); void beam.offsetWidth; beam.classList.add("go");
      await sleep(420); find("supplier");
      await sleep(380); find("total");
      await sleep(340); find("vat");
      await sleep(300); find("date");
      await sleep(260);
      say(d.read);
      setStatus('<span class="spinner"></span> Applying rules');
      await sleep(1100);

      /* rules decide; the amounts fly into the ledger */
      say(d.rule);
      const rows = $$(".l-row", lrows), total = $('[data-f="total"]', rc), vat = $('[data-f="vat"]', rc);
      const plan = [[total, ".dr"], [vat, ".dr"], [total, ".cr"]];
      for (let k = 0; k < rows.length; k++) {
        rows[k].classList.add("in");
        decode($(".acc", rows[k]), d.rows[k][0], 420);
        await sleep(260);
        await fly(plan[k][0], $(plan[k][1], rows[k]), d.rows[k][2] || d.rows[k][3]);
        await sleep(90);
      }

      /* confident, so it is booked, locked and chained */
      confFill.style.transform = `scaleX(${d.conf})`;
      const t0 = performance.now();
      const tick = (now) => { const p = Math.min(1, (now - t0) / 900); confNum.textContent = (d.conf * easeIO(p)).toFixed(2); if (p < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
      await decode(hashEl, hash, 800, HEX);
      setStatus(check + " Booked automatically", true);
      status.animate([{ transform: "scale(.8)" }, { transform: "scale(1.08)" }, { transform: "scale(1)" }], { duration: 480, easing: "cubic-bezier(.2,.8,.2,1)" });
      chainOn(ver, hash);
      orb.classList.remove("busy");
      say(`Booked as <b>${ver}</b>, locked and chained to the one before.`);
      await sleep(3000);

      /* make way for the next */
      rc.animate([{ opacity: 1, transform: TILT }, { opacity: 0, transform: "translate(-30px, 50px) rotateY(14deg) rotateX(4deg) rotateZ(4deg)" }],
        { duration: 600, easing: "cubic-bezier(.6,0,.8,.4)", fill: "forwards" });
      $$(".l-row", lrows).forEach((r) => r.classList.remove("in"));
      await sleep(650);
    }
  };

  /* depth: the layers drift a little with the pointer */
  const hero = $(".hero");
  if (!reduce && matchMedia("(pointer: fine)").matches) {
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      stage.style.setProperty("--px", ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3));
      stage.style.setProperty("--py", ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3));
    });
    hero.addEventListener("pointerleave", () => { stage.style.setProperty("--px", 0); stage.style.setProperty("--py", 0); });
  }

  if (reduce) showFinal(receipts[0]); else heroLoop();

  /* ---------- headings rise out of a mask, word by word ---------- */
  const splitWords = (el) => {
    let wi = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.nodeValue.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const w = document.createElement("span"), inner = document.createElement("span");
            w.className = "w"; inner.textContent = part; inner.style.setProperty("--wi", wi++);
            w.appendChild(inner); frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== "BR") walk(n);
      });
    };
    walk(el);
  };
  $$("[data-split]").forEach(splitWords);
  const h1 = $("h1.split");
  if (h1) { h1.style.setProperty("--wd", "120ms"); setTimeout(() => h1.classList.add("in-view"), 80); }
  $$("h2.split").forEach((el) => io.observe(el));
  $$("[data-stagger]").forEach((g) => [...g.children].forEach((c, k) => c.style.setProperty("--i", k % 3)));

  /* ---------- the real app: the step in the middle of the screen picks the screen ---------- */
  const tour = $("#tour");
  const desktop = matchMedia("(min-width: 1021px)");
  const frame = $("#frame");
  if (tour) {
    const tsteps = $$(".tstep", tour), screens = $$(".screen", tour), pins = $$(".pin", tour), dots = $$(".tour-dots i", tour);
    const box = $(".screens", tour), phone = $("#phone-shot");
    let cur = -1;
    const show = (n) => {
      if (n === cur) return;
      const back = cur !== -1 && n < cur;
      const next = screens.find((s) => +s.dataset.i === n);
      /* the new screen wipes in from below when moving on, from above when going back */
      next.style.transition = "none";
      box.classList.toggle("back", back);
      void next.offsetWidth;
      next.style.transition = "";
      screens.forEach((s) => {
        const i = +s.dataset.i;
        if (i === n) { s.classList.remove("leaving"); s.classList.add("on"); }
        else if (i === cur) { s.classList.remove("on"); s.classList.add("leaving"); setTimeout(() => s.classList.remove("leaving"), 950); }
        else s.classList.remove("on", "leaving");
      });
      pins.forEach((p) => p.classList.toggle("on", +p.dataset.i === n));
      dots.forEach((d, i) => d.classList.toggle("on", i === n));
      tsteps.forEach((t) => { const i = +t.dataset.i; t.classList.toggle("active", i === n); t.classList.toggle("past", i < n); });
      if (phone) phone.classList.toggle("on", n === 0);
      cur = n;
    };
    show(0);
    const stepIo = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting && desktop.matches) show(+en.target.dataset.i); });
    }, { rootMargin: "-46% 0px -46% 0px" });
    tsteps.forEach((t) => stepIo.observe(t));
    /* on a phone each step's screen rises into its frame when it is reached */
    const seenIo = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("seen"); seenIo.unobserve(en.target); }
    }), { threshold: 0.15 });
    tsteps.forEach((t) => seenIo.observe(t));
  }

  /* ---------- scroll-linked: the frame settles as it arrives, the invoice e-mail scrolls inside the phone ---------- */
  const inv = $("#invoices"), mail = $("#inv-mail"), device = $(".device"), devScreen = $(".device-screen");
  const clamp = (v) => Math.min(1, Math.max(0, v));
  let ticking = false;
  const onFrame = () => {
    ticking = false;
    const vh = innerHeight;
    if (frame && desktop.matches) {
      const r = tour.getBoundingClientRect();
      frame.style.setProperty("--tilt", clamp((r.top - vh * 0.12) / (vh * 0.75)).toFixed(3));
    }
    if (inv && mail && device) {
      const r = inv.getBoundingClientRect();
      const p = clamp((vh - r.top) / (r.height + vh));
      const max = Math.max(0, mail.clientHeight - devScreen.clientHeight);
      device.style.setProperty("--scroll", (clamp((p - 0.22) / 0.52) * max).toFixed(1));
      device.style.setProperty("--turn", ((0.5 - p) * 1.1).toFixed(3));
    }
  };
  if (!reduce) {
    window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onFrame); } }, { passive: true });
    window.addEventListener("resize", onFrame);
    if (mail) mail.addEventListener("load", onFrame);
    onFrame();
  }

  /* ---------- figures count up when they are seen ---------- */
  const countIo = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (!en.isIntersecting) return;
    countIo.unobserve(en.target);
    const el = en.target, to = +el.dataset.count;
    if (reduce || !to) return;
    const t0 = performance.now();
    const tick = (now) => { const p = Math.min(1, (now - t0) / 1400); el.textContent = String(Math.round(to * easeIO(p))); if (p < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }), { threshold: 0.6 });
  $$("[data-count]").forEach((el) => countIo.observe(el));
})();
