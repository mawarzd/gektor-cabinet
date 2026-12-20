const PROCESSING_STEPS = [
  {
    id: "accepted",
    title: "Заявка принята",
    text: "Заявка зарегистрирована, менеджер ещё не начал подбор.",
  },
  {
    id: "matching",
    title: "Подбираем товары",
    text: "Сопоставляем ваши позиции с предложениями поставщиков.",
  },
  {
    id: "proposal",
    title: "Предложение готово",
    text: "По всем позициям есть предложение, состав можно проверить.",
  },
  {
    id: "fulfillment",
    title: "Готовим отгрузку",
    text: "После оплаты комплектуем заказ по согласованным позициям.",
  },
  {
    id: "shipped",
    title: "Отгружена",
    text: "Товары переданы в отгрузку по указанным срокам.",
  },
];

const PAYMENT = {
  not_issued: {
    label: "Счёт ещё не выставлен",
    tone: "info",
    detail: "Счёт появится, когда будет готово первое предложение.",
  },
  unpaid: {
    label: "Ожидает оплаты",
    tone: "pay",
    detail: "Оплата учитывается отдельно от подбора товаров.",
  },
  paid: {
    label: "Оплачен",
    tone: "ok",
    detail: "Оплата получена. Дальше заявка идёт по этапам отгрузки.",
  },
};

const DEMO_ITEM_10 = {
  supplierName: "Тройник ПВХ переходной для наружной канализации DN160×110, 45°",
  supplierSku: "DEMO-010",
  unitPriceKopecks: 124000,
  lineTotalKopecks: 496000,
  shippingEta: "5-7 рабочих дней после оплаты",
  status: "matched",
};

const SCENARIOS = {
  accepted: {
    id: "accepted",
    switchLabel: "Принята",
    processing: "accepted",
    payment: "not_issued",
    invoiceReady: false,
    completeMatching: false,
    buyerAction: false,
    headline: "Заявка принята в работу",
    lead: "Мы получили список товаров. Подбор ещё не начался, поэтому цен и счёта пока нет.",
    nextTitle: "Сейчас от вас ничего не требуется",
    nextText: "Когда менеджер начнёт подбор, здесь появятся предложения поставщиков и предварительная сумма.",
  },
  matching: {
    id: "matching",
    switchLabel: "Подбор, 9 из 10",
    processing: "matching",
    payment: "unpaid",
    invoiceReady: true,
    completeMatching: false,
    buyerAction: false,
    headline: "Подбираем товары по заявке",
    lead: "Девять позиций уже оценены, одна ещё ждёт предложения поставщика. Можно заранее посмотреть счёт на подобранную часть.",
    nextTitle: "Сейчас от вас ничего не требуется",
    nextText: "Дождитесь подбора последней позиции. Итог и счёт могут измениться, когда появится предложение по тройнику DN160/110.",
  },
  proposal: {
    id: "proposal",
    switchLabel: "Предложение готово",
    processing: "proposal",
    payment: "unpaid",
    invoiceReady: true,
    completeMatching: true,
    buyerAction: true,
    headline: "Предложение собрано, ждём оплату",
    lead: "Все позиции подобраны. Проверьте соответствие товаров и оплатите счёт, если состав вас устраивает.",
    nextTitle: "Нужно ваше действие: проверить предложение и оплатить счёт",
    nextText: "Обработка заявки дошла до согласования. Оплата идёт отдельным статусом и открывает подготовку отгрузки.",
  },
  fulfillment: {
    id: "fulfillment",
    switchLabel: "Готовим отгрузку",
    processing: "fulfillment",
    payment: "paid",
    invoiceReady: true,
    completeMatching: true,
    buyerAction: false,
    headline: "Оплата получена, готовим отгрузку",
    lead: "Заявка согласована и оплачена. Сейчас комплектуем заказ, сроки отгрузки указаны у каждой позиции.",
    nextTitle: "Сейчас от вас ничего не требуется",
    nextText: "Следите за сроками отгрузки в таблице. Статус оплаты уже закрыт и больше не смешивается с ходом поставки.",
  },
  shipped: {
    id: "shipped",
    switchLabel: "Отгружена",
    processing: "shipped",
    payment: "paid",
    invoiceReady: true,
    completeMatching: true,
    buyerAction: false,
    headline: "Заявка отгружена",
    lead: "Товары переданы в отгрузку. Счёт оплачен, обработка заявки завершена на стороне поставки.",
    nextTitle: "Проверьте получение товаров",
    nextText: "Если по комплектации есть вопросы, напишите менеджеру. В прототипе переписка не реализована.",
  },
};

