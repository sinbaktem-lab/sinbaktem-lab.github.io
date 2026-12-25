/* 신박템 연구소 링크 페이지 — 번호·이름 찾기, #101·?n=101 바로 열기, 도감 정렬.
   목록은 생성기가 HTML 에 미리 그려 둔다. 여기선 그 DOM 의 data-* 를 읽고, 새 글은 textContent 로만 넣는다. */
(function () {
  "use strict";
  var d = document;
  var q = d.getElementById("q");
  if (!q) return;
  var shelf = d.querySelector(".shelf");
  var grid = d.querySelector(".grid");
  var lab = d.querySelector(".lab");
  var resume = d.querySelector(".resume");
  var source = null;
  var result = d.querySelector(".result");
  var finder = d.querySelector(".finder");
  var clearBtn = d.querySelector(".field-x");
  var modeBtn = d.querySelector(".field-mode");
  var tCard = d.getElementById("t-result");
  var tMiss = d.getElementById("t-miss");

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
    it.el.querySelector(".bottle-pick").href = "#" + it.no;
  });
  grid.classList.toggle("long-numbers", items.some(function (it) { return it.no.length > 3; }));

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
      if (pre.length) return { kind: "list", list: pre,
        label: (digits.length < 3 ? "쇼츠는 고정 댓글을 확인해 주세요. " : "") + "앞자리 " + digits + " · " + pre.length + "개" };
      return { kind: "miss", no: digits };
    }
    var n = norm(s);
    var list = items.filter(function (it) { return norm(it.name + " " + it.blurb + " " + it.cat).indexOf(n) >= 0; });
    if (list.length === 1) return { kind: "hit", item: list[0] };
    if (list.length) return { kind: "list", list: list, label: "‘" + s + "’ 찾은 상품 " + list.length + "개" };
    return { kind: "miss", text: s };
  }

  function row(it) {
    var li = el("li");
    var a = el("a", "row");
    a.href = "#" + it.no;
    a.dataset.no = it.no;
    var sm = it.cover.replace(/\.webp$/, "_sm.webp");
    if (COVER.test(sm)) {
      var im = el("img", "row-img");
      im.loading = "lazy";
      im.src = sm;
      im.alt = "";
      im.width = 320;
      im.height = 400;
      a.appendChild(im);
    }
    a.appendChild(el("span", "tag", it.no));
    a.appendChild(el("span", "row-name", it.name));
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

  function card(it) {
    var c = tCard.content.firstElementChild.cloneNode(true);
    var img = el("img");
    if (COVER.test(it.cover)) img.src = it.cover;
    img.alt = it.name + " 영상 표지";
    img.width = 600;
    img.height = 750;
    img.decoding = "async";
    c.querySelector(".card-cover").appendChild(img);
    c.querySelector(".tag").textContent = it.no;
    c.querySelector(".card-name").textContent = it.name;
    var blurb = c.querySelector(".card-blurb");
    if (it.blurb) blurb.textContent = it.blurb; else blurb.remove();
    var go = c.querySelector(".btn-go");
    var off = c.querySelector(".btn-off");
    if (it.ended || !LINK.test(it.link)) { go.remove(); off.hidden = false; c.classList.add("is-ended"); }
    else { go.href = it.link; off.remove(); track(go, "coupang-" + it.no, it.no + "번 " + it.name); }
    var reel = c.querySelector(".btn-sub");
    if (REEL.test(it.reel)) { reel.href = it.reel; track(reel, "reel-" + it.no, it.no + "번 " + it.name); } else reel.remove();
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

  function show(state) {
    result.textContent = "";
    finder.classList.toggle("has-value", state.kind !== "empty");
    clearBtn.hidden = !q.value;
    if (state.kind === "empty") { result.hidden = true; return; }
    result.hidden = false;
    if (state.kind === "hit") {
      result.appendChild(card(state.item));
      bindCounter();
      if (state.item.ended) {
        var same = items.filter(function (it) { return it.cat === state.item.cat && !it.ended && it !== state.item; });
        if (same.length) result.appendChild(rows("같은 분류의 다른 상품", same.slice(0, 3)));
      }
    } else if (state.kind === "list") {
      result.appendChild(rows(state.label, state.list));
    } else {
      if (state.kind === "sequence") {
        result.appendChild(miss("영상 속 상품 순서예요", "고정 댓글에서 상품 이름 옆 번호를 확인해 주세요."));
        return;
      }
      if (state.no && +state.no < 101) {
        result.appendChild(miss("상품 번호는 No.101부터예요", "쇼츠는 고정 댓글, 릴스는 영상 끝을 확인해 주세요."));
      } else if (state.no) {
        result.appendChild(miss(state.no + "번은 목록에 없어요", "아직 공개 전일 수 있어요. 영상 속 번호를 다시 확인해 주세요."));
      } else {
        result.appendChild(miss("일치하는 상품이 없어요", "이름을 더 짧게 입력하거나 번호로 찾아보세요."));
      }
    }
  }

  function setHash(no) {
    if (!window.history || !history.replaceState) return;
    var base = location.pathname + (location.search.replace(/([?&])n=\d+&?/, "$1").replace(/[?&]$/, ""));
    history.replaceState(null, "", no ? base + "#" + no : base);
  }

  function set(value, fromUrl) {
    if (q.value !== value) q.value = value;
    var st = search(value);
    show(st);
    if (!fromUrl) setHash(st.kind === "hit" ? st.item.no : null);
    return st;
  }

  function numeric(on) {
    isNumeric = on;
    modeBtn.textContent = on ? "이름으로 찾기" : "번호로 찾기";
    d.getElementById("finder-h").textContent = on ? "몇 번을 찾으세요?" : "어떤 상품인가요?";
    d.getElementById("number-tip").textContent = on ? "쇼츠는 고정 댓글, 릴스는 영상 끝을 확인해 주세요." : "상품 이름의 일부만 입력해도 돼요.";
    d.querySelector(".field-k .sr").textContent = on ? "상품 번호" : "상품 이름";
    q.inputMode = on ? "numeric" : "text";
    q.placeholder = on ? "상품 번호 입력" : "상품 이름 입력";
    finder.classList.toggle("by-name", !on);
  }

  function remember(link) {
    source = link;
    resume.hidden = !link;
  }

  q.form.addEventListener("click", function (ev) {
    if (ev.target === q.form) q.focus();
  });

  q.addEventListener("input", function () {
    remember(null);
    var st = set(q.value);
    /* 번호가 하나로 정해지면(더 긴 번호가 없으면) 키패드를 내려 쿠팡 버튼이 보이게 */
    if (st.kind === "hit" && /^\d+$/.test(q.value.trim())) {
      var v = q.value.trim();
      var longer = items.some(function (it) { return it.no !== st.item.no && it.no.indexOf(v) === 0; });
      if (!longer) q.blur();
    }
  });
  q.form.addEventListener("submit", function (ev) { ev.preventDefault(); q.blur(); });
  function resetField() {
    remember(null);
    set("");
    q.focus();
  }
  clearBtn.addEventListener("click", resetField);
  modeBtn.addEventListener("click", function () {
    numeric(!isNumeric);
    resetField();
  });

  d.addEventListener("click", function (ev) {
    var link = ev.target.closest && ev.target.closest(".bottle-pick, .row");
    if (!link || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    var bottle = link.closest(".bottle");
    var no = bottle ? bottle.dataset.no : link.dataset.no;
    if (!byNo[no]) return;
    ev.preventDefault();
    if (bottle) remember(link);
    numeric(true);
    set(no);
    result.focus({ preventScroll: true });
    // 넓은 화면에서는 왼쪽 검색 영역만 움직여 오른쪽 목록 위치를 지킨다.
    if (window.matchMedia && window.matchMedia("(min-width: 1000px)").matches) lab.scrollTop = 0;
    else lab.scrollIntoView({ block: "start" });
  });
  resume.addEventListener("click", function () {
    var link = source;
    if (!link) return;
    remember(null);
    set("");
    link.focus({ preventScroll: true });
    link.scrollIntoView({ block: "center" });
  });

  // 원본 배열은 공개 순서대로 보존한다. 정렬에 맞춰 키보드 탐색 순서도 함께 바꾼다.
  var sorts = d.querySelectorAll(".sort button");
  Array.prototype.forEach.call(sorts, function (button, index) {
    button.addEventListener("click", function () {
      if (button.getAttribute("aria-pressed") === "true") return;
      var indexed = index === 1;
      var order = indexed ? items.slice().sort(function (a, b) { return a.no - b.no; }) : items;
      var fragment = d.createDocumentFragment();
      order.forEach(function (it) { fragment.appendChild(it.el); });
      grid.appendChild(fragment);
      grid.classList.toggle("indexed", indexed);
      sorts[0].setAttribute("aria-pressed", String(!indexed));
      sorts[1].setAttribute("aria-pressed", String(indexed));
      if (shelf.getBoundingClientRect().top < 0) shelf.scrollIntoView({ block: "start" });
    });
  });

  // 도감 제목이 상단에 붙으면 검색으로 바로 돌아갈 수 있게 한다.
  var jump = d.querySelector(".jump");
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      shelf.classList.toggle("away", !entries[0].isIntersecting);
    }).observe(lab);
  }
  jump.addEventListener("click", function () {
    numeric(true);
    resetField();
    lab.scrollIntoView({ block: "start" });
  });

  /* 주소로 바로 열기: #101 · ?n=101 */
  var m = /^#(\d{1,6})$/.exec(location.hash) || /[?&]n=(\d{1,6})(?:&|$)/.exec(location.search);
  if (m) {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    set(String(parseInt(m[1], 10)), true);
    window.scrollTo(0, 0);
  }
})();
