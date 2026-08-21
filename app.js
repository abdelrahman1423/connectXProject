/**
 * WIKIPEDIA RESEARCH ASSISTANT - PRODUCTION JS CLIENT
 * 100% Backend-Driven (No Mock Data)
 */

// API Configuration - Set BASE_URL to your FastAPI server address
const API_CONFIG = {
  BASE_URL: "http://localhost:8000/api"
};

// Global Application State
const state = {
  persona: "eli5",
  currentTopic: null,
  articleData: null,
  quizData: [],
  currentQuestionIndex: 0,
  quizCompleted: false
};

// DOM Cache
const DOM = {
  searchInput: document.getElementById("search-input"),
  fetchBtn: document.getElementById("fetch-btn"),
  personaBtns: document.querySelectorAll(".persona-btn"),
  sampleChips: document.querySelectorAll(".chip"),
  
  // Dossier HTML Components
  topicTitle: document.getElementById("topic-title"),
  fileId: document.getElementById("file-id"),
  topicDesc: document.getElementById("topic-desc"),
  personaBadge: document.getElementById("persona-badge"),
  bulletList: document.getElementById("bullet-list"),
  
  // Metrics & Related HTML Components
  metricReadTime: document.getElementById("metric-read-time"),
  metricWordCount: document.getElementById("metric-word-count"),
  complexityFill: document.getElementById("complexity-fill"),
  complexityLevel: document.getElementById("complexity-level"),
  relatedList: document.getElementById("related-list"),
  exportBtn: document.getElementById("export-btn"),
  
  // Quiz HTML Components
  quizSegments: document.getElementById("quiz-segments"),
  quizProgressText: document.getElementById("quiz-progress-text"),
  quizQuestion: document.getElementById("quiz-question"),
  quizOptions: document.getElementById("quiz-options"),
  quizExplain: document.getElementById("quiz-explain"),
  
  // Deck Export HTML Components
  deckPreviewContent: document.getElementById("deck-preview-content")
};

// ==========================================
// 1. INITIALIZATION & LISTENERS
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
  setupEventListeners();
});

function setupEventListeners() {
  // Search Button and Enter Key
  DOM.fetchBtn.addEventListener("click", () => handleSearch());
  DOM.searchInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") handleSearch();
  });

  // Persona Router Toggles (ELI5 vs Academic)
  DOM.personaBtns.forEach(btn => {
    btn.addEventListener("click", (e) => {
      DOM.personaBtns.forEach(b => b.classList.remove("on"));
      const selectedBtn = e.currentTarget;
      selectedBtn.classList.add("on");
      state.persona = selectedBtn.dataset.persona;
      injectPersonaBadge(state.persona);
      
      // Re-trigger backend query with new persona mode if a topic is loaded
      if (state.currentTopic) {
        handleSearch(state.currentTopic);
      }
    });
  });

  // Preset Sample Chips (Mitochondria, Black Holes, etc.)
  // Directs chip label into input box & executes full backend request
  DOM.sampleChips.forEach(chip => {
    chip.addEventListener("click", () => {
      const topic = chip.dataset.topic || chip.textContent.trim();
      DOM.searchInput.value = topic;
      handleSearch(topic);
    });
  });

  // Markdown Export Button
  DOM.exportBtn.addEventListener("click", handleExportDeck);
}

// ==========================================
// 2. BACKEND API CLIENT & CONTROLLER
// ==========================================
async function handleSearch(overrideTopic = null) {
  const query = overrideTopic || DOM.searchInput.value.trim();
  if (!query) return;

  state.currentTopic = query;
  setLoadingState(true);

  try {
    // Live Request to FastAPI Server
    const response = await fetch(`${API_CONFIG.BASE_URL}/research`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        query: query, 
        persona: state.persona 
      })
    });

    if (!response.ok) {
      throw new Error(`Server returned error status: ${response.status}`);
    }

    const payload = await response.json();

    // Update Global State
    state.articleData = payload;
    state.quizData = payload.quiz || [];
    state.currentQuestionIndex = 0;
    state.quizCompleted = false;

    // Inject Backend Response into UI Components
    injectSummaryDossier(payload.title, payload.file_id, payload.summary_overview, payload.takeaways);
    injectReadingMetrics(payload.metrics);
    injectRelatedTopics(payload.related_topics);
    injectQuizQuestion(state.quizData, state.currentQuestionIndex, state.quizCompleted);
    injectDeckPreview(payload.deck_markdown);

  } catch (error) {
    console.error("FastAPI Fetch Error:", error);
    alert(`Backend Connection Error: Unable to fetch data for "${query}". Ensure your FastAPI server is running on ${API_CONFIG.BASE_URL}.`);
  } finally {
    setLoadingState(false);
  }
}

