

export default class Quiz {
  #category = "";
  #difficulty = "";
  #numberOfQuestions = 0;
  #playerName = "";
  #score = 0;
  #questions = [];
  #currentQuestionIndex = 0;
  constructor(category, difficulty, numberOfQuestions, playerName) {
    this.#category = category;
    this.#difficulty = difficulty;
    this.#numberOfQuestions = numberOfQuestions;
    this.#playerName = playerName;
  }

  buildApiUrl() {
    const baseUrl = "https://opentdb.com/api.php";
    const params = new URLSearchParams();
    params.append("amount", this.#numberOfQuestions);
    if (this.#category) {
      params.append("category", this.#category);
    }
    if (this.#difficulty) {
      params.append("difficulty", this.#difficulty);
    }
    return `${baseUrl}?${params.toString()}`;
  }

  async getQuestions() {
    try {
      const url = this.buildApiUrl();
      const res = await fetch(url);
      if (!res.ok) {
        if (res.status === 429) {
          throw new Error(
            "Rate limit exceeded. Please wait a moment and try again.",
          );
        }
        throw new Error("Failed to fetch questions");
      }
      const data = await res.json();
      if (data.response_code === 0) {
        this.#questions = data.results;
      } else {
        throw new Error("API returned error code: " + data.response_code);
      }
    } catch (error) {
      console.error(error);
      throw error;
    }
    return this.#questions;
  }

  incrementScore() {
    this.#score += 1;
  }

  getCurrentQuestionIndex() {
    return this.#currentQuestionIndex;
  }

  getNumberOfQuestions() {
    return this.#numberOfQuestions;
  }

  getScore() {
    return this.#score;
  }

  getCategory() {
    return this.#category;
  }

  getDifficulty() {
    return this.#difficulty;
  }

  getCurrentQuestion() {
    if (
      this.#currentQuestionIndex >= 0 &&
      this.#currentQuestionIndex < this.#questions.length
    ) {
      return this.#questions[this.#currentQuestionIndex];
    }
    return null;
  }

  nextQuestion() {
    this.#currentQuestionIndex++;
    return this.#currentQuestionIndex < this.#questions.length;
  }

  isComplete() {
    return this.#currentQuestionIndex >= this.#questions.length;
  }

  getScorePercentage() {
    return Math.round((this.#score / this.#numberOfQuestions) * 100);
  }

  saveHighScore() {
    const highScores = this.getHighScores();
    const percentage = this.getScorePercentage();
    const newScore = {
      name: this.#playerName,
      score: this.#score,
      total: this.#numberOfQuestions,
      percentage: percentage,
      difficulty: this.#difficulty,
      date: new Date().toISOString(),
    };
    highScores.push(newScore);
    highScores.sort((a, b) => b.percentage - a.percentage);
    const top10 = highScores.slice(0, 10);
    localStorage.setItem("quizHighScores", JSON.stringify(top10));
  }

  getHighScores() {
    try {
      const scores = localStorage.getItem("quizHighScores");
      return scores ? JSON.parse(scores) : [];
    } catch (err) {
      console.log(err);
      return [];
    }
  }

  isHighScore() {
    const highScores = this.getHighScores();
    if (highScores.length < 10) {
      return true;
    }
    const currentPercentage = this.getScorePercentage();
    const lowestScore = highScores[highScores.length - 1];
    return currentPercentage > lowestScore.percentage;
  }

  endQuiz() {
    const percentage = this.getScorePercentage();
    const isHigh = this.isHighScore();

    if (isHigh) {
      this.saveHighScore();
    }

    const highScores = this.getHighScores();
    const scoreDisplay = `${this.#score}/${this.#numberOfQuestions}`;

    let leaderboardHTML = "";
    if (highScores.length > 0) {
      leaderboardHTML = `
        <div class="leaderboard">
          <h4 class="leaderboard-title">
            <i class="fa-solid fa-trophy"></i> Leaderboard
          </h4>
          <ul class="leaderboard-list">
      `;

      highScores.forEach((score, index) => {
        let medalClass = "";
        if (index === 0) medalClass = "gold";
        else if (index === 1) medalClass = "silver";
        else if (index === 2) medalClass = "bronze";

        leaderboardHTML += `
            <li class="leaderboard-item ${medalClass}">
              <span class="leaderboard-rank">#${index + 1}</span>
              <span class="leaderboard-name">${score.name}</span>
              <span class="leaderboard-score">${score.percentage}%</span>
            </li>
        `;
      });

      leaderboardHTML += `
          </ul>
        </div>
      `;
    }

    const newRecordBadge = isHigh
      ? `
      <div class="new-record-badge">
        <i class="fa-solid fa-star"></i> New High Score!
      </div>
    `
      : "";

    return `
      <div class="game-card results-card">
        <h2 class="results-title">Quiz Complete!</h2>
        <p class="results-score-display">${scoreDisplay}</p>
        <p class="results-percentage">${percentage}% Accuracy</p>
        ${newRecordBadge}
        ${leaderboardHTML}
        <div class="action-buttons">
          <button class="btn-restart">
            <i class="fa-solid fa-rotate-right"></i> Play Again
          </button>
        </div>
      </div>
    `;
  }
}
