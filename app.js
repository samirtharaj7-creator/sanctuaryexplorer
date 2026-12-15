import { iconSvg, feastProcedureIcons } from "./content/icons.js";
import { articles, articleEnhancements, phases } from "./content/articles.js";
import { offerings, specialCeremonies, serviceStudies, ministryViews } from "./content/ministry.js";
import { attireLayerOf, attireStory, priestlyAttire } from "./content/attire.js?v=dress-4";
import { feasts } from "./content/feasts.js";
import { chroniclePerspectiveInfo, chronicleStories, chronicleCompanionNotes, documentChronicleStories, documentChronicleCompanionNotes } from "./content/chronicles.js";
import { focusTimeline, focusStudyCards, focusHeroChain, focusLogicSteps, focusDanielLinkSteps, focusChartSegments, focusAssuranceCards } from "./content/focus-1844.js";
import { faqArticles, polishedFaqArticles } from "./content/faq.js";
import { siteCopy } from "./content/site-copy.js?v=walk-3";
import { TOUR_STOPS } from "./content/scene-staging.js";
import { explorerAiEndpoint } from "./content/ai-config.js?v=render-api-1";
import { appendExplorerAiHistory, createExplorerAiPayload } from "./content/ai-request.js?v=gemini-history-1";
import { renderAssistantMarkdown, renderUserMessage } from "./content/ai-markdown.js?v=secure-gfm-1";


Object.entries(articleEnhancements).forEach(([id, enhancement]) => {
  if (articles[id]) {
    Object.assign(articles[id], enhancement);
  }
});


const attireById = Object.fromEntries(priestlyAttire.map(item => [item.id, item]));


const chronicleStoryMap = Object.fromEntries(chronicleStories.map(story => [story.id, story]));


function getChronicleCompanion(storyId, sceneIndex) {
  const storyNotes = chronicleCompanionNotes[storyId] || [];
  return storyNotes[sceneIndex] || {
    promise: "In this moment God's mercy is stronger than the burden it brings to light.",
    meaning: "The sanctuary scene teaches how God brings sinners from guilt into assurance."
  };
}


chronicleStories.splice(0, chronicleStories.length, ...documentChronicleStories);
Object.keys(chronicleStoryMap).forEach(key => delete chronicleStoryMap[key]);
chronicleStories.forEach(story => {
  chronicleStoryMap[story.id] = story;
});
Object.keys(chronicleCompanionNotes).forEach(key => delete chronicleCompanionNotes[key]);
Object.assign(chronicleCompanionNotes, documentChronicleCompanionNotes);


const faqArticleMap = Object.fromEntries(polishedFaqArticles.map(article => [article.id, article]));


let currentView = "structure";
let scene;
let sceneLoadPromise;
const ministryLegacyViews = new Set(ministryViews.map(view => view.id));
let ministryState = {
  active: "sacrifices"
};
// Priestly Attire: which figure and garment the reader has scrolled to, and the 3D stage once loaded.
let attireState = { figure: "ordinary", garment: "whole", dressed: [] };
let attireStage;
let attireStageLoad;
let chronicleState = {
  perspective: null,
  storyId: null,
  sceneIndex: 0
};
let faqState = {
  articleId: "feasts-keep"
};
const aiExamples = [
  "What does the laver teach about cleansing?",
  "How does Daniel 8:14 connect to the Day of Atonement?",
  "What happened during the daily sanctuary service?",
  "How does the sanctuary point to Christ?"
];
let aiState = {
  messages: [],
  history: [],
  draft: "",
  asking: false,
  error: ""
};
let aiRequestController = null;

function qs(selector, root = document) {
  return root.querySelector(selector);
}

function qsa(selector, root = document) {
  return [...root.querySelectorAll(selector)];
}

function focusAfterRender(selector) {
  requestAnimationFrame(() => qs(selector)?.focus({ preventScroll: true }));
}

function ensureSanctuaryScene() {
  if (scene) return Promise.resolve(scene);
  if (sceneLoadPromise) return sceneLoadPromise;

  const canvas = qs("#sanctuary-canvas");
  const status = qs("#scene-loading-status");
  canvas?.setAttribute("aria-busy", "true");
  if (status) {
    status.hidden = false;
    status.textContent = "Loading the interactive 3D sanctuary…";
  }

  sceneLoadPromise = import("./sanctuary-scene.js?v=tour-10")
    .then(({ SanctuaryThreeScene }) => {
      scene = new SanctuaryThreeScene(canvas, {
        openArticle,
        isActive: () => currentView === "map" || currentView === "structure"
      });
      canvas?.removeAttribute("aria-busy");
      if (status) status.hidden = true;
      document.body.classList.add("scene-ready");
      if (currentView === "structure") scene.goTourStop(walkState.stop, true);
      return scene;
    })
    .catch(error => {
      sceneLoadPromise = undefined;
      canvas?.removeAttribute("aria-busy");
      if (status) {
        status.hidden = false;
        status.textContent = "The 3D view could not load. Please try again.";
      }
      console.error("Unable to load the 3D sanctuary", error);
      throw error;
    });

  return sceneLoadPromise;
}

function html(strings, ...values) {
  return strings.reduce((out, str, i) => out + str + (values[i] ?? ""), "");
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderAiCitations(citations = []) {
  if (!citations.length) return "";
  return html`
    <details class="ai-citations">
      <summary>${citations.length} ${citations.length === 1 ? "source" : "sources"}</summary>
      <ol>
        ${citations
          .map(citation => {
            const pages = citation.pages?.length
              ? ` · ${citation.pages.length === 1 ? "page" : "pages"} ${citation.pages.join(", ")}`
              : "";
            return `<li><span>${escapeHtml(citation.name)}</span>${escapeHtml(pages)}</li>`;
          })
          .join("")}
      </ol>
    </details>
  `;
}

function renderExplorerAi() {
  const root = qs("#ai-root");
  if (!root) return;

  const transcript = aiState.messages.length
    ? aiState.messages
        .map(
          message => html`
            <article class="ai-message ai-message--${message.role}">
              <span class="ai-message-label">${message.role === "user" ? "You" : "Explorer AI"}</span>
              <div class="ai-message-content">${
                message.role === "assistant"
                  ? renderAssistantMarkdown(message.content)
                  : renderUserMessage(message.content)
              }</div>
              ${message.role === "assistant" ? renderAiCitations(message.citations) : ""}
            </article>
          `
        )
        .join("")
    : html`
        <div class="ai-empty-state">
          <div class="ai-welcome">
            <h2>Where Would You Like to Begin?</h2>
          </div>
          <div class="ai-example-bubbles" aria-label="Example questions">
            <span class="ai-example-bubbles-label">Try asking</span>
            ${aiExamples.map(example => `<button type="button" data-ai-example="${escapeHtml(example)}">${escapeHtml(example)}</button>`).join("")}
          </div>
        </div>
      `;

  root.innerHTML = html`
    <section id="ai-transcript" class="ai-transcript" aria-live="polite" aria-busy="${aiState.asking}">
      ${transcript}
      ${
        aiState.asking
          ? `<article class="ai-message ai-message--assistant ai-message--loading">
              <span class="ai-message-label">Explorer AI</span>
              <div class="ai-loading-card">
                <span class="ai-loading-dots" aria-hidden="true"><span></span><span></span><span></span></span>
                <p>Preparing a thoughtful answer. Please allow 1–2 minutes.</p>
                <span class="visually-hidden">Explorer AI is generating an answer.</span>
              </div>
            </article>`
          : ""
      }
    </section>
    <div class="ai-composer-shell">
      ${
        aiState.messages.length
          ? `<button class="ai-clear-button" type="button" data-ai-clear>Start a new conversation</button>`
          : ""
      }
      <form id="ai-form" class="ai-form">
        <label class="visually-hidden" for="ai-question">Ask Explorer AI</label>
        <textarea id="ai-question" name="question" rows="2" maxlength="1200" placeholder="Ask a sanctuary question…">${escapeHtml(aiState.draft)}</textarea>
        <button class="ai-submit-button" type="submit" ${aiState.asking || !aiState.draft.trim() ? "disabled" : ""} aria-label="Send question">
          <span aria-hidden="true">↑</span>
        </button>
      </form>
      <p class="ai-note">AI can make mistakes. Verify important claims with Scripture and the cited sources.</p>
      ${aiState.error ? `<p class="ai-error" role="alert">${escapeHtml(aiState.error)}</p>` : ""}
    </div>
  `;

  requestAnimationFrame(() => {
    const transcriptElement = qs("#ai-transcript");
    if (transcriptElement) transcriptElement.scrollTop = transcriptElement.scrollHeight;
  });
}

async function askExplorerAi(question) {
  const content = String(question || "").trim();
  if (!content || aiState.asking) return;
  const requestHistory = aiState.history;
  const requestPayload = createExplorerAiPayload(content, requestHistory);
  if (!requestPayload) return;
  const controller = new AbortController();
  aiRequestController = controller;

  aiState = {
    ...aiState,
    messages: [...aiState.messages, { role: "user", content }],
    draft: "",
    asking: true,
    error: ""
  };
  renderExplorerAi();

  try {
    if (!explorerAiEndpoint) {
      throw new Error("Explorer AI needs its backend URL configured before it can answer.");
    }
    const response = await fetch(explorerAiEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestPayload),
      signal: controller.signal
    });
    const data = await response.json().catch(() => ({}));
    if (controller !== aiRequestController) return;
    const responseError = typeof data.error === "string"
      ? data.error
      : typeof data.detail === "string"
        ? data.detail
        : "Explorer AI is temporarily unavailable.";
    if (!response.ok) throw new Error(responseError);
    const reply = data.reply || data.answer || data.response;
    if (typeof reply !== "string" || !reply.trim()) {
      throw new Error("Explorer AI returned an empty answer. Please try again.");
    }
    const normalizedReply = reply.trim();
    const history = appendExplorerAiHistory(requestHistory, content, normalizedReply);
    if (!history) throw new Error("Explorer AI could not preserve this conversation. Please try again.");

    aiState = {
      ...aiState,
      messages: [
        ...aiState.messages,
        {
          role: "assistant",
          content: normalizedReply,
          citations: Array.isArray(data.citations) ? data.citations : []
        }
      ],
      history,
      asking: false,
      error: ""
    };
  } catch (error) {
    if (controller !== aiRequestController) return;
    aiState = {
      ...aiState,
      asking: false,
      error: error instanceof Error ? error.message : "Explorer AI is temporarily unavailable."
    };
  } finally {
    if (controller === aiRequestController) aiRequestController = null;
  }
  renderExplorerAi();
}

