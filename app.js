
const app = document.getElementById("app");

let questions = [];
let current = 0;
let answers = {};
let timeLeft = 60 * 60;
let timer = null;
let submitted = false;

async function loadQuestions() {
  try {
    const response = await fetch("questions.json");
    if (!response.ok) throw new Error("Questions not found");
    questions = await response.json();
  } catch (error) {
    app.innerHTML = `
      <section class="welcome">
        <h2>ಪ್ರಶ್ನೆಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ</h2>
        <p>questions.json ಫೈಲ್ ರಚಿಸಿದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.</p>
      </section>`;
  }
}

function startQuiz() {
  if (!questions.length) {
    alert("ಪ್ರಶ್ನೆಗಳು ಇನ್ನೂ ಲಭ್ಯವಿಲ್ಲ.");
    return;
  }

  current = 0;
  answers = {};
  submitted = false;
  timeLeft = 60 * 60;

  showQuestion();
  timer = setInterval(() => {
    timeLeft--;
    const clock = document.getElementById("timer");
    if (clock) clock.textContent = formatTime(timeLeft);
    if (timeLeft <= 0) submitQuiz();
  }, 1000);
}

function formatTime(seconds) {
  const min = Math.floor(seconds / 60);
  const sec = seconds % 60;
  return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

function showQuestion() {
  const q = questions[current];

  app.innerHTML = `
    <section class="quiz-card">
      <div class="info">
        <span>ಪ್ರಶ್ನೆ ${current + 1}/${questions.length}</span>
        <span id="timer">${formatTime(timeLeft)}</span>
      </div>

      <p><strong>${q.subject}</strong></p>
      <h2>${q.question_kn}</h2>
      <p>${q.question_en}</p>

      <div id="options">
        ${q.options_kn.map((option, i) => `
          <label class="option">
            <input type="radio" name="answer"
              value="${i}"
              ${answers[current] === i ? "checked" : ""}>
            ${String.fromCharCode(65 + i)}. ${option}
            <br><small>${q.options_en[i]}</small>
          </label>
        `).join("")}
      </div>

      <div class="info">
        <button id="prevBtn" ${current === 0 ? "disabled" : ""}>
          ಹಿಂದಿನ ಪ್ರಶ್ನೆ
        </button>
        <button id="nextBtn">
          ${current === questions.length - 1 ? "ಸಲ್ಲಿಸಿ" : "ಮುಂದಿನ ಪ್ರಶ್ನೆ"}
        </button>
      </div>
    </section>`;

  document.querySelectorAll('input[name="answer"]').forEach(input => {
    input.addEventListener("change", e => {
      answers[current] = Number(e.target.value);
    });
  });

  document.getElementById("prevBtn").onclick = () => {
    if (current > 0) {
      current--;
      showQuestion();
    }
  };

  document.getElementById("nextBtn").onclick = () => {
    if (current < questions.length - 1) {
      current++;
      showQuestion();
    } else {
      if (confirm("ನಿಮ್ಮ ಪರೀಕ್ಷೆಯನ್ನು ಸಲ್ಲಿಸಬೇಕೇ?")) {
        submitQuiz();
      }
    }
  };
}

function submitQuiz() {
  if (submitted) return;
  submitted = true;
  clearInterval(timer);

  const score = questions.reduce((total, q, i) => {
    return total + (answers[i] === q.answer ? 1 : 0);
  }, 0);

  const result = {
    date: new Date().toLocaleString(),
    score,
    total: questions.length
  };

  const history = JSON.parse(
    localStorage.getItem("gpstrHistory") || "[]"
  );

  history.push(result);
  localStorage.setItem("gpstrHistory", JSON.stringify(history));

  app.innerHTML = `
    <section class="result-card">
      <h2>ನಿಮ್ಮ ಪರೀಕ್ಷೆಯ ಫಲಿತಾಂಶ</h2>
      <h1>${score} / ${questions.length}</h1>
      <p>ಸರಿಯಾದ ಉತ್ತರಗಳು: ${score}</p>
      <p>ತಪ್ಪಾದ ಅಥವಾ ಉತ್ತರಿಸದ ಪ್ರಶ್ನೆಗಳು: ${questions.length - score}</p>
      <h3>ಉತ್ತರಗಳು ಮತ್ತು ವಿವರಣೆಗಳು</h3>
      ${questions.map((q, i) => `
        <hr>
        <p><strong>ಪ್ರಶ್ನೆ ${i + 1}: ${q.question_kn}</strong></p>
        <p>${q.question_en}</p>
        <p>ನಿಮ್ಮ ಉತ್ತರ: ${
          answers[i] === undefined
            ? "ಉತ್ತರಿಸಿಲ್ಲ"
            : q.options_kn[answers[i]]
        }</p>
        <p>ಸರಿಯಾದ ಉತ್ತರ: ${q.options_kn[q.answer]}</p>
        <p>${q.explanation_kn}</p>
        <p>${q.explanation_en}</p>
      `).join("")}
      <button onclick="startQuiz()">ಮತ್ತೆ ಪರೀಕ್ಷೆ ಬರೆಯಿರಿ</button>
      <button onclick="showHistory()">ಹಿಂದಿನ ಫಲಿತಾಂಶಗಳು</button>
    </section>`;
}

function showHistory() {
  const history = JSON.parse(
    localStorage.getItem("gpstrHistory") || "[]"
  );

  app.innerHTML = `
    <section class="result-card">
      <h2>ಹಿಂದಿನ ಪರೀಕ್ಷೆಗಳ ಫಲಿತಾಂಶ</h2>
      ${history.length
        ? history.map((item, i) => `
          <p>${i + 1}. ${item.date} — ${item.score}/${item.total}</p>
        `).join("")
        : "<p>ಇನ್ನೂ ಯಾವುದೇ ಫಲಿತಾಂಶವಿಲ್ಲ.</p>"
      }
      <button onclick="startQuiz()">ಹೊಸ ಪರೀಕ್ಷೆ</button>
    </section>`;
}

document.getElementById("startBtn").onclick = startQuiz;

loadQuestions();// Register Service Worker for Offline Support
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js")
      .then(() => {
        console.log("GPSTR Quiz Offline Support Enabled");
      })
      .catch((error) => {
        console.error("Service Worker Error:", error);
      });
  });
}
