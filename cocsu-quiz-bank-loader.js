(async function () {
  const area = document.getElementById("quizArea");
  const scoreBox = document.getElementById("quizScore");

  if (!area || !scoreBox) return;

  let bank = [];
  let quiz = [];
  let index = 0;
  let score = 0;

  function shuffle(items) {
    return [...items].sort(() => Math.random() - 0.5);
  }

  function startQuiz() {
    quiz = shuffle(bank).slice(0, 10);
    index = 0;
    score = 0;
    showQuestion();
  }

  function showQuestion() {
    if (index >= quiz.length) {
      area.innerHTML =
        `<h3>Quiz Complete!</h3>
         <p>Your score: ${score}/10</p>
         <button onclick="window.startQuiz()">Try Again</button>`;
      return;
    }

    const q = quiz[index];

    area.innerHTML =
      `<h3>Question ${index + 1}/10</h3>
       <p>${q.question}</p>` +
      ["A", "B", "C", "D"].map(letter =>
        `<button class="answer" data-answer="${letter}">
          ${letter}. ${q.options[letter]}
        </button>`
      ).join("");

    area.querySelectorAll("[data-answer]").forEach(button => {
      button.addEventListener("click", () => {
        const selected = button.dataset.answer;

        if (selected === q.answer) score++;

        scoreBox.textContent =
          `Correct answer: ${q.correct_answer}. Reference: ${q.reference}`;

        area.querySelectorAll("[data-answer]").forEach(b => {
          b.disabled = true;
        });

        const next = document.createElement("button");
        next.textContent = "Next Question";
        next.onclick = () => {
          index++;
          showQuestion();
        };
        area.appendChild(next);
      });
    });
  }

  try {
    const response = await fetch(
      "./cocsu-general-bible-knowledge-2000.json"
    );

    const data = await response.json();
    bank = data.questions;

    window.startQuiz = startQuiz;
    startQuiz();

  } catch (error) {
    area.textContent =
      "Unable to load Bible questions. Please refresh.";
  }
})();