function setEditableText(element, value) {
  const leadingIcon = element.firstElementChild?.getAttribute("aria-hidden") === "true" ? element.firstElementChild : null;
  if (!leadingIcon) {
    element.textContent = value;
    return;
  }
  [...element.childNodes].forEach(node => {
    if (node !== leadingIcon) node.remove();
  });
  element.append(document.createTextNode(` ${value}`));
}

function refreshDynamicFooterText() {
  document.querySelectorAll("[data-mbe-year]").forEach(node => {
    node.textContent = new Date().getFullYear();
  });
}

function applySiteCopy() {
  if (siteCopy.document?.title) document.title = siteCopy.document.title;
  const description = qs('meta[name="description"]');
  if (description && siteCopy.document?.description) {
    description.setAttribute("content", siteCopy.document.description);
  }

  siteCopy.attributes?.forEach(({ selector, name, value }) => {
    qsa(selector).forEach(element => element.setAttribute(name, value));
  });

  siteCopy.html?.forEach(({ selector, value }) => {
    qsa(selector).forEach(element => {
      element.innerHTML = value;
    });
  });

  siteCopy.text?.forEach(({ selector, value }) => {
    qsa(selector).forEach(element => setEditableText(element, value));
  });

  siteCopy.buttonLabels?.forEach(({ selector, value }) => {
    qsa(selector).forEach(element => setEditableText(element, value));
  });

  refreshDynamicFooterText();
}

function renderRitualStudyDetail(targetSelector, item) {
  qs(targetSelector).innerHTML = html`
    <header>
      <div>
        <span class="offering-badge">${item.badge}</span>
        <h2>${item.title}</h2>
        <p class="source-line">${item.text}</p>
        <p class="offering-summary">${item.summary}</p>
      </div>
      <span class="offering-icon" aria-hidden="true">${item.icon}</span>
    </header>
    <div class="offering-columns">
      ${item.columns.map(([title, text]) => `<article><h3>${title}</h3><p>${text}</p></article>`).join("")}
    </div>
    <div class="offering-ritual">
      <h3>Ritual Form: Distinctive Logic</h3>
      <div class="ritual-grid">
        ${item.ritualForm.map(([title, text]) => `<article><strong>${title}</strong><p>${text}</p></article>`).join("")}
      </div>
    </div>
  `;
}

function renderMinistry(activeId = "sacrifices") {
  const activeView = ministryViews.find(view => view.id === activeId) || ministryViews[0];
  ministryState.active = activeView.id;

  qs("#ministry-content").innerHTML = html`
    <div class="ministry-switcher" role="group" aria-label="Sanctuary ministry sections">
      ${ministryViews
        .map(view => {
          return html`
            <button
              type="button"
              class="ministry-switch-card ${view.id === activeView.id ? "active" : ""}"
              data-ministry-view="${view.id}"
              aria-pressed="${view.id === activeView.id ? "true" : "false"}"
            >
              <span class="ministry-icon ministry-icon--${view.id}" aria-hidden="true"></span>
              <strong>${view.title}</strong>
              <small>${view.subtitle}</small>
            </button>
          `;
        })
        .join("")}
    </div>

    <div class="ministry-panel" data-active-ministry="${activeView.id}">
      ${
        activeView.id === "sacrifices"
          ? html`
              <div class="ministry-subintro">
                <p class="eyebrow">Leviticus 1-7</p>
                <h2>The Sacrificial System</h2>
                <p>The five major offerings: what they pictured, how they pointed to Christ, and what they mean today.</p>
              </div>
              <div id="offering-tabs" class="offering-tabs" role="group" aria-label="Sacrificial offerings"></div>
              <article id="offering-detail" class="offering-detail"></article>
            `
          : ""
      }
      ${
        activeView.id === "specialCeremonies"
          ? html`
              <div class="ministry-subintro">
                <p class="eyebrow">Special rites and restorations</p>
                <h2>Special Sacrifices and Ceremonies</h2>
                <p>Less familiar sanctuary rites that show how God cleansed, consecrated and restored His people and marked them as His own.</p>
              </div>
              <div id="special-ceremony-tabs" class="offering-tabs special-ceremony-tabs" role="group" aria-label="Special sacrifices and ceremonies"></div>
              <article id="special-ceremony-detail" class="offering-detail special-ceremony-detail"></article>
            `
          : ""
      }
      ${
        activeView.id === "services"
          ? html`
              <div class="ministry-subintro">
                <p class="eyebrow">Daily and yearly ministry</p>
                <h2>Services of the Sanctuary</h2>
                <p>The sanctuary rhythm teaches confession, mediation, transfer of sin, cleansing, judgment, and final restoration.</p>
              </div>
              <div id="services-content"></div>
            `
          : ""
      }
    </div>
  `;

  if (activeView.id === "sacrifices") renderOfferingTabs();
  if (activeView.id === "specialCeremonies") renderSpecialCeremonyTabs();
  if (activeView.id === "services") renderServices();
}

function renderOfferingTabs(activeId = offerings[0].id) {
  qs("#offering-tabs").innerHTML = offerings
    .map(
      offering => `<button type="button" class="${offering.id === activeId ? "active" : ""}" data-offering="${offering.id}" aria-pressed="${offering.id === activeId ? "true" : "false"}">${offering.tab}</button>`
    )
    .join("");
  renderOfferingDetail(activeId);
}

function renderOfferingDetail(id) {
  const offering = offerings.find(item => item.id === id) || offerings[0];
  renderRitualStudyDetail("#offering-detail", offering);
}

function renderSpecialCeremonyTabs(activeId = specialCeremonies[0].id) {
  qs("#special-ceremony-tabs").innerHTML = specialCeremonies
    .map(
      ceremony =>
        `<button type="button" class="${ceremony.id === activeId ? "active" : ""}" data-special-ceremony="${ceremony.id}" aria-pressed="${ceremony.id === activeId ? "true" : "false"}">${ceremony.tab}</button>`
    )
    .join("");
  renderSpecialCeremonyDetail(activeId);
}

function renderSpecialCeremonyDetail(id) {
  const ceremony = specialCeremonies.find(item => item.id === id) || specialCeremonies[0];
  renderRitualStudyDetail("#special-ceremony-detail", ceremony);
}

function renderServices(activeId = serviceStudies[0].id || "daily") {
  const activeService = serviceStudies.find(service => service.id === activeId) || serviceStudies[0];
  qs("#services-content").innerHTML = html`
    <div class="service-tabs" role="group" aria-label="Sanctuary services">
      ${serviceStudies.map(service => `<button type="button" class="${service.id === activeService.id ? "active" : ""}" data-service="${service.id}" aria-pressed="${service.id === activeService.id ? "true" : "false"}">${service.tab}</button>`).join("")}
    </div>
    <article class="service-study-card">
      <header>
        <span class="offering-badge">${activeService.label}</span>
        <h2>${activeService.title}</h2>
        <p>${activeService.summary}</p>
      </header>
      <div class="service-study-layout">
        <div class="service-flow">
          <h3>What Happened</h3>
          ${activeService.steps
            .map(([title, text], index) => `<section><span>${String(index + 1).padStart(2, "0")}</span><div><h4>${title}</h4><p>${text}</p></div></section>`)
            .join("")}
        </div>
        <aside class="service-typology">
          <h3>The Typology</h3>
          ${activeService.typology.map(([title, text]) => `<div><h4>${title}</h4><p>${text}</p></div>`).join("")}
          <p class="source-line">${activeService.texts}</p>
        </aside>
      </div>
    </article>
  `;
}

