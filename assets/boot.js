document.documentElement.classList.add("js");
/* 카운터(ADR-0007)는 공개 주소(https)에서만 센다 — http 점검 미리보기에서 누른 것이 지표에 섞이지 않게 */
if (location.protocol !== "https:") window.goatcounter = { no_onload: true, no_events: true };
