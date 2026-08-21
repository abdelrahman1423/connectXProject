/**
 * WIKIPEDIA RESEARCH ASSISTANT - DEV TEST MODE (DUMMY DATA INCLUDED)
 */

// Configuration: Hardcoded to local test mode
const API_CONFIG = {
  BASE_URL: "http://localhost:8000/api",
  USE_MOCK_FALLBACK: true // Set to true to bypass backend calls entirely
};

// Application State
const state = {
  persona: "eli5",
  currentTopic: "CRISPR",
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
  
  // Summary Dossier
  topicTitle: document.getElementById("topic-title"),
  fileId: document.getElementById("file-id"),
  topicDesc: document.getElementById("topic-desc"),
  personaBadge: document.getElementById("persona-badge"),
  bulletList: document.getElementById("bullet-list"),
  
  // Metrics & Related Topics
  metricReadTime: document.getElementById("metric-read-time"),
  metricWordCount: document.getElementById("metric-word-count"),
  complexityFill: document.getElementById("complexity-fill"),
  complexityLevel: document.getElementById("complexity-level"),
  relatedList: document.getElementById("related-list"),
  exportBtn: document.getElementById("export-btn"),
  
  // Quiz Module
  quizSegments: document.getElementById("quiz-segments"),
  quizProgressText: document.getElementById("quiz-progress-text"),
  quizQuestion: document.getElementById("quiz-question"),
  quizOptions: document.getElementById("quiz-options"),
  quizExplain: document.getElementById("quiz-explain"),
  
  // Markdown Export Preview
  deckPreviewContent: document.getElementById("deck-preview-content")
};

// ==========================================
// 1. INITIALIZATION
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
  setupEventListeners();
  // Auto-load initial dummy data profile on launch
  handleSearch("CRISPR");
});

function setupEventListeners() {
  DOM.fetchBtn.addEventListener("click", () => handleSearch());
  DOM.searchInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") handleSearch();
  });

  // Persona Switcher
  DOM.personaBtns.forEach(btn => {
    btn.addEventListener("click", (e) => {
      DOM.personaBtns.forEach(b => b.classList.remove("on"));
      const selectedBtn = e.currentTarget;
      selectedBtn.classList.add("on");
      state.persona = selectedBtn.dataset.persona;
      DOM.personaBadge.textContent = `MODE: ${state.persona.toUpperCase()}`;
      
      handleSearch(state.currentTopic);
    });
  });

  // Sample Topic Chips
  DOM.sampleChips.forEach(chip => {
    chip.addEventListener("click", () => {
      const topic = chip.dataset.topic;
      DOM.searchInput.value = topic;
      handleSearch(topic);
    });
  });

  // Markdown Export
  DOM.exportBtn.addEventListener("click", handleExportDeck);
}

// ==========================================
// 2. SEARCH & DUMMY DISPATCHER
// ==========================================
async function handleSearch(overrideTopic = null) {
  const query = overrideTopic || DOM.searchInput.value.trim();
  if (!query) return;

  state.currentTopic = query;
  setLoadingState(true);

  try {
    // Retrieve mock payload
    const payload = await getMockBackendResponse(query, state.persona);

    // Update Application State
    state.articleData = payload;
    state.quizData = payload.quiz || [];
    state.currentQuestionIndex = 0;
    state.quizCompleted = false;

    // Render Modules
    renderDossier(payload);
    renderMetrics(payload.metrics, payload.related_topics);
    renderQuiz();
    renderDeckPreview(payload.deck_markdown);

  } catch (error) {
    console.error("Test Driver Error:", error);
  } finally {
    setLoadingState(false);
  }
}

// ==========================================
// 3. UI RENDERING MODULES
// ==========================================
function renderDossier(data) {
  DOM.topicTitle.childNodes[0].nodeValue = data.title + " ";
  DOM.fileId.textContent = data.file_id;
  DOM.topicDesc.textContent = data.summary_overview;
  
  DOM.bulletList.innerHTML = "";
  data.takeaways.forEach((bullet, idx) => {
    const li = document.createElement("li");
    const numStr = String(idx + 1).padStart(2, "0");
    li.innerHTML = `<span class="num">${numStr}</span><span>${bullet}</span>`;
    DOM.bulletList.appendChild(li);
  });
}

function renderMetrics(metrics, relatedTopics) {
  DOM.metricReadTime.textContent = metrics.read_time_minutes;
  DOM.metricWordCount.textContent = metrics.word_count;
  DOM.complexityFill.style.width = `${metrics.complexity_score_pct}%`;
  DOM.complexityLevel.textContent = metrics.complexity_label;

  DOM.relatedList.innerHTML = "";
  relatedTopics.forEach(topic => {
    const li = document.createElement("li");
    li.innerHTML = `<a href="#" onclick="handleSearch('${topic}'); return false;">${topic} <span class="arrow">→</span></a>`;
    DOM.relatedList.appendChild(li);
  });
}