function renderPriestlyAttire() {
  const total = attireStory.reduce((sum, chapter) => sum + chapter.garments.length, 0);
  let count = 0;
  const step = (chapter, id, index) => {
    const garment = attireById[id];
    count += 1;
    const dressed = chapter.id === "high" ? chapter.garments.slice(0, index + 1).join(" ") : "";
    return html`
      <article class="dress-step" data-figure="${chapter.figure}" data-garment="${id}" data-dressed="${dressed}" data-count="${count}">
        <div class="dress-card">
          <p class="dress-num">${pad2(count)}<span>${chapter.label}</span></p>
          <h3>${garment.name}</h3>
          <p class="dress-short">${garment.shortMeaning}</p>
          <p class="dress-body">${garment.description}</p>
          <p class="dress-ref">${garment.scripture.replace(/^KJV references:\s*/, "")}</p>
          <details class="dress-more">
            <summary>What it means</summary>
            <div class="dress-more-body">
              <div><h4>What It Meant</h4><p>${garment.meaning}</p></div>
              <div><h4>How It Points to Christ</h4><p>${garment.typology}</p></div>
              <div><h4>For Us</h4><p>${garment.application}</p></div>
            </div>
          </details>
        </div>
      </article>
    `;
  };

  qs("#attire-content").innerHTML = html`
    <div class="dress">
      <div class="dress-stage">
        <div class="dress-studio">
          <canvas id="attire-canvas" role="img" aria-label="Three-dimensional figure of the priest, dressed in the garments you are reading about"></canvas>
        </div>
        <p class="dress-count" aria-hidden="true"><strong id="dress-count"></strong><span id="dress-count-of"></span></p>
      </div>
      <div class="dress-steps">
        ${attireStory
          .map(
            chapter => html`
              <section class="dress-chapter" data-figure="${chapter.figure}" data-garment="whole" aria-labelledby="dress-${chapter.id}">
                <p class="dress-kicker">${chapter.label}</p>
                <h2 id="dress-${chapter.id}">${chapter.title}</h2>
                <p>${chapter.intro}</p>
              </section>
              ${chapter.garments.map((id, index) => step(chapter, id, index)).join("")}
            `
          )
          .join("")}
      </div>
    </div>
  `;
  qs("#dress-count-of").dataset.total = pad2(total);
}

// Show the reader's current place on the 3D figure.
function applyAttireState(instant = false) {
  if (!attireStage) return;
  attireStage.setFigure(attireState.figure);
  if (attireState.figure === "high") {
    attireStage.dressUpTo([...new Set(attireState.dressed.map(id => attireLayerOf[id]).filter(Boolean))]);
  }
  attireStage.focus(attireState.garment, { instant });
}

function ensureAttireStage() {
  if (attireStage) return Promise.resolve(attireStage);
  if (attireStageLoad) return attireStageLoad;
  const canvas = qs("#attire-canvas");
  attireStageLoad = import("./attire-stage.js?v=7")
    .then(({ createStage }) => {
      const narrow = window.matchMedia("(max-width: 860px)");
      attireStage = createStage(canvas, {
        isActive: () => currentView === "attire",
        // on a phone the cards rise over the lower half of the figure, so the garment sits high
        offsetY: () => (narrow.matches ? (attireState.garment === "whole" ? 0.15 : 0.42) : 0)
      });
      document.body.classList.add("attire-ready");
      applyAttireState(true);
      return attireStage;
    })
    .catch(error => {
      attireStageLoad = undefined;
      console.error("Priestly attire figure failed to load", error);
      throw error;
    });
  return attireStageLoad;
}

function bindAttire() {
  const countEl = qs("#dress-count");
  const countOf = qs("#dress-count-of");
  const narrow = window.matchMedia("(max-width: 860px)");
  const arrive = target => {
    qsa(".dress-step.is-here").forEach(item => item.classList.remove("is-here"));
    target.classList.add("is-here");
    attireState = {
      figure: target.dataset.figure,
      garment: target.dataset.garment,
      dressed: target.dataset.dressed ? target.dataset.dressed.split(" ") : []
    };
    const number = target.dataset.count;
    countEl.textContent = number ? pad2(number) : "";
    countOf.textContent = number ? ` of ${countOf.dataset.total}` : "";
    applyAttireState();
  };
  // The "here" line sits where the reader's eye is: mid-screen beside the figure, low on a phone
  // under it. Whichever chapter or card crosses that line is the reader's place.
  const items = qsa("#attire .dress-chapter, #attire .dress-step");
  let current = null;
  const check = () => {
    const line = window.innerHeight * (narrow.matches ? 0.74 : 0.5);
    const here = items.find(item => {
      const box = item.getBoundingClientRect();
      return box.top <= line && box.bottom > line;
    });
    if (here && here !== current) {
      current = here;
      arrive(here);
    }
  };
  // observing each item's edges tells us when to look again, without a scroll listener
  const thresholds = Array.from({ length: 21 }, (_, index) => index / 20);
  const observer = new IntersectionObserver(check, { threshold: thresholds });
  items.forEach(item => observer.observe(item));
}

function renderFeastTabs(activeId = feasts[0].id) {
  qs("#feast-tabs").innerHTML = feasts
    .map(feast => `<button type="button" class="${feast.id === activeId ? "active" : ""}" data-feast="${feast.id}" aria-pressed="${feast.id === activeId ? "true" : "false"}">${feast.name}</button>`)
    .join("");
  renderFeastDetail(activeId);
}

function renderFeastProcedure(feast) {
  return html`
    <section class="feast-procedure-visual">
      <div class="feast-section-heading">
        <span>Ritual sequence</span>
        <h3>Procedure Flow</h3>
        <p>${feast.procedure}</p>
      </div>
      <div class="procedure-flow">
        ${feast.procedureSteps
          .map(
            (step, index) => html`
              <article class="procedure-step">
                <span class="procedure-step-number">${String(index + 1).padStart(2, "0")}</span>
                <span class="procedure-step-icon" aria-hidden="true">${feastProcedureIcons[step.icon] || iconSvg.shield}</span>
                <h4>${step.title}</h4>
                <p>${step.detail}</p>
              </article>
            `
          )
          .join("")}
      </div>
    </section>
  `;
}

function renderFeastDetail(id) {
  const feast = feasts.find(item => item.id === id) || feasts[0];
  const scholarQuotes = Array.isArray(feast.scholar?.quotes)
    ? feast.scholar.quotes
    : [{ quote: feast.scholar.quote, source: feast.scholar.source, insight: feast.scholar.note }];
  const feastRoot = qs("#feast-detail");
  feastRoot.style.setProperty("--feast-accent", feast.accent || "#d79b2f");

  feastRoot.innerHTML = html`
    <header class="feast-hero">
      <div>
        <span class="feast-season">${feast.season}</span>
        <h2>${feast.name}</h2>
        <p class="feast-movement">${feast.movement}</p>
        <div class="feast-meta">
          <span>${feast.date}</span>
          <span>${feast.texts}</span>
        </div>
      </div>
      <span class="feast-icon" aria-hidden="true">${iconSvg.calendar || iconSvg.clock}</span>
    </header>
    ${renderFaqContextLink(
      "feasts-keep",
      "Should Christians keep the feasts?",
      "Study the Adventist answer: the feasts are not binding as covenant law, yet they still teach a great deal about Christ."
    )}
    ${
      feast.id === "atonement"
        ? html`
            ${renderStudyContextLink(
              "1844 Focus",
              "Open the Daniel 8:14 study",
              "See how the Day of Atonement pattern becomes the antitypical cleansing of the heavenly sanctuary.",
              "focus1844"
            )}
            ${renderFaqContextLink(
              "investigative-judgment",
              "How does this connect to the investigative judgment?",
              "Trace the Day of Atonement pattern into Daniel 8:14, Hebrews, and Christ's present heavenly ministry."
            )}
          `
        : ""
    }
    ${renderFeastProcedure(feast)}
    <div class="feast-meaning-grid">
      <section class="feast-meaning-card">
        <span class="feast-card-kicker">Why it mattered</span>
        <h3>Special Significance</h3>
        <p>${feast.significance}</p>
      </section>
      <section class="feast-meaning-card feast-fulfillment">
        <span class="feast-card-kicker">Where it points</span>
        <h3>Typology and Fulfillment</h3>
        <p>${feast.fulfillment}</p>
      </section>
    </div>
    <section class="scholar-note feast-scholar">
      <span class="scholar-kicker">Curated scholarly insights</span>
      <div class="scholar-quote-list">
        ${scholarQuotes
          .map(
            item => html`
              <figure>
                <blockquote>"${item.quote}"</blockquote>
                <figcaption>${item.source}</figcaption>
                <p>${item.insight}</p>
              </figure>
            `
          )
          .join("")}
      </div>
    </section>
  `;
}

function renderFaqContextLink(id, title, text) {
  return html`
    <aside class="faq-context-link">
      <div>
        <span>Related FAQ</span>
        <strong>${title}</strong>
        <p>${text}</p>
      </div>
      <button type="button" data-faq-open="${id}">Read Study</button>
    </aside>
  `;
}

