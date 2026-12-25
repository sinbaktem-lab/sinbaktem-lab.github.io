document.documentElement.classList.add("js");
/* 카운터(ADR-0007)는 공개 주소(https)에서만 센다 — http 점검 미리보기에서 누른 것이 지표에 섞이지 않게 */
if (location.protocol !== "https:") window.goatcounter = { no_onload: true, no_events: true };
/* 옛 주소(1225 전 인스타 프로필·공유 링크)로 들어오면 새 주소로 — 옛 주소 방문은 세지 않는다(새 주소에서 한 번만 셈). 새 주소는 쿠팡에 등록됨(1225) */
if (location.hostname === "sinbaktem-lab.github.io") {
  window.goatcounter = { no_onload: true, no_events: true };
  location.replace("https://sinbaktem.pages.dev/" + location.search + location.hash);
}