// ==========================================
// 4. INTERACTIVE QUIZ ENGINE
// ==========================================
function renderQuiz() {
  const totalQuestions = state.quizData.length;

  if (totalQuestions === 0 || state.quizCompleted) {
    DOM.quizQuestion.textContent = state.quizCompleted 
      ? "🎉 Challenge Complete! All questions answered correctly." 
      : "No quiz items available for this target.";
    DOM.quizOptions.innerHTML = "";
    DOM.quizExplain.style.display = "none";
    DOM.quizProgressText.textContent = `Q ${totalQuestions} / ${totalQuestions}`;
    renderQuizProgress(totalQuestions, totalQuestions);
    return;
  }

  const currentQ = state.quizData[state.currentQuestionIndex];

  // Update Dynamic Segment Counts
  DOM.quizProgressText.textContent = `Q${state.currentQuestionIndex + 1} / ${totalQuestions}`;
  renderQuizProgress(state.currentQuestionIndex + 1, totalQuestions);

  // Render Current Question
  DOM.quizQuestion.textContent = currentQ.question;
  DOM.quizExplain.style.display = "none";
  DOM.quizOptions.innerHTML = "";

  // Render Choices
  currentQ.options.forEach((opt) => {
    const optDiv = document.createElement("div");
    optDiv.className = "quiz-opt";
    optDiv.innerHTML = `<span class="letter">${opt.letter}</span><span>${opt.text}</span>`;
    
    optDiv.addEventListener("click", () => handleAnswerSelection(opt, currentQ, optDiv));
    
    DOM.quizOptions.appendChild(optDiv);
  });
}

function renderQuizProgress(current, total) {
  DOM.quizSegments.innerHTML = "";
  for (let i = 1; i <= total; i++) {
    const seg = document.createElement("span");
    seg.className = `seg ${i <= current ? "done" : ""}`;
    DOM.quizSegments.appendChild(seg);
  }
}

function handleAnswerSelection(selectedOption, questionData, optionElement) {
  const allOpts = DOM.quizOptions.querySelectorAll(".quiz-opt");
  allOpts.forEach(el => el.classList.remove("incorrect"));

  if (selectedOption.is_correct) {
    // CORRECT: Highlight option green, render explanation
    optionElement.classList.add("correct");
    DOM.quizExplain.style.display = "block";
    DOM.quizExplain.innerHTML = `<b>EXPLANATION:</b> ${questionData.explanation}`;

    allOpts.forEach(el => el.style.pointerEvents = "none");

    // Transition to next question after 1.8 seconds
    setTimeout(() => {
      if (state.currentQuestionIndex + 1 < state.quizData.length) {
        state.currentQuestionIndex++;
      } else {
        state.quizCompleted = true;
      }
      renderQuiz();
    }, 1800);

  } else {
    // INCORRECT: Shake option red, keep user on current question
    optionElement.classList.add("incorrect");
    DOM.quizExplain.style.display = "block";
    DOM.quizExplain.innerHTML = `<b>INCORRECT:</b> Selected option is wrong. Choose another option to proceed.`;
  }
}