function renderStudyContextLink(kicker, title, text, view) {
  return html`
    <aside class="faq-context-link">
      <div>
        <span>${kicker}</span>
        <strong>${title}</strong>
        <p>${text}</p>
      </div>
      <button type="button" data-view="${view}">Open Study</button>
    </aside>
  `;
}

function renderFaq(activeId = faqState.articleId || "feasts-keep") {
  const root = qs("#faq-root");
  if (!root) return;
  const activeArticle = faqArticleMap[activeId] || polishedFaqArticles[0];
  faqState.articleId = activeArticle.id;

  root.innerHTML = html`
    <div class="faq-picker" aria-label="FAQ article selector">
      <div class="faq-picker-copy">
        <span>Choose a study</span>
        <strong>${activeArticle.title}</strong>
      </div>
      <label class="faq-picker-control">
        <span>Question</span>
        <select data-faq-select aria-label="Choose FAQ article">
          ${polishedFaqArticles
            .map(
              article => html`
                <option value="${article.id}" ${article.id === activeArticle.id ? "selected" : ""}>
                  ${article.category}: ${article.title}
                </option>
              `
            )
            .join("")}
        </select>
      </label>
    </div>
    <div class="faq-layout faq-layout--dropdown">
      ${renderFaqArticle(activeArticle)}
    </div>
  `;
}

function faqSectionId(articleId, index) {
  return `faq-${articleId}-section-${index + 1}`;
}

function renderFaqArticle(article) {
  const tocItems = article.sections.map((section, index) => ({
    id: faqSectionId(article.id, index),
    number: String(index + 1).padStart(2, "0"),
    heading: section.heading.replace(/^\d+\.\s*/, "")
  }));

  return html`
    <article class="faq-reader faq-article-shell">
      <header class="faq-reader-header">
        <span class="faq-category">${article.category}</span>
        <h2 tabindex="-1">${article.title}</h2>
        <p>${article.subtitle}</p>
        <div class="faq-key-texts" aria-label="Key Bible passages">
          ${article.keyTexts.map(text => `<span>${text}</span>`).join("")}
        </div>
      </header>

      <section class="faq-short-answer">
        <span>Short answer</span>
        <p>${article.summary}</p>
      </section>

      ${
        article.quickAnswer
          ? html`
              <section class="faq-at-glance" aria-label="At a glance">
                <h3>At a Glance</h3>
                <div>
                ${article.quickAnswer
                  .map(
                    point => html`
                      <article>
                        <span>${point.label}</span>
                        <p>${point.text}</p>
                      </article>
                    `
                  )
                  .join("")}
                </div>
              </section>
            `
          : ""
      }

      <div class="faq-article-main">
        <nav class="faq-article-toc" aria-label="In this article">
          <span>In this article</span>
          ${tocItems
            .map(
              item => html`
                <button type="button" data-faq-jump="${item.id}">
                  <small>${item.number}</small>
                  ${item.heading}
                </button>
              `
            )
            .join("")}
        </nav>

        <div class="faq-article-body">
          ${article.sections
            .map(
              (section, index) => html`
                <section class="faq-article-section" id="${faqSectionId(article.id, index)}">
                  <div class="faq-section-marker">${String(index + 1).padStart(2, "0")}</div>
                  <h3>${section.heading.replace(/^\d+\.\s*/, "")}</h3>
                  <p>${section.body}</p>
                </section>
              `
            )
            .join("")}
        </div>
      </div>

      ${renderFaqRelatedLinks(article)}
    </article>
  `;
}

function renderFaqRelatedLinks(article) {
  if (!article.relatedLinks?.length) return "";
  return html`
    <section class="faq-related-links" aria-label="Related study links">
      <span>Related studies</span>
      <div>
        ${article.relatedLinks
          .map(link => {
            const attrs = link.faq
              ? `data-faq-open="${link.faq}"`
              : link.feast
                ? `data-view="${link.view}" data-feast-link="${link.feast}"`
                : `data-view="${link.view}"`;
            return `<button type="button" ${attrs}>${link.label}</button>`;
          })
          .join("")}
      </div>
    </section>
  `;
}

function renderChronicles() {
  const root = qs("#chronicles-root");
  if (!root) return;

  if (chronicleState.storyId) {
    renderChronicleDeck(root);
    return;
  }

  if (chronicleState.perspective) {
    renderChronicleServiceChoice(root);
    return;
  }

  renderChroniclePerspectiveChoice(root);
}

function renderChroniclePerspectiveChoice(root) {
  root.innerHTML = html`
    <div class="chronicle-opening chronicle-opening--choices">
      <div class="chronicle-choice-grid chronicle-choice-grid--perspectives">
        ${Object.entries(chroniclePerspectiveInfo)
          .map(
            ([id, item]) => html`
              <button type="button" class="chronicle-choice-card chronicle-choice-card--${id}" data-chronicle-perspective="${id}">
                <span class="chronicle-choice-icon" aria-hidden="true">${id === "priest" ? iconSvg.flame : iconSvg.users}</span>
                <span class="chronicle-card-kicker">${item.label}</span>
                <strong>${item.title}</strong>
                <small>${item.text}</small>
              </button>
            `
          )
          .join("")}
      </div>
    </div>
  `;
}

function renderChronicleServiceChoice(root) {
  const perspective = chroniclePerspectiveInfo[chronicleState.perspective];
  const stories = chronicleStories.filter(story => story.perspective === chronicleState.perspective);
  root.innerHTML = html`
    <div class="chronicle-service-select">
      <button type="button" class="chronicle-back-link" data-chronicle-back="perspectives">
        <span aria-hidden="true">${iconSvg.chevronLeft}</span>
        Back to perspectives
      </button>
      <div class="chronicle-opening-copy">
        <span class="offering-badge">${perspective.label}</span>
        <h2>Choose the Service</h2>
        <p>${perspective.text}</p>
      </div>
      <div class="chronicle-choice-grid chronicle-choice-grid--services">
        ${stories
          .map(story => {
            const isDaily = story.serviceType === "daily";
            const serviceTitle = isDaily ? "The Daily Ministry" : "Yom Kippur";
            const serviceText = isDaily
              ? "The routine of grace and blood."
              : "The Day of Atonement.";
            return html`
              <button type="button" class="chronicle-choice-card chronicle-choice-card--service chronicle-choice-card--${isDaily ? "daily" : "atonement"}" data-chronicle-story="${story.id}">
                <span class="chronicle-choice-icon" aria-hidden="true">${isDaily ? iconSvg.sun : iconSvg.clock}</span>
                <span class="chronicle-card-kicker">${story.serviceLabel}</span>
                <strong>${serviceTitle}</strong>
                <small>${serviceText}</small>
              </button>
            `;
          })
          .join("")}
      </div>
    </div>
  `;
}

function renderChronicleDeck(root) {
  const story = chronicleStoryMap[chronicleState.storyId];
  if (!story) {
    chronicleState.storyId = null;
    renderChronicles();
    return;
  }

  const index = Math.max(0, Math.min(story.scenes.length - 1, chronicleState.sceneIndex));
  chronicleState.sceneIndex = index;
  const sceneData = story.scenes[index];
  const companion = getChronicleCompanion(story.id, index);
  const progress = Math.round(((index + 1) / story.scenes.length) * 100);
  const previousDisabled = index === 0 ? "disabled" : "";
  const nextDisabled = index === story.scenes.length - 1 ? "disabled" : "";

  root.innerHTML = html`
    <article class="chronicle-deck" style="--chronicle-progress: ${progress}%">
      <header class="chronicle-deck-header">
        <div>
          <span class="offering-badge">${story.serviceLabel}</span>
          <h2>${story.title}</h2>
          <p>${story.subtitle}</p>
        </div>
        <div class="chronicle-deck-actions">
          <button type="button" class="btn btn--solid" data-chronicle-watch>Watch in 3D</button>
          <button type="button" class="ghost-button" data-chronicle-back="services">Choose another path</button>
        </div>
      </header>

      <div class="chronicle-progress-rail" aria-label="Story progress">
        <div class="chronicle-progress-track" aria-hidden="true"></div>
        <div class="chronicle-progress-markers">
          ${story.scenes
            .map(
              (item, markerIndex) => html`
                <button
                  type="button"
                  class="${markerIndex === index ? "active" : ""}"
                  data-chronicle-scene="${markerIndex}"
                  aria-label="Open scene ${markerIndex + 1}: ${item.title}"
                >
                  ${markerIndex + 1}
                </button>
              `
            )
            .join("")}
        </div>
      </div>

      <div class="chronicle-scene-layout">
        <button type="button" class="chronicle-side-arrow chronicle-side-arrow--prev" data-chronicle-prev aria-label="Previous scene" ${previousDisabled}>
          ${iconSvg.chevronLeft}
        </button>
        <section class="chronicle-story-panel chronicle-story-panel--text-only">
          <p class="chronicle-time">${sceneData.timeLabel} <span>Scene ${index + 1} of ${story.scenes.length}</span></p>
          <h3 tabindex="-1">${sceneData.title}</h3>
          <p class="chronicle-narrative">${sceneData.narrative}</p>
          <div class="chronicle-companion-notes">
            <aside class="chronicle-companion chronicle-companion--promise">
              <strong>Promise in this moment</strong>
              <p>${companion.promise}</p>
            </aside>
            <aside class="chronicle-companion chronicle-companion--meaning">
              <strong>Sanctuary meaning</strong>
              <p>${companion.meaning}</p>
            </aside>
          </div>
          <p class="chronicle-scripture">${sceneData.scripture}</p>
        </section>
        <button type="button" class="chronicle-side-arrow chronicle-side-arrow--next" data-chronicle-next aria-label="Next scene" ${nextDisabled}>
          ${iconSvg.chevronRight}
        </button>
      </div>
    </article>
  `;
}

