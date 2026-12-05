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

  /* a field is found: its outline is traced on the receipt, with a short note beside it */
  const find = (field, note) => {
    const el = $(`[data-f="${field}"]`, rc);
    el.classList.add("hit");
    if (!note) return;
    const r = rel(el), t = document.createElement("span");
    t.className = "tag"; t.textContent = note;
    t.style.left = r.x + r.w + 10 + "px"; t.style.top = r.y + r.h / 2 + "px";
    tokens.appendChild(t);
    requestAnimationFrame(() => t.classList.add("in"));
  };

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

  /* the inbox: the next file moves up to be read, and another arrives at the back of the line */
  const queue = $("#queue"), files = [["t-img", "JPG", "kvitto_1203.jpg"], ["t-pdf", "PDF", "faktura_1002.pdf"], ["t-eml", "EML", "Order confirmation.eml"],
    ["t-img", "HEIC", "IMG_4502.heic"], ["t-pdf", "PDF", "kvitto_parkering.pdf"]];
  let nextFile = 0;
  const nextInQueue = () => {
    const first = $(".q", queue);
    if (!first) return;
    first.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-26px) scale(.94)" }], { duration: 420, easing: "cubic-bezier(.6,0,.2,1)", fill: "forwards" })
      .finished.then(() => {
        first.remove();
        const [cls, type, name] = files[nextFile++ % files.length];
        const q = document.createElement("div");
        q.className = "q"; q.innerHTML = `<b class="${cls}">${type}</b>${name}`;
        queue.appendChild(q);
        $$(".q", queue).forEach((el) => el.animate([{ transform: "translateY(40px)" }, { transform: "none" }], { duration: 480, easing: "cubic-bezier(.2,.8,.2,1)" }));
        q.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 480, easing: "ease-out" });
      });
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
      if (i > 0) nextInQueue();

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
      await sleep(380); find("total", "found 3 times");
      await sleep(340); find("vat", "adds up");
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
      $$(".tag", tokens).forEach((t) => t.classList.remove("in"));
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
  const chatOrb = $("#chat-orb");
  const runChat = async () => {
    for (;;) {
      body.innerHTML = "";
      for (const step of script) {
        if (step.me) { await typeInto(step.me); add("msg me", step.me); await sleep(500); }
        if (step.work) {
          chatOrb.classList.add("busy");
          const w = add("work", step.work.map((t) => `<div><span class="spinner"></span>${t}</div>`).join(""));
          for (const row of $$("div", w)) { row.classList.add("in"); await sleep(650); row.querySelector(".spinner").outerHTML = check; }
          await sleep(300);
        }
        if (step.eva) { chatOrb.classList.add("busy"); const t = add("msg eva dots", "<i></i><i></i><i></i>"); await sleep(900); t.className = "msg eva"; t.innerHTML = step.eva; chatOrb.classList.remove("busy"); await sleep(2600); }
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
