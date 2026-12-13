/* 신박템 연구소 링크 페이지 — 번호·이름 찾기, #101·?n=101 바로 열기, 분류 거르기.
   목록은 생성기가 HTML 에 미리 그려 둔다. 여기선 그 DOM 의 data-* 를 읽고, 새 글은 textContent 로만 넣는다. */
(function () {
  "use strict";
  var d = document;
  var q = d.getElementById("q");
  if (!q) return;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var stage = d.querySelector(".stage");
  var result = d.querySelector(".result");
  var finder = d.querySelector(".finder");
  var clearBtn = d.querySelector(".field-x");
  var modeBtn = d.querySelector(".field-mode");
  var tCard = d.getElementById("t-result");
  var tMiss = d.getElementById("t-miss");
  var arrow = d.querySelector(".row .i");
  var LINK = /^https:\/\/link\.coupang\.com\/a\/[A-Za-z0-9]{4,20}$/;
  var REEL = /^https:\/\/www\.instagram\.com\/(reel|p)\/[A-Za-z0-9_-]+\/?$/;
  var COVER = /^covers\/[1-9]\d{2,5}(_sm)?\.webp$/;
  var isNumeric = true;

  var items = Array.prototype.map.call(d.querySelectorAll(".bottle"), function (li) {
    var s = li.dataset;
    return { no: s.no, name: s.name || "", blurb: s.blurb || "", cat: s.cat || "", cover: s.cover || "",
             link: s.link || "", reel: s.reel || "", ended: s.status === "ended", el: li };
  });
  var byNo = {};
  items.forEach(function (it) {
    byNo[it.no] = it;
    /* JS 가 있으면 id 를 떼어 둔다 — #101 이 브라우저의 자동 스크롤(목록 한가운데로 점프) 대신 찾기 결과로 열리게.
       JS 가 없으면 id 가 그대로라 #101 이 그 카드로 바로 간다. */
    it.el.removeAttribute("id");
  });
  var latest = items.length ? items[0].no : null;

  function norm(s) { return String(s || "").toLowerCase().replace(/\s+/g, ""); }
  function el(tag, cls, text) {
    var x = d.createElement(tag);
    if (cls) x.className = cls;
    if (text != null) x.textContent = text;
    return x;
  }

  /* 찾기 규칙: 숫자면 번호(일치 → 그 상품, 두 자리 이하면 안내와 앞자리 맞는 목록), 글자면 이름·소개·분류 부분 일치 */
  function search(raw) {
    var s = String(raw || "").trim();
    if (!s) return { kind: "empty" };
    var digits = s.replace(/^(no\.?|#)\s*/i, "").replace(/\s*번$/, "");
    if (/^\d+\s*\/\s*\d+$/.test(digits)) return { kind: "sequence" };
    if (/^\d+$/.test(digits)) {
      var key = String(parseInt(digits, 10));
      if (byNo[key]) return { kind: "hit", item: byNo[key] };
      var pre = items.filter(function (it) { return it.no.indexOf(digits) === 0; });
      if (pre.length && digits.length < 3) return { kind: "list", list: pre, label: "쇼츠는 고정 댓글의 상품 번호를 입력하세요 · " + digits + "로 시작하는 상품" };
      return { kind: "miss", no: digits };
    }
    var n = norm(s);
    var list = items.filter(function (it) { return norm(it.name + " " + it.blurb + " " + it.cat).indexOf(n) >= 0; });
    if (list.length === 1) return { kind: "hit", item: list[0] };
    if (list.length) return { kind: "list", list: list, label: "‘" + s + "’ 찾은 상품 " + list.length + "개" };
    return { kind: "miss", text: s };
  }

  function odometer(target, num) {
    target.textContent = "";
    target.setAttribute("aria-hidden", "true");
    var strips = [];
    String(num).split("").forEach(function (ch) {
      var box = el("span", "odo-d");
      var strip = el("span", "odo-s");
      for (var i = 0; i <= 9; i++) strip.appendChild(el("span", null, String(i)));
      box.appendChild(strip);
      target.appendChild(box);
      var probe = el("span", null, ch);           /* 자리 폭 = 그 숫자 폭(비례 숫자라 1 옆이 벌어지지 않게) */
      target.appendChild(probe);
      var w = probe.getBoundingClientRect().width;
      target.removeChild(probe);
      if (w) box.style.width = w + "px";
      strips.push([strip, +ch]);
    });
    target.classList.add("odo");
    if (reduce) {
      strips.forEach(function (p) { p[0].style.transform = "translateY(" + -p[1] + "em)"; });
      return;
    }
    strips.forEach(function (p, i) {
      p[0].style.transform = "translateY(" + -((p[1] + 5) % 10) + "em)";
      p[0].style.transitionDelay = (i * 70) + "ms";
    });
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        strips.forEach(function (p) { p[0].style.transform = "translateY(" + -p[1] + "em)"; });
      });
    });
  }

  function row(it) {
    var li = el("li");
    var a = el("a", "row");
    a.href = "#" + it.no;
    a.dataset.no = it.no;
    var sm = it.cover.replace(/\.webp$/, "_sm.webp");
    if (COVER.test(sm)) {
      var im = el("img", "row-img");
      im.src = sm;
      im.alt = "";
      im.width = 320;
      im.height = 400;
      a.appendChild(im);
    }
    var t = el("span", "tag");
    t.appendChild(el("span", "tag-k", "No."));
    t.appendChild(el("span", "tag-n", it.no));
    a.appendChild(t);
    a.appendChild(el("span", "row-name", it.name));
    if (arrow) a.appendChild(arrow.cloneNode(true));
    li.appendChild(a);
    return li;
  }

  function rows(label, list) {
    var box = el("div", "list");
    box.appendChild(el("h2", "list-h", label));
    var ol = el("ol", "rows");
    list.forEach(function (it) { ol.appendChild(row(it)); });
    box.appendChild(ol);
    return box;
  }

  function card(it, lit) {
    var c = tCard.content.firstElementChild.cloneNode(true);
    var img = el("img");
    if (COVER.test(it.cover)) img.src = it.cover;
    img.alt = it.name + " 릴스 표지";
    img.width = 600;
    img.height = 750;
    img.decoding = "async";
    c.querySelector(".card-cover").appendChild(img);
    var n = c.querySelector(".tag-n");
    odometer(n, it.no);
    var sr = el("span", "sr", it.no + "번");
    n.parentNode.insertBefore(sr, n);
    c.querySelector(".card-name").textContent = it.name;
    var blurb = c.querySelector(".card-blurb");
    if (it.blurb) blurb.textContent = it.blurb; else blurb.remove();
    c.querySelector(".card-cat").textContent = it.cat + (it.ended ? " · 판매 종료" : "");
    var go = c.querySelector(".btn-go");
    var off = c.querySelector(".btn-off");
    if (it.ended || !LINK.test(it.link)) { go.remove(); off.hidden = false; c.classList.add("is-ended"); }
    else { go.href = it.link; off.remove(); track(go, "coupang-" + it.no, it.no + "번 " + it.name); }
    var reel = c.querySelector(".btn-sub");
    if (REEL.test(it.reel)) { reel.href = it.reel; track(reel, "reel-" + it.no, it.no + "번 " + it.name); } else reel.remove();
    if (lit && !reduce) c.classList.add("is-lit");
    return c;
  }

  /* 방문·클릭 카운터(ADR-0007) — 생성기(render.py)와 같은 이름: coupang-<번호> · reel-<번호>. 화면엔 아무것도 안 그린다. */
  function track(a, name, title) {
    a.setAttribute("data-goatcounter-click", name);
    a.setAttribute("data-goatcounter-title", title);
  }

  function bindCounter() {
    var gc = window.goatcounter;
    if (gc && !gc.no_events && typeof gc.bind_events === "function") gc.bind_events();   /* 아직 안 왔으면 count.js 가 올 때 스스로 묶는다 */
  }

  function miss(head, sub) {
    var m = tMiss.content.firstElementChild.cloneNode(true);
    m.querySelector(".miss-h").textContent = head;
    m.querySelector(".miss-sub").textContent = sub;
    return m;
  }

  function show(state, lit) {
    result.textContent = "";
    stage.classList.remove("is-hit", "is-miss");
    clearBtn.hidden = !q.value;
    if (state.kind === "empty") { result.hidden = true; return; }
    result.hidden = false;
    if (state.kind === "hit") {
      stage.classList.add("is-hit");
      result.appendChild(card(state.item, lit));
      bindCounter();
      if (state.item.ended) {
        var same = items.filter(function (it) { return it.cat === state.item.cat && !it.ended && it !== state.item; });
        if (same.length) result.appendChild(rows("같은 분류의 다른 상품", same.slice(0, 3)));
      }
    } else if (state.kind === "list") {
      stage.classList.add("is-hit");
      result.appendChild(rows(state.label, state.list));
    } else {
      stage.classList.add("is-miss");
      if (state.kind === "sequence") {
        result.appendChild(miss("영상 속 상품 순서예요", "고정 댓글에서 상품 이름 옆 번호를 확인해 주세요."));
        return;
      }
      var head = state.no ? state.no + "번은 아직 없어요" : "‘" + state.text + "’ 상품은 아직 없어요";
      var sub = (state.no && +state.no < 101) ? "영상 위쪽의 ‘1/3’ 같은 순서 말고, 고정 댓글에 적힌 상품 번호를 넣어 주세요."
              : latest ? (state.no ?"가장 최근 번호는 " + latest + "번이에요. 아래 최근 번호에서 골라 보세요."
                                   : "번호로 찾거나 아래 목록에서 골라 보세요.")
                       : "첫 상품이 곧 올라와요.";
      result.appendChild(miss(head, sub));
    }
  }

  function setHash(no) {
    if (!window.history || !history.replaceState) return;
    var base = location.pathname + (location.search.replace(/([?&])n=\d+&?/, "$1").replace(/[?&]$/, ""));
    history.replaceState(null, "", no ? base + "#" + no : base);
  }

  function set(value, keepHash, lit) {
    q.value = value;
    var st = search(value);
    show(st, lit);
    if (!keepHash) setHash(st.kind === "hit" ? st.item.no : null);
    else if (!value) setHash(null);
    return st;
  }

  function numeric(on) {
    isNumeric = on;
    modeBtn.textContent = on ? "이름으로 찾기" : "번호로 찾기";
    q.inputMode = on ? "numeric" : "text";
    q.placeholder = on ? "상품 번호 입력" : "이름 입력";
    q.classList.toggle("is-text", !on);
  }

  function pick(no, scroll, lit) {
    numeric(true);
    set(String(no), false, lit);
    if (scroll) finder.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }

  q.addEventListener("input", function () {
    finder.classList.remove("is-direct");
    var st = set(q.value);
    /* 번호가 하나로 정해지면(더 긴 번호가 없으면) 키패드를 내려 쿠팡 버튼이 보이게 */
    if (st.kind === "hit" && /^\d+$/.test(q.value.trim())) {
      var v = q.value.trim();
      var longer = items.some(function (it) { return it.no !== st.item.no && it.no.indexOf(v) === 0; });
      if (!longer) q.blur();
    }
  });
  q.form.addEventListener("submit", function (ev) { ev.preventDefault(); q.blur(); });
  clearBtn.addEventListener("click", function () { set("", true); q.focus(); });
  modeBtn.addEventListener("click", function () {
    numeric(!isNumeric);
    q.focus();
  });

  d.addEventListener("click", function (ev) {
    var a = ev.target.closest && ev.target.closest('a[href^="#"]');
    if (!a) return;
    var no = (a.getAttribute("href") || "").slice(1);
    if (!byNo[no]) return;
    ev.preventDefault();
    pick(no, true, true);
  });

  /* 분류 칩 */
  var count = d.querySelector(".shelf-n");
  Array.prototype.forEach.call(d.querySelectorAll(".chip"), function (chip, _, all) {
    chip.addEventListener("click", function () {
      var cat = chip.dataset.cat || "";
      Array.prototype.forEach.call(all, function (c) { c.setAttribute("aria-pressed", c === chip ? "true" : "false"); });
      var n = 0;
      items.forEach(function (it) {
        it.el.hidden = !!cat && it.cat !== cat;
        if (!it.el.hidden) n++;
      });
      if (count) count.textContent = String(n);
    });
  });

  /* 주소로 바로 열기: #101 · ?n=101 */
  var m = /^#(\d{1,6})$/.exec(location.hash) || /[?&]n=(\d{1,6})(?:&|$)/.exec(location.search);
  if (m) {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    var no = String(parseInt(m[1], 10));
    pick(no, false, true);
    if (byNo[no]) finder.classList.add("is-direct");
    if (!byNo[no]) set(no, true);
    var top = function () { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); };
    top();
    window.addEventListener("load", top, { once: true });
  }
})();
