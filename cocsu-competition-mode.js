(async function () {
  const area = document.getElementById("quizArea");
  const scoreBox = document.getElementById("quizScore");
  if (!area || !scoreBox) return;

  const TOTAL = 20;
  const TIME = 20;
  let bank = [], questions = [], current = 0;
  let score = 0, timer, timeLeft, player = "Guest";

  const escapeHTML = s => String(s ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[c]));

  const shuffle = a => {
    a = [...a];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  function leaderboard() {
    try {
      return JSON.parse(localStorage.getItem("cocsu_scores") || "[]");
    } catch {
      return [];
    }
  }

  function showSetup(message = "") {
    clearInterval(timer);
    const categories = [...new Set(bank.map(q => q.category))].sort();

    area.innerHTML = `
      <h3>Bible Competition Mode</h3>
      <p>20 questions • 20 seconds per question • 1 point per correct answer.</p>
      ${message ? `<p>${escapeHTML(message)}</p>` : ""}
      <label>Your nickname</label>
      <input id="playerName" maxlength="24" placeholder="Enter nickname">

      <label>Select category</label>
      <select id="category">
        <option value="ALL">All categories</option>
        ${categories.map(c =>
          `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`
        ).join("")}
      </select>

      <button id="beginQuiz">Start Competition</button>

      <h3>Top scores on this device</h3>
      ${leaderboard().sort((a,b)=>b.score-a.score).slice(0,5)
        .map(x=>`<p>${escapeHTML(x.name)} — ${x.score}/20</p>`).join("")}
      <p class="muted">Scores are currently stored on this device only.</p>
    `;

    document.getElementById("beginQuiz").onclick = begin;
    scoreBox.textContent = "";
  }

  function begin() {
    player = document.getElementById("playerName").value.trim() || "Guest";
    const category = document.getElementById("category").value;

    let available = category === "ALL"
      ? bank
      : bank.filter(q => q.category === category);

    const unique = new Map();
    shuffle(available).forEach(q => {
      const key = q.source_fact_id || q.id;
      if (!unique.has(key)) unique.set(key, q);
    });

    available = [...unique.values()];

    if (available.length < TOTAL) {
      showSetup("Not enough distinct questions in this category. Choose All categories.");
      return;
    }

    questions = shuffle(available).slice(0, TOTAL);
    current = 0;
    score = 0;
    showQuestion();
  }

  function showQuestion() {
    clearInterval(timer);
    if (current >= TOTAL) return finish();

    timeLeft = TIME;
    const q = questions[current];

    area.innerHTML = `
      <p>Question ${current + 1} of ${TOTAL}</p>
      <p id="timer">Time: ${timeLeft}s</p>
      <h3>${escapeHTML(q.question)}</h3>
      ${["A","B","C","D"].map(k =>
        `<button class="answer" data-option="${k}">
          ${k}. ${escapeHTML(q.options[k])}
        </button>`
      ).join("")}
      <p>Score: ${score}</p>
    `;

    area.querySelectorAll("[data-option]").forEach(b => {
      b.onclick = () => answer(b.dataset.option, false);
    });

    timer = setInterval(() => {
      timeLeft--;
      document.getElementById("timer").textContent = `Time: ${timeLeft}s`;
      if (timeLeft <= 0) answer(null, true);
    }, 1000);
  }

  function answer(selected, timeout) {
    clearInterval(timer);
    const q = questions[current];
    const correct = selected === q.answer;

    if (correct) score++;

    area.querySelectorAll("[data-option]").forEach(b => {
      b.disabled = true;
      if (b.dataset.option === q.answer) b.classList.add("correct");
      if (b.dataset.option === selected && !correct)
        b.classList.add("wrong");
    });

    scoreBox.textContent =
      `${timeout ? "Time is up." : correct ? "Correct!" : "Incorrect."}
       Answer: ${q.correct_answer}. Reference: ${q.reference}.`;

    const next = document.createElement("button");
    next.textContent = current === TOTAL - 1
      ? "Finish Competition"
      : "Next Question";

    next.onclick = () => {
      current++;
      showQuestion();
    };

    area.appendChild(next);
  }

  function finish() {
    clearInterval(timer);

    const board = leaderboard();
    board.push({name: player, score});
    board.sort((a,b) => b.score-a.score);

    try {
      localStorage.setItem("cocsu_scores", JSON.stringify(board.slice(0,20)));
    } catch {}

    area.innerHTML = `
      <h2>Competition Completed!</h2>
      <h1>${score}/20</h1>
      <p>${escapeHTML(player)}</p>
      <p>${score >= 16 ? "Excellent performance!" :
          score >= 10 ? "Good effort! Keep studying." :
          "Keep practising and growing in the Word."}</p>

      <h3>Top 5 Scores on this device</h3>
      ${board.slice(0,5).map(x =>
        `<p>${escapeHTML(x.name)} — ${x.score}/20</p>`
      ).join("")}

      <button id="playAgain">Play Again</button>
    `;

    document.getElementById("playAgain").onclick = () => showSetup();
    scoreBox.textContent = "Competition completed.";
  }

  try {
    const response = await fetch(
      "./cocsu-general-bible-knowledge-2000.json",
      {cache:"no-store"}
    );

    if (!response.ok) throw new Error("Question bank unavailable");

    const data = await response.json();
    bank = data.questions.filter(q =>
      q.question && q.options && q.answer && q.reference
    );

    window.startQuiz = showSetup;
    showSetup();

  } catch (error) {
    console.error(error);
    area.textContent = "Unable to load the Bible question bank.";
  }
})();
