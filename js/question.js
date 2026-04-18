const correctSound = new Audio(
  "sounds/mixkit-correct-positive-notification-957.mp3",
);
const wrongSound = new Audio("sounds/mixkit-wrong-answer-bass-buzzer-948.mp3");

export default class Question {
  #quiz = null;
  #container = null;
  #onQuizEnd = null;
  #questionData = null;
  #index = 0;
  #question = "";
  #correctAnswer = "";
  #category = "";
  #wrongAnswers = [];
  #allAnswers = [];
  #answered = false;
  #timerInterval = null;
  #timeRemaining = 30;

  constructor(quiz, container, onQuizEnd) {
    this.#quiz = quiz;
    this.#container = container;
    this.#onQuizEnd = onQuizEnd;
    this.#questionData = quiz.getCurrentQuestion();
    this.#index = quiz.getCurrentQuestionIndex();

    this.#question = this.decodeHtml(this.#questionData.question);
    this.#correctAnswer = this.decodeHtml(this.#questionData.correct_answer);
    this.#category = this.decodeHtml(this.#questionData.category);
    this.#wrongAnswers = this.#questionData.incorrect_answers.map((ans) =>
      this.decodeHtml(ans),
    );

    this.#allAnswers = this.shuffleAnswers();
    this.#answered = false;
    this.#timerInterval = null;
    this.#timeRemaining = 30;
  }

  decodeHtml(html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    return doc.documentElement.textContent;
  }

  shuffleAnswers() {
    const answers = [...this.#wrongAnswers, this.#correctAnswer];
    for (let i = answers.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [answers[i], answers[j]] = [answers[j], answers[i]];
    }
    return answers;
  }

  getProgress() {
    return Math.round(
      ((this.#index + 1) / this.#quiz.getNumberOfQuestions()) * 100,
    );
  }

  displayQuestion() {
    const progress = this.getProgress();
    const difficulty = this.#quiz.getDifficulty();
    const difficultyIcons = {
      easy: '<i class="fa-solid fa-face-smile"></i>',
      medium: '<i class="fa-solid fa-face-meh"></i>',
      hard: '<i class="fa-solid fa-skull"></i>',
    };
    const difficultyIcon = difficultyIcons[difficulty] || difficultyIcons.easy;
    const score = this.#quiz.getScore();

    const answersHTML = this.#allAnswers
      .map(
        (answer, idx) => `
      <button class="answer-btn" data-answer="${answer.replace(/"/g, "&quot;")}">
        <span class="answer-key">${idx + 1}</span>
        <span class="answer-text">${answer}</span>
      </button>
    `,
      )
      .join("");

    const html = `
      <div class="game-card question-card">
        <div class="xp-bar-container">
          <div class="xp-bar-header">
            <span class="xp-label"><i class="fa-solid fa-bolt"></i> Progress</span>
            <span class="xp-value">Question ${this.#index + 1}/${this.#quiz.getNumberOfQuestions()}</span>
          </div>
          <div class="xp-bar">
            <div class="xp-bar-fill" style="width: ${progress}%"></div>
          </div>
        </div>

        <div class="stats-row">
          <div class="stat-badge category">
            <i class="fa-solid fa-bookmark"></i>
            <span>${this.#category}</span>
          </div>
          <div class="stat-badge difficulty ${difficulty}">
            ${difficultyIcon}
            <span>${difficulty}</span>
          </div>
          <div class="stat-badge timer">
            <i class="fa-solid fa-stopwatch"></i>
            <span class="timer-value">${this.#timeRemaining}</span>s
          </div>
          <div class="stat-badge counter">
            <i class="fa-solid fa-gamepad"></i>
            <span>${this.#index + 1}/${this.#quiz.getNumberOfQuestions()}</span>
          </div>
        </div>

        <h2 class="question-text">${this.#question}</h2>

        <div class="answers-grid">
          ${answersHTML}
        </div>

        <p class="keyboard-hint">
          <i class="fa-regular fa-keyboard"></i> Press 1-4 to select
        </p>

        <div class="score-panel">
          <div class="score-item">
            <div class="score-item-label">Score</div>
            <div class="score-item-value">${score}</div>
          </div>
        </div>
      </div>
    `;

    this.#container.innerHTML = html;
    this.addEventListeners();
    this.startTimer();
  }

  #keyboardHandler = null;

  addEventListeners() {
    const answerButtons = this.#container.querySelectorAll(".answer-btn");
    answerButtons.forEach((button) => {
      button.addEventListener("click", () => this.checkAnswer(button));
    });

    this.#keyboardHandler = (e) => {
      if (["1", "2", "3", "4"].includes(e.key)) {
        const index = parseInt(e.key) - 1;
        if (answerButtons[index]) {
          this.checkAnswer(answerButtons[index]);
        }
      }
    };
    document.addEventListener("keydown", this.#keyboardHandler);
  }

  removeEventListeners() {
    if (this.#keyboardHandler) {
      document.removeEventListener("keydown", this.#keyboardHandler);
      this.#keyboardHandler = null;
    }
  }

  startTimer() {
    const timerElement = this.#container.querySelector(".timer-value");
    const timerBadge = this.#container.querySelector(".stat-badge.timer");

    this.#timerInterval = setInterval(() => {
      this.#timeRemaining--;
      if (timerElement) {
        timerElement.textContent = this.#timeRemaining;
      }

      if (this.#timeRemaining <= 10 && timerBadge) {
        timerBadge.classList.add("warning");
      }

      if (this.#timeRemaining <= 0) {
        this.stopTimer();
        this.handleTimeUp();
      }
    }, 1000);
  }

  stopTimer() {
    if (this.#timerInterval) {
      clearInterval(this.#timerInterval);
      this.#timerInterval = null;
    }
  }

  handleTimeUp() {
    this.#answered = true;
    this.removeEventListeners();

    const correctButton = Array.from(
      this.#container.querySelectorAll(".answer-btn"),
    ).find((btn) => btn.getAttribute("data-answer") === this.#correctAnswer);
    if (correctButton) {
      correctButton.classList.add("correct");
    }

    const questionCard = this.#container.querySelector(".question-card");
    if (questionCard) {
      const timeUpMsg = document.createElement("div");
      timeUpMsg.className = "time-up-message";
      timeUpMsg.innerHTML = '<i class="fa-solid fa-clock"></i> TIME\'S UP!';
      questionCard.appendChild(timeUpMsg);
    }

    setTimeout(() => {
      this.animateQuestion(300);
    }, 1500);
  }

  checkAnswer(choiceElement) {
    if (this.#answered) {
      return;
    }

    this.#answered = true;
    this.stopTimer();

    const selectedAnswer = choiceElement.getAttribute("data-answer");
    const isCorrect =
      selectedAnswer.toLowerCase() === this.#correctAnswer.toLowerCase();

    if (isCorrect) {
      choiceElement.classList.add("correct");
      correctSound.currentTime = 0;
      correctSound.play();
      this.#quiz.incrementScore();
    } else {
      choiceElement.classList.add("wrong");
      wrongSound.currentTime = 0;
      wrongSound.play();
      this.highlightCorrectAnswer();
    }

    const allButtons = this.#container.querySelectorAll(".answer-btn");
    allButtons.forEach((btn) => {
      if (btn !== choiceElement && !btn.classList.contains("correct-reveal")) {
        btn.classList.add("disabled");
      }
    });

    this.animateQuestion(300);
  }

  highlightCorrectAnswer() {
    const allButtons = this.#container.querySelectorAll(".answer-btn");
    allButtons.forEach((btn) => {
      if (btn.getAttribute("data-answer") === this.#correctAnswer) {
        btn.classList.add("correct-reveal");
      }
    });
  }

  getNextQuestion() {
    const hasMore = this.#quiz.nextQuestion();

    if (hasMore) {
      const nextQuestion = new Question(
        this.#quiz,
        this.#container,
        this.#onQuizEnd,
      );
      nextQuestion.displayQuestion();
    } else {
      this.#container.innerHTML = this.#quiz.endQuiz();

      const restartBtn = this.#container.querySelector(".btn-restart");
      if (restartBtn && this.#onQuizEnd) {
        restartBtn.addEventListener("click", this.#onQuizEnd);
      }
    }
  }

  animateQuestion(duration) {
    setTimeout(() => {
      const questionCard = this.#container.querySelector(".question-card");
      if (questionCard) {
        questionCard.classList.add("exit");
      }
      setTimeout(() => {
        this.getNextQuestion();
      }, duration);
    }, 1500);
  }
}