function setChronicleScene(index) {
  const story = chronicleStoryMap[chronicleState.storyId];
  if (!story) return;
  chronicleState.sceneIndex = Math.max(0, Math.min(story.scenes.length - 1, index));
  renderChronicles();
  focusAfterRender(`[data-chronicle-scene="${chronicleState.sceneIndex}"]`);
}

function renderFocusHeroChain() {
  return html`
    <div class="focus-hero-chain" aria-label="Sanctuary cleansing logic chain">
      ${focusHeroChain
        .map(
          (item, index) => html`
            <div class="focus-chain-step">
              <span>${index + 1}</span>
              <strong>${item.title}</strong>
              <small>${item.text}</small>
            </div>
          `
        )
        .join("")}
    </div>
  `;
}

function renderFocusLogicFlow() {
  return html`
    <section class="focus-logic-section" aria-labelledby="focus-logic-title">
      <div class="focus-section-heading">
        <span class="offering-badge">Sanctuary logic flow</span>
        <h3 id="focus-logic-title">Why a Sanctuary Needs Cleansing</h3>
        <p>
          The daily service dealt with the sinner's guilt, and it also taught that sin leaves a record
          that God must finally remove. Daniel 8:14 uses that Day-of-Atonement logic and lifts it
          to Christ's heavenly ministry.
        </p>
      </div>
      <div class="focus-logic-grid">
        ${focusLogicSteps
          .map(
            step => html`
              <article class="focus-logic-card">
                <div class="focus-logic-icon" aria-hidden="true">${iconSvg[step.icon] || iconSvg.shield}</div>
                <span>${step.kicker}</span>
                <h4>${step.title}</h4>
                <p>${step.text}</p>
              </article>
            `
          )
          .join("")}
      </div>
    </section>
  `;
}

function renderFocusDanielLink() {
  return html`
    <section class="focus-daniel-link-section" aria-labelledby="focus-daniel-link-title">
      <div class="focus-section-heading">
        <span class="offering-badge">Daniel 8 and Daniel 9</span>
        <h3 id="focus-daniel-link-title">Why Both Prophecies Begin in 457 BC</h3>
        <p>
          Daniel 8 gives the problem and the long time period. Daniel 9 gives the missing starting
          point. Read together, they show that the 70 weeks are the first portion cut
          off from the 2,300 years.
        </p>
      </div>

      <div class="focus-daniel-bridge" aria-label="Daniel 8 to Daniel 9 explanation bridge">
        <article>
          <span>Daniel 8</span>
          <h4>Vision Given, Time Unresolved</h4>
          <p>
            Daniel hears about 2,300 days and the cleansing of the sanctuary, but he ends the chapter
            saying he still does not understand the vision.
          </p>
        </article>
        <div class="focus-bridge-connector" aria-hidden="true">
          <span>Gabriel returns</span>
          <strong>same vision explained</strong>
        </div>
        <article>
          <span>Daniel 9</span>
          <h4>Starting Point Supplied</h4>
          <p>
            Gabriel tells Daniel to consider the vision, then gives the 70 weeks and names the decree
            to restore Jerusalem as the beginning marker.
          </p>
        </article>
      </div>

      <div class="focus-link-grid">
        ${focusDanielLinkSteps
          .map(
            (step, index) => html`
              <article class="focus-link-step">
                <span>${index + 1}</span>
                <small>${step.reference}</small>
                <h4>${step.title}</h4>
                <p>${step.text}</p>
              </article>
            `
          )
          .join("")}
      </div>

      <article class="focus-shared-start-card">
        <span>Same starting date</span>
        <h4>The 70 Weeks Are the First Explained Portion of the 2,300 Years</h4>
        <p>
          Daniel 9:24 says the 70 weeks are determined for Daniel's people. In this Adventist reading,
          "determined" carries the idea of being cut off or allotted from the larger time vision.
          Since Daniel 9:25 gives the start as the decree to restore and rebuild Jerusalem, that same
          457 BC decree starts both clocks: 490 years to AD 34, and 2,300 years to 1844.
        </p>
      </article>
    </section>
  `;
}

function renderFocusProphecyChart(activeMilestone) {
  return html`
    <section class="focus-timeline-section" aria-labelledby="focus-timeline-title">
      <div class="focus-section-heading">
        <span class="offering-badge">Prophecy date chart</span>
        <h3 id="focus-timeline-title">From 457 BC to Christ's Final Ministry</h3>
        <p>
          Daniel 8 gives the 2,300 years. Daniel 9 gives the shared starting point. Jesus confirms
          the 70-week portion, and that gives us confidence that the full timeline reaches 1844.
        </p>
      </div>

      <div class="focus-prophecy-chart focus-prophecy-chart--visual" aria-label="Prophecy date chart">
        ${focusChartSegments
          .map(
            segment => html`
              <div class="focus-chart-row">
                <span class="focus-chart-label">${segment.label}</span>
                <div
                  class="focus-chart-bar"
                  style="--bar-left: ${segment.left}; --bar-width: ${segment.width}; --bar-fill: ${segment.fill};"
                >
                  <span>${segment.range}</span>
                </div>
              </div>
            `
          )
          .join("")}
      </div>

      <div class="focus-timeline" role="group" aria-label="Daniel 8:14 prophecy timeline">
        ${focusTimeline
          .map(
            item => html`
              <button
                type="button"
                class="${item.id === activeMilestone.id ? "active" : ""}"
                data-focus-milestone="${item.id}"
                aria-pressed="${item.id === activeMilestone.id ? "true" : "false"}"
              >
                <i aria-hidden="true"></i>
                <strong>${item.date}</strong>
                <span>${item.label}</span>
              </button>
            `
          )
          .join("")}
      </div>

      <article class="focus-milestone-detail">
        <span>${activeMilestone.date}</span>
        <h4>${activeMilestone.title}</h4>
        <p>${activeMilestone.explanation}</p>
        <p><strong>Why it matters:</strong> ${activeMilestone.meaning}</p>
        <small>${activeMilestone.scripture}</small>
      </article>
    </section>
  `;
}

function renderFocusAssuranceDashboard() {
  return html`
    <section class="focus-assurance-section" aria-labelledby="focus-assurance-title">
      <div class="focus-section-heading">
        <span class="offering-badge">Assurance dashboard</span>
        <h3 id="focus-assurance-title">The Judgment Is Serious, but It Is Good News in Christ</h3>
        <p>
          The sanctuary message points beginners away from anxious self-examination
          and toward Jesus, the Lamb who died and the Priest who lives for them.
        </p>
      </div>
      <div class="focus-assurance-grid">
        ${focusAssuranceCards
          .map(
            card => html`
              <article class="focus-aid-card">
                <div class="focus-assurance-icon" aria-hidden="true">${iconSvg[card.icon] || iconSvg.shield}</div>
                <h3>${card.title}</h3>
                <p>${card.text}</p>
              </article>
            `
          )
          .join("")}
      </div>
    </section>
  `;
}

function renderFocus1844(activeId = "1844") {
  const root = qs("#focus-content");
  if (!root) return;

  const activeMilestone = focusTimeline.find(item => item.id === activeId) || focusTimeline.find(item => item.id === "1844") || focusTimeline[0];
  root.innerHTML = html`
    <div class="focus-study-hero focus-study-hero--visual">
      <div class="focus-hero-copy">
        <span class="offering-badge">Beginner study</span>
        <h2>Daniel 8:14 in Plain Language</h2>
        <p>
          "Then shall the sanctuary be cleansed" means that Jesus carries His work on the sin
          problem past forgiveness. The cross provides the sacrifice, and His heavenly ministry
          applies that victory, cleanses the record, and prepares His people for restoration.
        </p>
      </div>
      <aside class="focus-verse-card" aria-label="Daniel 8:14 KJV phrase">
        <span>Daniel 8:14</span>
        <strong>"then shall the sanctuary be cleansed."</strong>
        <small>KJV phrase</small>
      </aside>
      ${renderFocusHeroChain()}
    </div>

    ${renderFocusLogicFlow()}
    ${renderFocusDanielLink()}
    ${renderFocusProphecyChart(activeMilestone)}
    ${renderFocusAssuranceDashboard()}
    ${renderFaqContextLink(
      "investigative-judgment",
      "Is the investigative judgment biblical?",
      "See the full Bible study connecting Daniel 7, Daniel 8:14, Daniel 9, Leviticus 16, Hebrews, and Revelation 14."
    )}
  `;
}