// ==========================================
// 5. EXPORT & UTILS
// ==========================================
function renderDeckPreview(rawMarkdown) {
  let formatted = rawMarkdown
    .replace(/^# (.*$)/gim, '<span class="md-h"># $1</span>')
    .replace(/^## (.*$)/gim, '<br><span class="md-tag">## $1</span>')
    .replace(/^- (.*$)/gim, '<div>- $1</div>');

  DOM.deckPreviewContent.innerHTML = formatted;
}

function handleExportDeck() {
  if (!state.articleData) return alert("Run a search first!");
  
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

// ==========================================
// 6. DUMMY DATA PROFILES FOR TESTING
// ==========================================
function getMockBackendResponse(topic, persona) {
  return new Promise((resolve) => {
    setTimeout(() => {
      const lowerTopic = topic.toLowerCase();

      // DUMMY PROFILE 1: CRISPR
      if (lowerTopic.includes("crispr")) {
        resolve({
          title: "CRISPR Gene Editing",
          file_id: "FILE_0X9B11",
          summary_overview: persona === "eli5"
            ? "CRISPR works like molecular scissors that allow scientists to cut and edit DNA sequences directly inside living cells."
            : "Clustered Regularly Interspaced Short Palindromic Repeats (CRISPR) represent a prokaryotic adaptive immune system re-engineered for precision genome editing.",
          takeaways: [
            "Originally discovered in bacteria as an immune defense mechanism against viral bacteriophages.",
            "Uses a guide RNA (gRNA) molecule to locate specific target DNA sequences within a genome.",
            "Employs the Cas9 enzyme to execute double-strand breaks, enabling gene deletion or insertion."
          ],
          metrics: {
            read_time_minutes: persona === "eli5" ? "2.5" : "5.0",
            word_count: 1024,
            complexity_score_pct: persona === "eli5" ? 30 : 85,
            complexity_label: persona === "eli5" ? "Beginner Friendly" : "Advanced Academic"
          },
          related_topics: ["Cas9 Nuclease", "Gene Therapy", "RNA Interference", "Bacteriophage"],
          quiz: [
            {
              question: "What primary function does the Cas9 protein serve in CRISPR editing?",
              explanation: "Cas9 acts as biological scissors, executing a double-strand break at the target DNA site.",
              options: [
                { letter: "A", text: "It creates custom RNA molecules", is_correct: false },
                { letter: "B", text: "It acts as a molecular enzyme that cuts target DNA", is_correct: true },
                { letter: "C", text: "It repairs broken bacterial membranes", is_correct: false },
                { letter: "D", text: "It replicates sugar structures in the cell", is_correct: false }
              ]
            },
            {
              question: "What guides the Cas9 enzyme to the correct position on the target gene?",
              explanation: "The single guide RNA (gRNA) contains a matching nucleotide sequence that binds to target DNA.",
              options: [
                { letter: "A", text: "Guide RNA (gRNA)", is_correct: true },
                { letter: "B", text: "Cellular Lipid Wall", is_correct: false },
                { letter: "C", text: "Ribosomal Subunits", is_correct: false }
              ]
            },
            {
              question: "Where was the CRISPR system originally discovered?",
              explanation: "Bacteria originally evolved CRISPR as an adaptive immune mechanism against viral attacks.",
              options: [
                { letter: "A", text: "In plant leaves", is_correct: false },
                { letter: "B", text: "In mammalian liver cells", is_correct: false },
                { letter: "C", text: "In bacterial immune defenses against viruses", is_correct: true }
              ]
            }
          ],
          deck_markdown: `# CRISPR Gene Editing — Study Deck\nmode: ${persona}\n\n## Key Takeaways\n- Biological mechanism derived from bacterial viral immunity.\n- Utilizes Cas9 nuclease paired with a single guide RNA (gRNA).\n\n## Quiz Summary\n- 3 questions verified.`
        });
        return;
      }

      // DUMMY PROFILE 2: MITOCHONDRIA
      if (lowerTopic.includes("mitochondria") || lowerTopic.includes("cell")) {
        resolve({
          title: "Mitochondria",
          file_id: "FILE_0X4F2A",
          summary_overview: persona === "eli5"
            ? "Mitochondria are the miniature power stations inside your cells that turn food into usable energy."
            : "Membrane-bound eukaryotic organelles responsible for generating adenosine triphosphate (ATP) through oxidative phosphorylation.",
          takeaways: [
            "Converts nutrients and oxygen into ATP, the universal cellular energy currency.",
            "Contains distinct, circular mitochondrial DNA (mtDNA) inherited matrilineally.",
            "Supports the endosymbiotic theory, suggesting origin from engulfed prokaryotes."
          ],
          metrics: {
            read_time_minutes: "3.2",
            word_count: 640,
            complexity_score_pct: persona === "eli5" ? 25 : 70,
            complexity_label: persona === "eli5" ? "Basic Concept" : "Intermediate Bio"
          },
          related_topics: ["ATP Synthase", "Cellular Respiration", "Endosymbiosis"],
          quiz: [
            {
              question: "What main energy molecule is produced by the mitochondria?",
              explanation: "Adenosine triphosphate (ATP) is the primary energy currency produced inside cells.",
              options: [
                { letter: "A", text: "Glucose", is_correct: false },
                { letter: "B", text: "Adenosine Triphosphate (ATP)", is_correct: true },
                { letter: "C", text: "Lactic Acid", is_correct: false }
              ]
            },
            {
              question: "How is human mitochondrial DNA (mtDNA) inherited?",
              explanation: "Mitochondrial DNA is passed down almost exclusively along the maternal line.",
              options: [
                { letter: "A", text: "Exclusively from the mother", is_correct: true },
                { letter: "B", text: "Exclusively from the father", is_correct: false },
                { letter: "C", text: "Random combination from both parents", is_correct: false }
              ]
            }
          ],
          deck_markdown: `# Mitochondria — Study Deck\n\n## Key Takeaways\n- Cellular power generation.\n- Maternal DNA inheritance.`
        });
        return;
      }

      // GENERIC FALLBACK FOR ANY OTHER SEARCH QUERY
      resolve({
        title: topic,
        file_id: `FILE_0X${Math.floor(Math.random() * 16777215).toString(16).toUpperCase()}`,
        summary_overview: `Simulated live Wikipedia extraction for query target: "${topic}".`,
        takeaways: [
          `Primary foundational principles behind ${topic}.`,
          `Observed structural and operational behaviors within the domain.`,
          `Practical applications and research directions related to ${topic}.`
        ],
        metrics: {
          read_time_minutes: "4.1",
          word_count: 820,
          complexity_score_pct: persona === "eli5" ? 40 : 80,
          complexity_label: persona === "eli5" ? "Beginner" : "Academic"
        },
        related_topics: [`${topic} Foundations`, `History of ${topic}`, `${topic} Analysis`],
        quiz: [
          {
            question: `Which core concept applies directly to ${topic}?`,
            explanation: `This represents a fundamental rule in the study of ${topic}.`,
            options: [
              { letter: "A", text: "Domain-specific primary interaction rule", is_correct: true },
              { letter: "B", text: "Unrelated secondary theory", is_correct: false }
            ]
          }
        ],
        deck_markdown: `# ${topic} — Study Deck\n- Auto-generated dev preview.`
      });

    }, 350);
  });
}