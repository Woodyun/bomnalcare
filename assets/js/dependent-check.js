/* 건강보험 피부양자 소득·재산 기준 체크기 (2026년 12월 기준)
   근거: 「국민건강보험법 시행규칙」 제2조·별표1·별표1의2, 같은 법 시행령 제41조
   계산은 브라우저 안에서만 하며 입력값을 저장하거나 전송하지 않습니다. */
(function () {
  "use strict";

  var INCOME_LIMIT = 20000000;        // 소득 합계 연 2,000만원
  var BUSINESS_LIMIT = 5000000;       // 사업소득 연 500만원 (예외 인정 한도)
  var PROPERTY_BASE = 540000000;      // 재산세 과세표준 5억 4천만원
  var PROPERTY_HIGH = 900000000;      // 9억원
  var PROPERTY_HIGH_INCOME = 10000000; // 5.4억 초과~9억 이하 구간의 소득 기준 1,000만원
  var PROPERTY_SIBLING = 180000000;   // 형제자매 재산 기준 1억 8천만원

  function toWon(manwon) {
    var n = Number(manwon);
    if (!isFinite(n) || n < 0) return 0;
    return Math.round(n * 10000);
  }

  function won(n) {
    return Math.floor(n / 10 * 10).toLocaleString("ko-KR") + "원";
  }

  function readNumber(id) {
    var el = document.getElementById(id);
    if (!el) return 0;
    var value = parseFloat(String(el.value).replace(/[^0-9.]/g, ""));
    if (!isFinite(value) || value < 0) return 0;
    return value;
  }

  function checkedValue(name, fallback) {
    var els = document.getElementsByName(name);
    for (var i = 0; i < els.length; i++) {
      if (els[i].checked) return els[i].value;
    }
    return fallback;
  }

  function judge(input) {
    var reasons = [];   // 탈락 사유
    var warnings = [];  // 단정할 수 없는 부분
    var passes = [];    // 통과한 요건

    /* 1. 부양요건 */
    if (input.relation === "sibling") {
      if (!input.siblingQualified) {
        reasons.push("형제·자매는 미혼이면서 만 30세 미만, 만 65세 이상, 장애인, 국가유공·보훈보상 상이자 중 하나여야 합니다.");
      } else {
        passes.push("형제·자매 부양요건(연령·장애 등)에 해당합니다.");
      }
    }

    /* 2. 소득요건 */
    var incomeTotal = input.earned + input.business + input.pension + input.financial + input.other;

    if (input.rentalIncome) {
      reasons.push("주택임대소득이 있으면 사업자등록 여부와 관계없이 피부양자가 될 수 없습니다.");
    }

    if (incomeTotal > INCOME_LIMIT) {
      reasons.push("소득 합계가 연 " + won(incomeTotal) + "으로 기준(연 2,000만원)을 넘습니다.");
    } else {
      passes.push("소득 합계 연 " + won(incomeTotal) + " — 2,000만원 이하 요건을 충족합니다.");
    }

    if (input.business > 0) {
      var exempt = (input.notRegistered || input.disabledOrVeteran) && !input.rentalIncome;
      if (input.business > BUSINESS_LIMIT) {
        reasons.push("사업소득이 연 " + won(input.business) + "으로 500만원을 넘습니다. 사업소득은 원칙적으로 없어야 합니다.");
      } else if (!exempt) {
        reasons.push("사업소득이 연 " + won(input.business) + " 있습니다. 사업자등록이 없거나 장애인·국가유공·보훈보상 상이자인 경우에만 500만원까지 인정됩니다.");
      } else {
        passes.push("사업소득 연 " + won(input.business) + " — 예외 요건(사업자등록 없음 또는 장애·보훈)에 해당해 인정됩니다.");
      }
    } else {
      passes.push("사업소득이 없습니다.");
    }

    if (input.married) {
      if (input.spouseIncome > INCOME_LIMIT) {
        reasons.push("배우자 소득이 연 " + won(input.spouseIncome) + "으로 2,000만원을 넘습니다. 기혼자는 부부 모두 소득요건을 충족해야 합니다.");
      } else {
        passes.push("배우자 소득 연 " + won(input.spouseIncome) + " — 부부 모두 소득요건을 충족하는 것으로 보입니다.");
        warnings.push("배우자의 사업소득·주택임대소득은 따로 확인해야 합니다. 부부 모두 같은 요건을 충족해야 합니다.");
      }
    }

    /* 3. 재산요건 */
    var property = input.property;
    if (input.relation === "sibling") {
      if (property > PROPERTY_SIBLING) {
        reasons.push("형제·자매는 재산세 과세표준 합계가 1억 8천만원을 넘으면 피부양자가 될 수 없습니다(입력값 " + won(property) + ").");
      } else {
        passes.push("재산세 과세표준 " + won(property) + " — 형제·자매 기준 1억 8천만원 이하입니다.");
      }
    } else if (property <= PROPERTY_BASE) {
      passes.push("재산세 과세표준 " + won(property) + " — 5억 4천만원 이하 요건을 충족합니다.");
    } else if (property <= PROPERTY_HIGH) {
      if (incomeTotal > PROPERTY_HIGH_INCOME) {
        reasons.push("재산세 과세표준이 5억 4천만원을 넘어(입력값 " + won(property) + ") 소득 합계가 연 1,000만원 이하여야 하는데, 현재 " + won(incomeTotal) + "입니다.");
      } else {
        passes.push("재산세 과세표준이 5억 4천만원 초과~9억원 이하이고 소득 합계가 연 1,000만원 이하라 재산요건을 충족합니다.");
      }
    } else {
      reasons.push("재산세 과세표준이 9억원을 넘어(입력값 " + won(property) + ") 피부양자 재산요건을 충족하지 못합니다.");
    }

    var status;
    if (reasons.length === 0) {
      status = warnings.length > 0 ? "check" : "yes";
    } else if (reasons.length === 1 && property > PROPERTY_BASE && property <= PROPERTY_HIGH && incomeTotal > PROPERTY_HIGH_INCOME &&
               incomeTotal - PROPERTY_HIGH_INCOME <= 3000000) {
      status = "check"; // 1,000만원 경계에서 300만원 이내면 확인 권장
    } else {
      status = "no";
    }

    return { status: status, reasons: reasons, warnings: warnings, passes: passes, incomeTotal: incomeTotal };
  }

  function render(result) {
    var box = document.getElementById("result");
    box.hidden = false;
    box.className = "result";

    var headline = document.getElementById("resultHeadline");
    var sub = document.getElementById("resultSub");
    var list = document.getElementById("resultList");

    if (result.status === "yes") {
      headline.textContent = "지금 입력한 값으로는 피부양자 요건을 충족합니다";
      sub.textContent = "부양·소득·재산 세 가지 요건을 모두 넘었습니다. 실제 자격은 공단이 국세청·지자체 자료로 확인해 정합니다.";
    } else if (result.status === "check") {
      box.classList.add("is-check");
      headline.textContent = "요건에 걸립니다 — 공단 확인이 필요합니다";
      sub.textContent = "아래 사유 중 하나라도 해당하면 자격이 바뀔 수 있습니다. 자료 반영 시점에 따라 결과가 달라질 수 있어요.";
    } else {
      box.classList.add("is-no");
      headline.textContent = "피부양자 요건을 충족하지 못합니다";
      sub.textContent = "아래 사유에 해당합니다. 이 경우 지역가입자로 전환되어 보험료가 부과될 수 있습니다.";
    }

    list.innerHTML = "";
    if (result.reasons.length > 0) {
      addItem(list, "걸리는 요건", result.reasons, "no");
    }
    if (result.warnings.length > 0) {
      addItem(list, "따로 확인할 것", result.warnings, "warn");
    }
    if (result.passes.length > 0) {
      addItem(list, "충족한 요건", result.passes, "ok");
    }
    box.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function addItem(container, title, items, kind) {
    var h = document.createElement("p");
    h.className = "callout-title";
    h.textContent = title;
    container.appendChild(h);

    var ul = document.createElement("ul");
    ul.className = "check";
    if (kind === "no") ul.style.listStyle = "none";
    for (var i = 0; i < items.length; i++) {
      var li = document.createElement("li");
      li.textContent = items[i];
      if (kind === "ok") li.className = "ok";
      else if (kind === "no") li.className = "no";
      else li.className = "warn";
      ul.appendChild(li);
    }
    container.appendChild(ul);
  }

  function init() {
    var form = document.getElementById("dependentForm");
    if (!form) return;

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var relation = checkedValue("relation", "parent");
      var input = {
        relation: relation,
        earned: toWon(readNumber("earned")),
        business: toWon(readNumber("business")),
        pension: toWon(readNumber("pension")),
        financial: toWon(readNumber("financial")),
        other: toWon(readNumber("other")),
        property: toWon(readNumber("property")),
        notRegistered: checkedValue("businessReg", "no") === "no",
        rentalIncome: checkedValue("rental", "no") === "yes",
        disabledOrVeteran: checkedValue("disabled", "no") === "yes",
        married: checkedValue("married", "no") === "yes",
        spouseIncome: toWon(readNumber("spouseIncome")),
        siblingQualified: checkedValue("siblingQualified", "no") === "yes"
      };
      render(judge(input));
    });

    var exampleBtn = document.getElementById("exampleBtn");
    if (exampleBtn) {
      exampleBtn.addEventListener("click", function () {
        document.getElementById("earned").value = "0";
        document.getElementById("business").value = "0";
        document.getElementById("pension").value = "600";
        document.getElementById("financial").value = "100";
        document.getElementById("other").value = "0";
        document.getElementById("property").value = "30000";
        document.getElementById("spouseIncome").value = "0";
      });
    }
  }

  if (document.readyState !== "loading") init();
  else document.addEventListener("DOMContentLoaded", init);
})();