function articleKeyTexts(article) {
  if (article.keyTexts) return article.keyTexts;
  return article.citations.trim();
}

function articleGlanceItems(article) {
  return article.atAGlance || [
    { label: "Phase", value: article.phase },
    { label: "Focus", value: article.subtitle },
    { label: "Study", value: "Structure, ritual use, fulfillment, and response." }
  ];
}

function articleSectionIcon(name) {
  const icons = {
    structure: html`
      <svg viewBox="0 0 24 24" focusable="false">
        <rect x="3" y="3" width="18" height="18" rx="2"></rect>
        <path d="M3 9h18"></path>
        <path d="M9 21V9"></path>
      </svg>
    `,
    layers: html`
      <svg viewBox="0 0 24 24" focusable="false">
        <path d="m12.83 2.18 8.58 3.9a1 1 0 0 1 0 1.83l-8.58 3.91a2 2 0 0 1-1.66 0L2.6 7.91a1 1 0 0 1 0-1.83l8.58-3.9a2 2 0 0 1 1.66 0Z"></path>
        <path d="m22 12.5-9.17 4.17a2 2 0 0 1-1.66 0L2 12.5"></path>
        <path d="m22 17.5-9.17 4.17a2 2 0 0 1-1.66 0L2 17.5"></path>
      </svg>
    `,
    route: html`
      <svg viewBox="0 0 24 24" focusable="false">
        <circle cx="6" cy="19" r="3"></circle>
        <path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"></path>
        <circle cx="18" cy="5" r="3"></circle>
      </svg>
    `,
    cross: html`
      <svg viewBox="0 0 24 24" focusable="false">
        <path d="M10 2h4v8h8v4h-8v8h-4v-8H2v-4h8V2Z"></path>
      </svg>
    `,
    check: html`
      <svg viewBox="0 0 24 24" focusable="false">
        <circle cx="12" cy="12" r="9"></circle>
        <path d="m8 12 2.5 2.5L16 9"></path>
      </svg>
    `
  };

  return icons[name] || icons.structure;
}

function articleSection(title, icon, content, extraClass = "") {
  return html`
    <section class="article-section ${extraClass}">
      <h2><span class="section-glyph" aria-hidden="true">${articleSectionIcon(icon)}</span>${title}</h2>
      ${content}
    </section>
  `;
}

function articleStepList(items, className = "") {
  return html`
    <ol class="article-step-list ${className}">
      ${items.map((item, index) => `<li><span>${index + 1}</span><p>${item}</p></li>`).join("")}
    </ol>
  `;
}

function articleTemplate(article) {
  const meaningSection = article.meaning
    ? articleSection(
        "Color and Material Meaning",
        "layers",
        html`
        <div class="meaning-grid">
          ${article.meaning
            .map(
              item => html`
                <article class="meaning-card">
                  <strong>${item.term}</strong>
                  <p>${item.text}</p>
                </article>
              `
            )
            .join("")}
        </div>
      `,
        "article-section-wide"
      )
    : "";
  const summary = article.summary || `${article.title} belongs to the ${article.phase} and teaches ${article.subtitle.toLowerCase()} within the sanctuary path.`;
  const glance = articleGlanceItems(article);

  return html`
    <article class="article-reader" style="--article-gradient: ${article.color};">
      <header class="article-compact-header">
        <div class="article-title-lockup">
          <span class="article-header-icon" aria-hidden="true">${article.icon}</span>
          <div>
            <p class="article-eyebrow">${article.phase}</p>
            <h1 id="dialog-title">${article.title}</h1>
            <p class="article-subtitle">${article.subtitle}</p>
          </div>
        </div>
        <p class="article-key-texts"><strong>Key texts:</strong> ${articleKeyTexts(article)}</p>
      </header>

      <div class="article-body">
        <section class="article-summary-row">
          <article class="article-summary-card">
            <span>Why This Article Matters</span>
            <p>${summary}</p>
          </article>
          <div class="article-glance-list" aria-label="At a glance">
            ${glance
              .map(item => `<span><strong>${item.label}</strong>${item.value}</span>`)
              .join("")}
          </div>
        </section>

        <div class="article-study-grid">
      ${articleSection(
        `Structure of ${article.title}`,
        "structure",
        articleStepList(article.structure, "article-detail-list")
      )}
      ${meaningSection}
      ${articleSection(
        "Ritual Process",
        "route",
        articleStepList(article.process, "process-list")
      )}
      ${articleSection(
        "Typological Fulfillment in Christ",
        "cross",
        html`
        <div class="quote-stack">${article.fulfillment.map(item => `<blockquote class="quote-card">${item}</blockquote>`).join("")}</div>
      `,
        "article-section-wide"
      )}
      ${articleSection(
        "Practical Application",
        "check",
        html`
        <div class="application-grid">
          ${article.applications
            .map((item, index) => `<article class="application-card"><strong>${String(index + 1).padStart(2, "0")}</strong><p>${item}</p></article>`)
            .join("")}
        </div>
      `,
        "article-section-wide"
      )}
        </div>
      </div>
    </article>
  `;
}

function openArticle(id) {
  const article = articles[id];
  if (!article) return;
  const content = qs("#article-content");
  const dialog = qs("#article-dialog");
  content.innerHTML = articleTemplate(article);
  dialog.scrollTop = 0;
  content.scrollTop = 0;
  if (typeof dialog.showModal === "function") {
    dialog.showModal();
  } else {
    dialog.setAttribute("open", "");
  }
  requestAnimationFrame(() => {
    dialog.scrollTop = 0;
    content.scrollTop = 0;
  });
}

function closeArticle() {
  const dialog = qs("#article-dialog");
  if (dialog.open && typeof dialog.close === "function") dialog.close();
  else dialog.removeAttribute("open");
  dialog.scrollTop = 0;
  const content = qs("#article-content");
  if (content) content.scrollTop = 0;
}

function openFaqArticle(id) {
  if (!faqArticleMap[id]) return;
  faqState.articleId = id;
  setView("faq");
  renderFaq(id);
}

// ---------- The Walk ----------
// The home page: the reader scrolls from the camp to the ark while the 3D camera
// follows the same tour stops the scene already defines (content/scene-staging.js).

const VIEW_IDS = new Set(["structure", "map", "ministry", "attire", "calendar", "focus1844", "faq", "chronicles", "ai"]);

const walkState = {
  stop: 0,
  place: "0"
};

// Where each tour stop sits in the path to restoration.
const walkPhaseForStop = index => {
  if (index <= 1) return "The approach";
  if (index <= 3) return "Phase I · Justification";
  if (index <= 7) return "Phase II · Sanctification";
  return "Phase III · Glorification";
};

// A phase interlude is shown just before the first stop of each phase.
const walkInterludes = {
  2: phases[0],
  4: phases[1],
  8: phases[2]
};

// Studies elsewhere on the site that belong with a stop.
const walkLinks = {
  altar: [
    { label: "Passover", where: "Feasts", attrs: 'data-feast-link="passover"' },
    { label: "Walk It as a Worshiper", where: "Chronicles", attrs: 'data-view="chronicles"' }
  ],
  laver: [{ label: "The Daily Service", where: "Ministry", attrs: 'data-view="services"' }],
  coverings: [{ label: "The Garments of the Priest", where: "Priestly Attire", attrs: 'data-view="attire"' }],
  lampstand: [{ label: "Pentecost", where: "Feasts", attrs: 'data-feast-link="weeks"' }],
  incense: [{ label: "Christ Our Intercessor", where: "Ministry", attrs: 'data-view="services"' }],
  ark: [
    { label: "Day of Atonement", where: "Feasts", attrs: 'data-feast-link="atonement"' },
    { label: "1844 and the Cleansing", where: "1844", attrs: 'data-view="focus1844"' }
  ]
};

const walkRooms = [
  { view: "ministry", kicker: "Service", title: "Ministry", text: "Offerings, special rites, and the daily and yearly work of the priests." },
  { view: "attire", kicker: "Garments", title: "Priestly Attire", text: "What the priests wore, piece by piece, and what each garment meant." },
  { view: "calendar", kicker: "Leviticus 23", title: "The Seven Feasts", text: "Passover to Tabernacles: Israel's year as a map of redemption." },
  { view: "focus1844", kicker: "Prophecy", title: "1844", text: "Daniel 8:14, the 2,300 years, and the cleansing of the sanctuary." },
  { view: "chronicles", kicker: "Stories", title: "Chronicles", text: "Live through the service as a worshiper or as a priest." },
  { view: "faq", kicker: "Questions", title: "FAQ", text: "Plain answers to common questions about the sanctuary." },
  { view: "ai", kicker: "Ask", title: "Ask AI", text: "Ask anything about the sanctuary and Christ's ministry." }
];

const pad2 = number => String(number).padStart(2, "0");