const money = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const state = {
  order: null,
  scenarioId: "matching",
};

function formatMoney(kopecks) {
  return money.format(kopecks / 100);
}

function currentScenario() {
  return SCENARIOS[state.scenarioId] || SCENARIOS.matching;
}

function scenarioItems(order, scenario) {
  return order.items.map((item) => {
    if (scenario.completeMatching && item.id === 10) {
      return { ...item, ...DEMO_ITEM_10 };
    }
    if (scenario.processing === "accepted") {
      return {
        ...item,
        supplierName: null,
        supplierSku: null,
        unitPriceKopecks: null,
        lineTotalKopecks: null,
        shippingEta: null,
        status: "pending",
      };
    }
    return item;
  });
}

function pricedItems(items) {
  return items.filter((item) => item.status === "matched" && item.lineTotalKopecks != null);
}

function totalKopecks(items) {
  return pricedItems(items).reduce((sum, item) => sum + item.lineTotalKopecks, 0);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function paymentBadge(paymentId) {
  const payment = PAYMENT[paymentId];
  const tone = payment.tone === "pay" ? "pay" : payment.tone === "ok" ? "ok" : "info";
  return `<span class="badge badge--${tone}">Оплата: ${escapeHtml(payment.label)}</span>`;
}

function processingBadge(scenario) {
  const step = PROCESSING_STEPS.find((item) => item.id === scenario.processing);
  const tone = scenario.processing === "shipped" || scenario.processing === "proposal" ? "ok" : "wait";
  return `<span class="badge badge--${tone}">Обработка: ${escapeHtml(step.title)}</span>`;
}

function renderSteps(scenario) {
  const currentIndex = PROCESSING_STEPS.findIndex((step) => step.id === scenario.processing);
  return PROCESSING_STEPS.map((step, index) => {
    const cls = index < currentIndex ? "is-done" : index === currentIndex ? "is-current" : "";
    const mark = index < currentIndex ? "✓" : String(index + 1);
    return `
      <li class="step ${cls}">
        <span class="step__dot" aria-hidden="true">${mark}</span>
        <div>
          <div class="step__title">${escapeHtml(step.title)}</div>
          <p class="step__text">${escapeHtml(step.text)}</p>
        </div>
      </li>
    `;
  }).join("");
}

function itemPrice(item) {
  if (item.unitPriceKopecks == null) return "Цена появится после подбора";
  return formatMoney(item.unitPriceKopecks);
}

function itemSum(item) {
  if (item.lineTotalKopecks == null) return "Не входит в итог";
  return formatMoney(item.lineTotalKopecks);
}

function itemEta(item) {
  return item.shippingEta || "Срок станет известен после подбора";
}

function supplierBlock(item) {
  if (!item.supplierName) {
    return `<span class="pending-note">Ожидает подбора</span><span class="map">Предложение поставщика ещё не назначено, это не бесплатная позиция.</span>`;
  }
  return `
    <div class="supplier-name">${escapeHtml(item.supplierName)}</div>
    <span class="map">Предложено вместо вашей позиции</span>
    <span class="sku">Артикул ${escapeHtml(item.supplierSku)}</span>
  `;
}

function renderTable(items) {
  const rows = items.map((item) => `
    <tr class="${item.status === "pending" ? "pending-row" : ""}">
      <td>${item.id}</td>
      <td>
        <div class="client-name">${escapeHtml(item.clientName)}</div>
        <span class="map">Как указано в вашей заявке</span>
      </td>
      <td>${supplierBlock(item)}</td>
      <td class="num">${item.quantity} ${escapeHtml(item.unit)}</td>
      <td class="num">${escapeHtml(itemPrice(item))}</td>
      <td class="num">${escapeHtml(itemSum(item))}</td>
      <td>${escapeHtml(itemEta(item))}</td>
    </tr>
  `).join("");

  return `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>№</th>
            <th>Ваша позиция</th>
            <th>Предложение поставщика</th>
            <th class="num">Кол-во</th>
            <th class="num">Цена</th>
            <th class="num">Сумма</th>
            <th>Срок отгрузки</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function renderCards(items) {
  return `
    <div class="cards">
      ${items.map((item) => `
        <article class="card ${item.status === "pending" ? "is-pending" : ""}">
          <div class="card__top">
            <strong>Позиция ${item.id}</strong>
            <span>${item.quantity} ${escapeHtml(item.unit)}</span>
          </div>
          <div class="pair">
            <div>
              <div class="pair__label">Ваша заявка</div>
              <div class="client-name">${escapeHtml(item.clientName)}</div>
            </div>
            <div>
              <div class="pair__label">Предложение поставщика</div>
              ${supplierBlock(item)}
            </div>
          </div>
          <div class="card__meta">
            <div><span>Цена</span>${escapeHtml(itemPrice(item))}</div>
            <div><span>Сумма</span>${escapeHtml(itemSum(item))}</div>
            <div><span>Срок отгрузки</span>${escapeHtml(itemEta(item))}</div>
          </div>
        </article>
      `).join("")}
    </div>
  `;
}

function invoiceControl(scenario) {
  if (!scenario.invoiceReady) {
    return `<button class="btn btn--primary" type="button" disabled>Счёт ещё не готов</button>`;
  }
  return `
    <a class="btn btn--primary" href="./files/invoice-demo.pdf" download="invoice-demo.pdf">
      Скачать счёт PDF
    </a>
  `;
}

function invoiceNote(scenario, total) {
  if (!scenario.invoiceReady) {
    return "Кнопка скачивания станет доступна после выставления счёта.";
  }
  if (scenario.completeMatching) {
    return "Скачивается учебный PDF из материалов задания на 131 786,00 ₽. В этом демо-состоянии экранная сумма включает учебное предложение по позиции 10.";
  }
  if (total === 13178600) {
    return "Учебный счёт DEMO-853933 на 131 786,00 ₽. В него входят только 9 подобранных позиций.";
  }
  return "Учебный счёт DEMO-853933. Не для реальной оплаты.";
}

function renderApp() {
  const order = state.order;
  const scenario = currentScenario();
  const items = scenarioItems(order, scenario);
  const matched = pricedItems(items).length;
  const pending = items.length - matched;
  const total = totalKopecks(items);
  const payment = PAYMENT[scenario.payment];
  const totalLabel = matched === 0
    ? "Итог появится после первых предложений"
    : pending > 0
      ? `Итого по ${matched} оценённым позициям`
      : "Итого по всем позициям";

  document.getElementById("app").innerHTML = `
    <section class="hero">
      <div>
        <p class="kicker">Заявка покупателя</p>
        <h1>№ ${escapeHtml(order.number)}</h1>
        <p class="lead">${escapeHtml(scenario.lead)}</p>
      </div>
      <div class="hero__side">
        ${processingBadge(scenario)}
        ${paymentBadge(scenario.payment)}
        <div class="hero__sum">
          <span class="meta">${escapeHtml(totalLabel)}</span>
          <strong>${matched === 0 ? "–" : formatMoney(total)}</strong>
        </div>
      </div>
    </section>

    <section class="next">
      <p class="kicker">Что происходит сейчас</p>
      <h2>${escapeHtml(scenario.headline)}</h2>
      <p class="next__need ${scenario.buyerAction ? "is-action" : ""}">${escapeHtml(scenario.nextTitle)}</p>
      <p>${escapeHtml(scenario.nextText)}</p>
      <div class="next__action">
        ${invoiceControl(scenario)}
        <span class="meta">${escapeHtml(invoiceNote(scenario, total))}</span>
      </div>
    </section>

    <div class="grid">
      <section class="panel">
        <h2>Обработка заявки</h2>
        <ol class="steps">${renderSteps(scenario)}</ol>
      </section>
      <section class="panel">
        <h2>Оплата</h2>
        <div class="pay-card">
          <div class="pay-row"><span>Статус оплаты</span><strong>${escapeHtml(payment.label)}</strong></div>
          <div class="pay-row"><span>Счёт</span><strong>${scenario.invoiceReady ? escapeHtml(order.invoice.number) : "Ещё не выставлен"}</strong></div>
          <div class="pay-row"><span>Плательщик</span><strong>${escapeHtml(order.payer.name)}</strong></div>
          <p class="meta">${escapeHtml(payment.detail)}</p>
          <p class="meta">Оплата не является этапом подбора товаров: заявка может быть частично обработана и уже иметь счёт.</p>
        </div>
      </section>
    </div>

    <section class="summary">
      <div class="metric">
        <span>Подобрано</span>
        <strong>${matched} из ${items.length}</strong>
      </div>
      <div class="metric">
        <span>Ожидают подбора</span>
        <strong>${pending}</strong>
      </div>
      <div class="metric">
        <span>${escapeHtml(totalLabel)}</span>
        <strong>${matched === 0 ? "–" : formatMoney(total)}</strong>
      </div>
      ${pending > 0 ? `<p class="hint">В итог входят только позиции с ценой. Неподобранная строка не считается бесплатной и не обнуляет сумму. Когда появится предложение, итог будет пересчитан.</p>` : `<p class="hint">Все позиции оценены. Сумма на экране собрана из цен подобранных товаров.</p>`}
    </section>

    <section class="payer">
      <h2>Реквизиты плательщика</h2>
      <dl class="payer__grid">
        <div><dt>Покупатель</dt><dd>${escapeHtml(order.payer.name)}</dd></div>
        <div><dt>ИНН / КПП</dt><dd>${escapeHtml(order.payer.inn)} / ${escapeHtml(order.payer.kpp)}</dd></div>
        <div><dt>Адрес</dt><dd>${escapeHtml(order.payer.address)}</dd></div>
        <div><dt>Почта</dt><dd>${escapeHtml(order.payer.email)}</dd></div>
      </dl>
      <p class="hint">${escapeHtml(order.payer.note)}</p>
    </section>

    <section class="items">
      <div class="items__head">
        <div>
          <h2>Товарные позиции</h2>
          <p class="meta">Слева или сверху – формулировка из вашей заявки, рядом – предложенный товар поставщика.</p>
        </div>
        <p class="meta">${matched} подобраны · ${pending} ожидают</p>
      </div>
      ${renderTable(items)}
      ${renderCards(items)}
    </section>
  `;
}

function renderSwitcher() {
  const root = document.getElementById("demo-switch");
  root.innerHTML = Object.values(SCENARIOS).map((scenario) => `
    <button
      class="demo__btn"
      type="button"
      role="tab"
      data-scenario="${scenario.id}"
      aria-selected="${scenario.id === state.scenarioId}"
    >${escapeHtml(scenario.switchLabel)}</button>
  `).join("");
}

function setScenario(id, push) {
  if (!SCENARIOS[id]) id = "matching";
  state.scenarioId = id;
  renderSwitcher();
  if (state.order) renderApp();
  if (push) {
    const url = new URL(window.location.href);
    url.searchParams.set("demo", id);
    history.replaceState({}, "", url);
  }
}

async function boot() {
  const load = document.getElementById("load-state");
  const app = document.getElementById("app");
  const params = new URLSearchParams(window.location.search);
  setScenario(params.get("demo") || "matching", false);

  document.getElementById("demo-switch").addEventListener("click", (event) => {
    const button = event.target.closest("[data-scenario]");
    if (!button) return;
    setScenario(button.dataset.scenario, true);
  });

  try {
    const response = await fetch("./data/order.json");
    if (!response.ok) throw new Error("Не удалось загрузить данные заявки");
    state.order = await response.json();
    const matchedSum = totalKopecks(state.order.items);
    if (matchedSum !== state.order.totalKopecks) {
      throw new Error("Сумма позиций не совпадает с итогом заявки");
    }
    load.hidden = true;
    app.hidden = false;
    renderApp();
  } catch (error) {
    load.textContent = error.message;
  }
}

boot();
