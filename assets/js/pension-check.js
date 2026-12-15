/* 기초연금 예상 수급 가능 여부 자가진단 (2026년 기준)
   근거: 보건복지부고시 제2026-156호, 「기초연금법」 제5~8조, 시행령 제10·11조
   모든 계산은 이 브라우저 안에서만 이루어지며 어떤 값도 서버로 보내지 않습니다. */
(function () {
  "use strict";

  var SELECTION_SINGLE = 2470000;     // 2026년 선정기준액 단독가구
  var SELECTION_COUPLE = 3952000;     // 2026년 선정기준액 부부가구
  var BASE_PENSION = 349700;          // 2026년 기준연금액
  var NP_FULL = 524550;               // 기준연금액 150%
  var NP_MID = 699400;                // 기준연금액 200%
  var NP_250 = 874250;                // 기준연금액 250%
  var NP_FLOOR = 174850;              // 부가연금액(기준연금액 50%)
  var NP_SURPLUS_LINK = 1160000;      // 근로소득 기본공제 월 116만원
  var FINANCIAL_DEDUCT = 20000000;    // 금융재산 공제 2,000만원
  var PROPERTY_RATE = 0.04;           // 재산의 소득환산율 연 4%
  var BASE_PROPERTY = {
    metro: 135000000,   // 대도시·특례시 1억 3,500만원
    city: 85000000,     // 중소도시(도의 시·세종) 8,500만원
    rural: 72500000     // 농어촌(도의 군) 7,250만원
  };

  function toWon(manwon) {
    var n = Number(manwon);
    if (!isFinite(n) || n < 0) return 0;
    return Math.round(n * 10000);
  }

  function won(n) {
    var rounded = Math.floor(n / 10) * 10;
    return rounded.toLocaleString("ko-KR") + "원";
  }

  function clamp(n, min, max) {
    return Math.min(Math.max(n, min), max);
  }

  /* 근로소득: 116만원 공제 후 남은 금액의 70%만 소득으로 본다 */
  function earnedIncomePart(monthlyEarned) {
    return 0.7 * Math.max(0, monthlyEarned - NP_SURPLUS_LINK);
  }

  /* 재산의 월 소득환산액 = [(일반재산 - 기본재산액) + (금융재산 - 2,000만원) - 부채] × 4% ÷ 12 + P */
  function propertyPart(general, financial, debt, region, luxury) {
    var base = BASE_PROPERTY[region] || BASE_PROPERTY.city;
    var net = (general - base) + Math.max(0, financial - FINANCIAL_DEDUCT) - debt;
    if (net < 0) net = 0;
    var monthly = (net * PROPERTY_RATE) / 12;
    var p = luxury > 0 ? luxury / 12 : 0; // 고급자동차·회원권: 월 100% 환산
    return { net: net, monthly: monthly, luxury: p, total: monthly + p };
  }

  /* 국민연금 급여액에 따른 기초연금액(감액 전).
     A급여액을 입력받지 않으므로 200% 초과 구간은 범위로 안내한다. */
  function linkedPension(nationalPension) {
    if (nationalPension <= 0) {
      return { type: "fixed", amount: BASE_PENSION, range: null, note: "국민연금을 받지 않아 감액이 없습니다." };
    }
    if (nationalPension <= NP_FULL) {
      return { type: "fixed", amount: BASE_PENSION, range: null, note: "국민연금이 월 52만 4,550원 이하라 연계 감액이 없습니다." };
    }
    if (nationalPension <= NP_MID) {
      var byFormula = NP_250 - nationalPension;
      var amount = clamp(Math.max(byFormula, NP_FLOOR), NP_FLOOR, BASE_PENSION);
      return {
        type: "fixed",
        amount: amount,
        range: null,
        note: "국민연금이 150~200% 구간이라 특례 산식(87만 4,250원 - 국민연금 급여액)을 적용했습니다."
      };
    }
    return {
      type: "range",
      amount: null,
      range: [NP_FLOOR, BASE_PENSION],
      note: "국민연금이 기준연금액의 200%를 넘어, 소득재분배급여(A급여)에 따라 금액이 달라집니다. 국민연금공단(1355)에서 확인하세요."
    };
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

  /* <select>는 이름이 아니라 id로 찾는다 */
  function selectedValue(id, fallback) {
    var el = document.getElementById(id);
    if (el && el.value) return el.value;
    return fallback;
  }

  function buildResult(household) {
    var region = selectedValue("region", "city");
    var couple = household === "couple";
    var spouseOver65 = couple && checkedValue("spouseAge", "yes") === "yes";

    var earnedSelf = toWon(readNumber("earnedSelf"));
    var earnedSpouse = couple ? toWon(readNumber("earnedSpouse")) : 0;
    var npSelf = toWon(readNumber("npSelf"));
    var npSpouse = couple ? toWon(readNumber("npSpouse")) : 0;
    var otherSelf = toWon(readNumber("otherSelf"));
    var otherSpouse = couple ? toWon(readNumber("otherSpouse")) : 0;
    var general = toWon(readNumber("general"));
    var financial = toWon(readNumber("financial"));
    var debt = toWon(readNumber("debt"));
    var luxury = toWon(readNumber("luxury"));

    var incomeSelf = earnedIncomePart(earnedSelf) + npSelf + otherSelf;
    var incomeSpouse = earnedIncomePart(earnedSpouse) + npSpouse + otherSpouse;
    var incomeTotal = incomeSelf + incomeSpouse;

    var property = propertyPart(general, financial, debt, region, luxury);
    var recognized = incomeTotal + property.total;
    var standard = couple ? SELECTION_COUPLE : SELECTION_SINGLE;

    var selfPension = linkedPension(npSelf);
    var spousePension = couple ? linkedPension(npSpouse) : null;

    var status;
    var gap = standard - recognized;
    if (recognized <= standard) status = "yes";
    else if (gap > -30000) status = "check"; // 경계선: 3만원 이내는 공단 확인 권장
    else status = "no";

    return {
      couple: couple,
      spouseOver65: spouseOver65,
      incomeSelf: incomeSelf,
      incomeSpouse: incomeSpouse,
      incomeTotal: incomeTotal,
      property: property,
      recognized: recognized,
      standard: standard,
      gap: gap,
      selfPension: selfPension,
      spousePension: spousePension,
      status: status
    };
  }

  function coupleReductionNeeded(result) {
    return result.couple && result.spouseOver65 && result.status === "yes" && result.spousePension;
  }

  function estimatePension(result) {
    var bothEligible = coupleReductionNeeded(result);
    var floor = bothEligible ? 69940 : 34970; // 소득역전방지 감액 하한(기준연금액 10%·부부 20%)

    if (result.selfPension.type === "range") {
      var lowSelf = NP_FLOOR * (bothEligible ? 0.8 : 1);
      var highSelf = BASE_PENSION * (bothEligible ? 0.8 : 1);
      var low = lowSelf;
      var high = highSelf;
      if (bothEligible) {
        if (result.spousePension.type === "range") {
          low += NP_FLOOR * 0.8;
          high += BASE_PENSION * 0.8;
        } else {
          low += result.spousePension.amount * 0.8;
          high += result.spousePension.amount * 0.8;
        }
      }
      return { range: true, low: floor10(low), high: floor10(high), couple: bothEligible };
    }

    var selfAmount = result.selfPension.amount * (bothEligible ? 0.8 : 1);
    var total = selfAmount;
    if (bothEligible) {
      total += result.spousePension.type === "range"
        ? result.spousePension.range[0] * 0.8
        : result.spousePension.amount * 0.8;
    }

    // 소득역전 방지 감액: 소득인정액 + 연금액이 선정기준액을 넘으면 넘는 만큼 깎고, 하한을 둔다
    var excess = result.recognized + total - result.standard;
    var reduced = total;
    if (excess > 0) {
      reduced = Math.max(total - excess, floor);
    }
    return { range: false, amount: floor10(reduced), couple: bothEligible };
  }

  function floor10(n) {
    return Math.floor(n / 10) * 10;
  }

  function render(result) {
    var box = document.getElementById("result");
    if (!box) return;
    box.hidden = false;
    box.className = "result";

    var headline = document.getElementById("resultHeadline");
    var sub = document.getElementById("resultSub");
    var detail = document.getElementById("resultDetail");
    var amountEl = document.getElementById("resultAmount");

    if (result.status === "yes") {
      headline.textContent = "기초연금을 받을 가능성이 있습니다";
      sub.textContent = "소득인정액이 선정기준액보다 " + won(Math.abs(result.gap)) + " 낮습니다. 실제 수급 여부는 주민센터·국민연금공단의 조사로 확정됩니다.";
    } else if (result.status === "check") {
      box.classList.add("is-check");
      headline.textContent = "기준선에 아주 가깝습니다 — 확인이 필요합니다";
      sub.textContent = "소득인정액이 선정기준액보다 " + won(Math.abs(result.gap)) + " 높게 계산됐습니다. 3만원 이내 차이라면 공단 조사에서 달라질 수 있으니 상담을 권합니다.";
    } else {
      box.classList.add("is-no");
      headline.textContent = "선정기준액을 넘습니다";
      sub.textContent = "소득인정액이 선정기준액보다 " + won(Math.abs(result.gap)) + " 높습니다. 다만 재산·소득 자료는 매년 새로 반영되니 다음 해에 다시 확인해 보세요.";
    }

    detail.innerHTML = "";
    addRow(detail, "① 소득평가액 (가구 합계)", won(result.incomeTotal));
    addRow(detail, "② 재산의 월 소득환산액", won(result.property.total));
    addRow(detail, "③ 소득인정액 (① + ②)", won(result.recognized), true);
    addRow(detail, "2026년 선정기준액 (" + (result.couple ? "부부가구" : "단독가구") + ")", won(result.standard));

    if (result.status === "yes") {
      var estimate = estimatePension(result);
      if (estimate.range) {
        amountEl.textContent = "월 " + estimate.low.toLocaleString("ko-KR") + "원 ~ " + estimate.high.toLocaleString("ko-KR") + "원";
      } else {
        amountEl.textContent = "월 " + estimate.amount.toLocaleString("ko-KR") + "원";
      }
      var note = result.selfPension.note;
      if (estimate.couple) {
        note += " 부부가 함께 받으면 각자 20%씩 감액되어 두 분 합계가 됩니다.";
      }
      document.getElementById("resultNote").textContent = note;
    } else {
      amountEl.textContent = "—";
      document.getElementById("resultNote").textContent = "기준을 넘으면 기초연금은 지급되지 않습니다. 그래도 국민연금·지자체 추가 지원은 따로 확인할 수 있습니다.";
    }
  }

  function addRow(dl, label, value, strong) {
    var dt = document.createElement("dt");
    dt.textContent = label;
    var dd = document.createElement("dd");
    dd.textContent = value;
    if (strong) dd.style.color = "#A8422A";
    dl.appendChild(dt);
    dl.appendChild(dd);
  }

  function showHouseholdFields() {
    var couple = checkedValue("household", "single") === "couple";
    var blocks = document.querySelectorAll("[data-couple-only]");
    for (var i = 0; i < blocks.length; i++) {
      blocks[i].hidden = !couple;
    }
  }

  function fillExample() {
    var household = checkedValue("household", "single");
    document.getElementById("earnedSelf").value = "150";
    document.getElementById("npSelf").value = "0";
    document.getElementById("otherSelf").value = "0";
    document.getElementById("general").value = "20000";
    document.getElementById("financial").value = "3000";
    document.getElementById("debt").value = "0";
    document.getElementById("luxury").value = "0";
    if (household === "couple") {
      document.getElementById("earnedSpouse").value = "100";
      document.getElementById("npSpouse").value = "30";
      document.getElementById("otherSpouse").value = "0";
    }
  }

  function init() {
    var form = document.getElementById("pensionForm");
    if (!form) return;

    var householdRadios = document.getElementsByName("household");
    for (var i = 0; i < householdRadios.length; i++) {
      householdRadios[i].addEventListener("change", showHouseholdFields);
    }
    showHouseholdFields();

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var over65 = checkedValue("age65", "yes") === "yes";
      var box = document.getElementById("result");
      if (!over65) {
        box.hidden = false;
        box.className = "result is-no";
        document.getElementById("resultHeadline").textContent = "만 65세가 되면 신청할 수 있습니다";
        document.getElementById("resultSub").textContent = "기초연금은 만 65세 이상이 대상입니다. 생일이 속한 달의 한 달 전부터 미리 신청할 수 있어요.";
        document.getElementById("resultDetail").innerHTML = "";
        document.getElementById("resultAmount").textContent = "—";
        document.getElementById("resultNote").textContent = "지금 국민연금 가입 이력과 소득을 확인해 두면 65세에 바로 신청할 수 있습니다. 국민연금공단 1355.";
        box.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      var result = buildResult(checkedValue("household", "single"));
      render(result);
      box.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    var exampleBtn = document.getElementById("exampleBtn");
    if (exampleBtn) {
      exampleBtn.addEventListener("click", function () {
        fillExample();
        showHouseholdFields();
      });
    }
  }

  if (document.readyState !== "loading") init();
  else document.addEventListener("DOMContentLoaded", init);
})();