// ==========================================
// 3. EXPLICIT HTML DATA INJECTORS
// ==========================================

/**
 * Pushes article header, overview, and key takeaways from backend to Dossier HTML
 */
function injectSummaryDossier(title, fileId, summaryOverview, takeaways) {
  DOM.topicTitle.childNodes[0].nodeValue = (title || "Untitled") + " ";
  DOM.fileId.textContent = fileId || "FILE_UNASSIGNED";
  DOM.topicDesc.textContent = summaryOverview || "No summary provided by backend.";
  
  DOM.bulletList.innerHTML = "";
  if (Array.isArray(takeaways) && takeaways.length > 0) {
    takeaways.forEach((bullet, idx) => {
      const li = document.createElement("li");
      const numStr = String(idx + 1).padStart(2, "0");
      li.innerHTML = `<span class="num">${numStr}</span><span>${bullet}</span>`;
      DOM.bulletList.appendChild(li);
    });
  }
}

/**
 * Pushes read time, word count, and complexity metrics from backend to Metrics HTML
 */
function injectReadingMetrics(metrics) {
  if (!metrics) return;
  DOM.metricReadTime.textContent = metrics.read_time_minutes ?? "--";
  DOM.metricWordCount.textContent = metrics.word_count ?? "--";
  DOM.complexityFill.style.width = `${metrics.complexity_score_pct ?? 0}%`;
  DOM.complexityLevel.textContent = metrics.complexity_label || "N/A";
}

/**
 * Pushes related topics from backend into clickable link items
 */
function injectRelatedTopics(relatedTopics) {
  DOM.relatedList.innerHTML = "";
  if (Array.isArray(relatedTopics) && relatedTopics.length > 0) {
    relatedTopics.forEach(topic => {
      const li = document.createElement("li");
      li.innerHTML = `<a href="#" onclick="DOM.searchInput.value='${topic}'; handleSearch('${topic}'); return false;">${topic} <span class="arrow">→</span></a>`;
      DOM.relatedList.appendChild(li);
    });
  } else {
    DOM.relatedList.innerHTML = `<li><span style="opacity: 0.5;">No related topics available</span></li>`;
  }
}

/**
 * Updates Mode / Persona Indicator Badge in HTML
 */
function injectPersonaBadge(personaMode) {
  DOM.personaBadge.textContent = `MODE: ${String(personaMode).toUpperCase()}`;
}

/**
 * Pushes backend markdown deck payload into the live preview container
 */