function renderWalkStop(stop, index) {
  const article = stop.article ? articles[stop.article] : null;
  const meaning = article?.subtitle ? article.subtitle.replace(/\s*\/\s*/g, " · ") : "";
  const links = walkLinks[stop.article] || [];
  const stats = stop.stats?.length
    ? html`<dl class="walk-stats">${stop.stats.map(([term, value]) => html`<div><dt>${term}</dt><dd>${value}</dd></div>`).join("")}</dl>`
    : "";
  return html`
    <section class="walk-stop" id="walk-${index}" data-stop="${index}" aria-labelledby="walk-${index}-title">
      <div class="walk-card">
        <p class="walk-kicker"><span class="walk-num">${pad2(index)}</span>${walkPhaseForStop(index)}</p>
        <h2 class="walk-name" id="walk-${index}-title" tabindex="-1">${stop.name}</h2>
        ${meaning ? html`<p class="walk-meaning">${meaning}</p>` : ""}
        <p class="walk-body">${stop.body}</p>
        ${stats}
        <p class="walk-ref">${stop.ref}</p>
        <div class="walk-actions">
          ${article ? html`<button class="btn btn--solid" type="button" data-open-article="${stop.article}">Read the full study</button>` : ""}
          ${links.map(link => html`<button class="walk-link" type="button" ${link.attrs}><span>${link.label}</span><small>${link.where}</small></button>`).join("")}
        </div>
      </div>
    </section>
  `;
}

function renderWalkInterlude(phase, nextStop) {
  return html`
    <section class="walk-interlude" id="${phase.id}" data-stop="${nextStop}" aria-labelledby="${phase.id}-title">
      <div class="walk-interlude-inner">
        <p class="walk-kicker">${phase.title.split(":")[0]}</p>
        <h2 class="walk-phase" id="${phase.id}-title" tabindex="-1">${phase.label}</h2>
        <p class="walk-phase-place">${phase.title.split(":")[1]?.trim() || ""}</p>
        <p class="walk-phase-summary">${phase.summary}</p>
      </div>
    </section>
  `;
}

function renderWalkRooms() {
  return html`
    <section class="walk-rooms" id="walk-rooms" data-stop="rooms" aria-labelledby="walk-rooms-title">
      <div class="walk-rooms-inner">
        <p class="walk-kicker">Keep studying</p>
        <h2 class="walk-rooms-title" id="walk-rooms-title" tabindex="-1">Step into Another Room</h2>
        <p class="walk-rooms-lede">The walk shows the sanctuary. These rooms go deeper into its service, its calendar, and what it reveals about Christ.</p>
        <div class="room-grid">
          ${walkRooms
            .map(
              room => html`
                <button class="room-door" type="button" data-view="${room.view}">
                  <span class="room-door-kicker">${room.kicker}</span>
                  <strong>${room.title}</strong>
                  <span class="room-door-text">${room.text}</span>
                </button>
              `
            )
            .join("")}
          <button class="room-door room-door--scene" type="button" data-go="map">
            <span class="room-door-kicker">3D</span>
            <strong>Explore freely</strong>
            <span class="room-door-text">Turn the model, open the walls, and watch the guided services.</span>
          </button>
        </div>
      </div>
    </section>
  `;
}

function renderWalk() {
  const walk = qs("#walk");
  if (!walk) return;
  const parts = TOUR_STOPS.slice(1).map((stop, offset) => {
    const index = offset + 1;
    const interlude = walkInterludes[index];
    return (interlude ? renderWalkInterlude(interlude, index) : "") + renderWalkStop(stop, index);
  });
  walk.insertAdjacentHTML("beforeend", parts.join("") + renderWalkRooms());

  qs("#walk-rail").innerHTML = html`
    <ol>
      ${TOUR_STOPS.map(
        (stop, index) => html`
          <li><a href="#walk-${index}" data-walk-jump="${index}"${index === 0 ? ' aria-current="step"' : ""}><span>${stop.short}</span></a></li>
        `
      ).join("")}
      <li><a href="#walk-rooms" data-walk-jump="rooms"><span>Keep studying</span></a></li>
    </ol>
  `;
}

function setWalkPlace(place) {
  if (place === walkState.place) return;
  walkState.place = place;
  document.body.dataset.walkPlace = place;
  qsa("#walk-rail a").forEach(link => {
    if (link.dataset.walkJump === place) link.setAttribute("aria-current", "step");
    else link.removeAttribute("aria-current");
  });
  if (place === "rooms") return;
  walkState.stop = Number(place);
  if (scene && currentView === "structure") scene.goTourStop(walkState.stop);
}

function bindWalk() {
  document.body.dataset.walkPlace = walkState.place;

  // Explore 3D sizes the scene to the space left under the shared menu and the site header.
  const shell = qs(".mbe-global-shell");
  const header = qs(".site-header");
  const measureChrome = () => {
    document.documentElement.style.setProperty("--shell-h", `${shell?.offsetHeight || 0}px`);
    document.documentElement.style.setProperty("--header-h", `${header?.offsetHeight || 64}px`);
  };
  measureChrome();
  if ("ResizeObserver" in window) {
    const chromeObserver = new ResizeObserver(measureChrome);
    if (shell) chromeObserver.observe(shell);
    if (header) chromeObserver.observe(header);
  } else {
    window.addEventListener("resize", measureChrome);
  }

  // A section counts as "here" once it crosses the middle of the screen.
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting || currentView !== "structure") return;
          entry.target.classList.add("is-here");
          setWalkPlace(entry.target.dataset.stop);
        });
      },
      { rootMargin: "-48% 0px -48% 0px" }
    );
    qsa("#walk [data-stop]").forEach(section => observer.observe(section));
  }

  // During the walk, arrow keys scroll the page instead of steering the 3D view.
  document.addEventListener(
    "keydown",
    event => {
      if (currentView === "structure" && event.key.startsWith("Arrow")) event.stopPropagation();
    },
    true
  );

  document.addEventListener("click", event => {
    const jump = event.target.closest("[data-walk-jump]");
    if (jump) {
      event.preventDefault();
      const id = jump.dataset.walkJump === "rooms" ? "walk-rooms" : `walk-${jump.dataset.walkJump}`;
      const target = document.getElementById(id);
      target?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
      target?.querySelector("h1, h2")?.focus({ preventScroll: true });
      return;
    }

    const go = event.target.closest("[data-go]");
    if (go) {
      const view = go.dataset.go;
      setView(view);
      if (view === "map") {
        ensureSanctuaryScene()
          .then(activeScene => activeScene.setFree())
          .catch(() => {});
      }
    }
  });
}

function prefersReducedMotion() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function normalizeViewRequest(view) {
  if (ministryLegacyViews.has(view)) {
    return { view: "ministry", ministryView: view };
  }
  if (view === "ministry") {
    return { view: "ministry", ministryView: "sacrifices" };
  }
  return { view, ministryView: null };
}

function setView(requestedView) {
  const { view, ministryView } = normalizeViewRequest(requestedView);
  if (!VIEW_IDS.has(view) || !qs(`#${view}`)) return;
  const previousView = currentView;

  if (view === "ministry") {
    renderMinistry(ministryView);
  }
  if (view === "faq") {
    renderFaq(faqState.articleId);
  }

  currentView = view;
  document.body.dataset.view = view;
  qsa(".view-panel").forEach(panel => {
    const active = panel.id === view;
    panel.classList.toggle("active", active);
  });
  qsa(".nav-tab").forEach(tab => {
    const active = tab.dataset.view === view;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-pressed", active ? "true" : "false");
  });
  delete document.documentElement.dataset.initialView;
  const aiLauncher = qs("[data-ai-launcher]");
  if (aiLauncher) aiLauncher.hidden = view === "ai";
  requestAnimationFrame(() => {
    const activeTab = qs(`.nav-tab[data-view="${view}"]`);
    const nav = activeTab?.closest(".tab-nav");
    if (activeTab && nav) {
      nav.scrollLeft = Math.max(0, activeTab.offsetLeft - (nav.clientWidth - activeTab.offsetWidth) / 2);
    }
  });
  history.replaceState(null, "", `#${view}`);
  window.scrollTo({ top: 0, behavior: "auto" });
  if (view === "map") {
    ensureSanctuaryScene()
      .then(activeScene => requestAnimationFrame(() => activeScene.resize()))
      .catch(() => {});
  }
  if (view === "attire") {
    ensureAttireStage()
      .then(stage => requestAnimationFrame(() => { stage.resize(); stage.wake(); }))
      .catch(() => {});
  }
  if (view === "structure") {
    // Coming back to the walk returns the reader to where they left it.
    if (previousView !== "structure" && walkState.place !== "0") {
      const id = walkState.place === "rooms" ? "walk-rooms" : `walk-${walkState.place}`;
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }));
    }
    // The walk loads the 3D engine once the page has painted, so first paint stays light.
    const loadScene = () =>
      ensureSanctuaryScene()
        .then(activeScene => {
          activeScene.goTourStop(walkState.stop);
          requestAnimationFrame(() => activeScene.resize());
        })
        .catch(() => {});
    if (scene) loadScene();
    else if ("requestIdleCallback" in window) requestIdleCallback(loadScene, { timeout: 1200 });
    else setTimeout(loadScene, 300);
  }
}

function syncViewFromHash() {
  const hashView = location.hash.replace("#", "");
  if (ministryLegacyViews.has(hashView)) {
    setView(hashView);
    return;
  }
  if (hashView && VIEW_IDS.has(hashView) && hashView !== currentView) {
    setView(hashView);
  }
}

function bindUi() {
  document.addEventListener("input", event => {
    const questionField = event.target.closest("#ai-question");
    if (!questionField) return;

    aiState.draft = questionField.value;
    const sendButton = questionField.form?.querySelector(".ai-submit-button");
    if (sendButton) sendButton.disabled = aiState.asking || !aiState.draft.trim();
  });

  document.addEventListener("keydown", event => {
    const questionField = event.target.closest("#ai-question");
    if (!questionField || event.key !== "Enter" || event.shiftKey || event.isComposing) return;

    event.preventDefault();
    questionField.form?.requestSubmit();
  });

  document.addEventListener("submit", event => {
    const aiForm = event.target.closest("#ai-form");
    if (!aiForm) return;
    event.preventDefault();
    const question = aiState.draft.trim();
    if (question) askExplorerAi(question);
  });

  document.addEventListener("change", event => {
    const faqSelect = event.target.closest("[data-faq-select]");
    if (faqSelect) {
      openFaqArticle(faqSelect.value);
      focusAfterRender("[data-faq-select]");
    }
  });

  document.addEventListener("click", event => {
    const aiLauncher = event.target.closest("[data-ai-launcher]");
    if (aiLauncher) {
      setView("ai");
      focusAfterRender("#ai-question");
      return;
    }

    const aiExample = event.target.closest("[data-ai-example]");
    if (aiExample) {
      askExplorerAi(aiExample.dataset.aiExample);
      return;
    }

    const aiClear = event.target.closest("[data-ai-clear]");
    if (aiClear) {
      aiRequestController?.abort();
      aiRequestController = null;
      aiState = { messages: [], history: [], draft: "", asking: false, error: "" };
      renderExplorerAi();
      focusAfterRender("#ai-question");
      return;
    }

    const faqTrigger = event.target.closest("[data-faq-open]");
    if (faqTrigger) {
      openFaqArticle(faqTrigger.dataset.faqOpen);
      focusAfterRender(".faq-reader-header h2");
      return;
    }

    const faqJump = event.target.closest("[data-faq-jump]");
    if (faqJump) {
      const target = document.getElementById(faqJump.dataset.faqJump);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      return;
    }

    const articleTrigger = event.target.closest("[data-open-article]");
    if (articleTrigger) {
      openArticle(articleTrigger.dataset.openArticle);
      return;
    }

    const chroniclePerspective = event.target.closest("[data-chronicle-perspective]");
    if (chroniclePerspective) {
      chronicleState = {
        perspective: chroniclePerspective.dataset.chroniclePerspective,
        storyId: null,
        sceneIndex: 0
      };
      renderChronicles();
      focusAfterRender("[data-chronicle-story]");
      return;
    }

    const chronicleStory = event.target.closest("[data-chronicle-story]");
    if (chronicleStory) {
      const story = chronicleStoryMap[chronicleStory.dataset.chronicleStory];
      if (story) {
        chronicleState = {
          perspective: story.perspective,
          storyId: story.id,
          sceneIndex: 0
        };
        renderChronicles();
        focusAfterRender(".chronicle-story-panel h3");
      }
      return;
    }

    // play the open story in the 3D sanctuary, from the scene the reader is on
    if (event.target.closest("[data-chronicle-watch]")) {
      const { storyId, sceneIndex } = chronicleState;
      setView("map");
      ensureSanctuaryScene()
        .then(activeScene => activeScene.runPath(storyId, sceneIndex))
        .catch(() => {});
      return;
    }

    const chronicleBack = event.target.closest("[data-chronicle-back]");
    if (chronicleBack) {
      if (chronicleBack.dataset.chronicleBack === "perspectives") {
        chronicleState = { perspective: null, storyId: null, sceneIndex: 0 };
      } else {
        chronicleState = { ...chronicleState, storyId: null, sceneIndex: 0 };
      }
      renderChronicles();
      focusAfterRender(chronicleBack.dataset.chronicleBack === "perspectives" ? "[data-chronicle-perspective]" : "[data-chronicle-story]");
      return;
    }

    const chronicleMarker = event.target.closest("[data-chronicle-scene]");
    if (chronicleMarker) {
      setChronicleScene(Number(chronicleMarker.dataset.chronicleScene));
      return;
    }

    const chroniclePrevious = event.target.closest("[data-chronicle-prev]");
    if (chroniclePrevious) {
      setChronicleScene(chronicleState.sceneIndex - 1);
      return;
    }

    const chronicleNext = event.target.closest("[data-chronicle-next]");
    if (chronicleNext) {
      setChronicleScene(chronicleState.sceneIndex + 1);
      return;
    }

    const focusMilestone = event.target.closest("[data-focus-milestone]");
    if (focusMilestone) {
      const milestoneId = focusMilestone.dataset.focusMilestone;
      renderFocus1844(milestoneId);
      focusAfterRender(`[data-focus-milestone="${milestoneId}"]`);
      return;
    }

    const feastLink = event.target.closest("[data-feast-link]");
    if (feastLink) {
      const viewId = feastLink.dataset.view || "calendar";
      const feastId = feastLink.dataset.feastLink;
      setView(viewId);
      renderFeastTabs(feastId);
      focusAfterRender(`[data-feast="${feastId}"]`);
      return;
    }

    const navTrigger = event.target.closest("[data-view]");
    if (navTrigger) {
      const viewId = navTrigger.dataset.view;
      setView(viewId);
      focusAfterRender(`.nav-tab[data-view="${normalizeViewRequest(viewId).view}"]`);
      return;
    }

    const ministryTrigger = event.target.closest("[data-ministry-view]");
    if (ministryTrigger) {
      const ministryId = ministryTrigger.dataset.ministryView;
      renderMinistry(ministryId);
      currentView = "ministry";
      qsa(".view-panel").forEach(panel => {
        const active = panel.id === "ministry";
        panel.classList.toggle("active", active);
      });
      qsa(".nav-tab").forEach(tab => {
        const active = tab.dataset.view === "ministry";
        tab.classList.toggle("active", active);
        tab.setAttribute("aria-pressed", active ? "true" : "false");
      });
      history.replaceState(null, "", "#ministry");
      focusAfterRender(`[data-ministry-view="${ministryId}"]`);
      return;
    }

    const scrollTrigger = event.target.closest("[data-scroll-to]");
    if (scrollTrigger) {
      qs(`#${scrollTrigger.dataset.scrollTo}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    const offeringTrigger = event.target.closest("[data-offering]");
    if (offeringTrigger) {
      qsa("#offering-tabs button").forEach(button => {
        const active = button === offeringTrigger;
        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", active ? "true" : "false");
      });
      renderOfferingDetail(offeringTrigger.dataset.offering);
      return;
    }

    const specialCeremonyTrigger = event.target.closest("[data-special-ceremony]");
    if (specialCeremonyTrigger) {
      qsa("#special-ceremony-tabs button").forEach(button => {
        const active = button === specialCeremonyTrigger;
        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", active ? "true" : "false");
      });
      renderSpecialCeremonyDetail(specialCeremonyTrigger.dataset.specialCeremony);
      return;
    }

    const serviceTrigger = event.target.closest("[data-service]");
    if (serviceTrigger) {
      const serviceId = serviceTrigger.dataset.service;
      renderServices(serviceId);
      focusAfterRender(`[data-service="${serviceId}"]`);
      return;
    }

    const feastTrigger = event.target.closest("[data-feast]");
    if (feastTrigger) {
      qsa("#feast-tabs button").forEach(button => {
        const active = button === feastTrigger;
        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", active ? "true" : "false");
      });
      renderFeastDetail(feastTrigger.dataset.feast);
    }
  });

  qs(".dialog-close").addEventListener("click", closeArticle);
  qs("#article-dialog").addEventListener("click", event => {
    if (event.target === event.currentTarget) closeArticle();
  });
  window.addEventListener("keydown", event => {
    if (event.key === "Escape") closeArticle();
    if (currentView === "chronicles" && chronicleState.storyId && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
      const target = event.target;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      event.preventDefault();
      setChronicleScene(chronicleState.sceneIndex + (event.key === "ArrowRight" ? 1 : -1));
    }
  });
  window.addEventListener("hashchange", syncViewFromHash);

  syncViewFromHash();
}

function init() {
  applySiteCopy();
  renderWalk();
  renderMinistry();
  renderPriestlyAttire();
  renderFeastTabs();
  renderChronicles();
  renderFocus1844();
  renderFaq();
  renderExplorerAi();
  bindWalk();
  bindAttire();
  bindUi();
  if (!document.body.dataset.view) setView(currentView);
}

init();