function injectDeckPreview(rawMarkdown) {
  if (!rawMarkdown) {
    DOM.deckPreviewContent.innerHTML = '<div class="md-dim">// No markdown payload received</div>';
    return;
  }
  
  let formatted = rawMarkdown
    .replace(/^# (.*$)/gim, '<span class="md-h"># $1</span>')
    .replace(/^## (.*$)/gim, '<br><span class="md-tag">## $1</span>')
    .replace(/^- (.*$)/gim, '<div>- $1</div>');

  DOM.deckPreviewContent.innerHTML = formatted;
}

// ==========================================
// 4. INTERACTIVE QUIZ INJECTOR & ENGINE
// ==========================================

/**
 * Renders quiz items generated by backend model.
 * Locks choice selection on wrong answers, auto-advances on correct answers.
 */
function injectQuizQuestion(quizArray, currentIndex, isCompleted) {
  const totalQuestions = quizArray ? quizArray.length : 0;

  if (totalQuestions === 0 || isCompleted) {
    DOM.quizQuestion.textContent = isCompleted 
      ? "🎉 Challenge Complete! All backend quiz questions verified." 
      : "No quiz items returned from backend for this article.";
    DOM.quizOptions.innerHTML = "";
    DOM.quizExplain.style.display = "none";
    DOM.quizProgressText.textContent = `Q ${totalQuestions} / ${totalQuestions}`;
    injectQuizProgressSegments(totalQuestions, totalQuestions);
    return;
  }

  const currentQ = quizArray[currentIndex];

  // Inject header count and progress bar segments
  DOM.quizProgressText.textContent = `Q${currentIndex + 1} / ${totalQuestions}`;
  injectQuizProgressSegments(currentIndex + 1, totalQuestions);

  // Inject Question Text and Reset Explanation Display
  DOM.quizQuestion.textContent = currentQ.question;
  DOM.quizExplain.style.display = "none";
  DOM.quizOptions.innerHTML = "";

  // Inject Dynamic Choices
  if (Array.isArray(currentQ.options)) {
    currentQ.options.forEach((opt) => {
      const optDiv = document.createElement("div");
      optDiv.className = "quiz-opt";
      optDiv.innerHTML = `<span class="letter">${opt.letter}</span><span>${opt.text}</span>`;
      
      optDiv.addEventListener("click", () => handleAnswerSelection(opt, currentQ, optDiv));
      
      DOM.quizOptions.appendChild(optDiv);
    });
  }
}

/**
 * Dynamically builds progress segments based on question array length from backend
 */
function injectQuizProgressSegments(current, total) {
  DOM.quizSegments.innerHTML = "";
  for (let i = 1; i <= total; i++) {
    const seg = document.createElement("span");
    seg.className = `seg ${i <= current ? "done" : ""}`;
    DOM.quizSegments.appendChild(seg);
  }
}

/**
 * Evaluates selected answer choice
 */
function handleAnswerSelection(selectedOption, questionData, optionElement) {
  const allOpts = DOM.quizOptions.querySelectorAll(".quiz-opt");
  allOpts.forEach(el => el.classList.remove("incorrect"));

  if (selectedOption.is_correct) {
    // CORRECT: Highlight green, display backend explanation
    optionElement.classList.add("correct");
    DOM.quizExplain.style.display = "block";
    DOM.quizExplain.innerHTML = `<b>EXPLANATION:</b> ${questionData.explanation}`;

    allOpts.forEach(el => el.style.pointerEvents = "none");

    // Advance to next question after 1.8s delay
    setTimeout(() => {
      if (state.currentQuestionIndex + 1 < state.quizData.length) {
        state.currentQuestionIndex++;
      } else {
        state.quizCompleted = true;
      }
      injectQuizQuestion(state.quizData, state.currentQuestionIndex, state.quizCompleted);
    }, 1800);

  } else {
    // INCORRECT: Highlight red, keep user on question to try again
    optionElement.classList.add("incorrect");
    DOM.quizExplain.style.display = "block";
    DOM.quizExplain.innerHTML = `<b>INCORRECT:</b> Selected option is wrong. Try another choice to proceed.`;
  }
}

// ==========================================
// 5. EXPORT & UI HELPERS
// ==========================================
function handleExportDeck() {
  if (!state.articleData || !state.articleData.deck_markdown) {
    return alert("Run a search query first to generate a deck from backend.");
  }
  
  const blob = new Blob([state.articleData.deck_markdown], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${state.currentTopic.toLowerCase().replace(/\s+/g, "_")}_study_deck.md`;
  a.click();
  URL.revokeObjectURL(url);
}

function setLoadingState(isLoading) {
  if (isLoading) {
    DOM.fetchBtn.textContent = "FETCHING...";
    document.body.classList.add("loading");
  } else {
    DOM.fetchBtn.textContent = "FETCH";
    document.body.classList.remove("loading");
  }
}