function addListener(element, event, callback) {
  if (element) {
    element.addEventListener(event, callback);
  }
}

const pageButtons = document.querySelectorAll("[data-page]");
const pages = document.querySelectorAll(".page");
const navLinks = document.querySelectorAll(".nav-link");

function showPage(pageName) {
  const selectedPage = document.getElementById(pageName);

  if (!selectedPage) {
    return;
  }

  pages.forEach(function(page) {
    page.classList.remove("active");
  });

  selectedPage.classList.add("active");

  navLinks.forEach(function(link) {
    link.classList.toggle(
      "active",
      link.dataset.page === pageName
    );
  });

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}


// Navigation buttons.
pageButtons.forEach(function(button) {
  addListener(button, "click", function(event) {
    event.preventDefault();
    showPage(button.dataset.page);
  });
});

const clickableCards = document.querySelectorAll(".card[data-page]");

clickableCards.forEach(function(card) {
  card.style.cursor = "pointer";

  card.addEventListener("click", function(event) {
    if (event.target.closest("button, a")) {
      return;
    }

    showPage(card.dataset.page);
  });
});

const AudioContextClass =
  window.AudioContext || window.webkitAudioContext;

const pianoAudio = AudioContextClass
  ? new AudioContextClass()
  : null;


// Convert note names into frequencies.
function getPianoFrequency(noteName) {
  const noteFrequencies = {
    "C": 0,
    "C#": 1,
    "D": 2,
    "D#": 3,
    "E": 4,
    "F": 5,
    "F#": 6,
    "G": 7,
    "G#": 8,
    "A": 9,
    "A#": 10,
    "B": 11
  };

  const octaveMatch = noteName.match(/[0-9]+/);

  const octave = octaveMatch
    ? Number(octaveMatch[0])
    : 4;

  const note = noteName.replace(/[0-9]/g, "");
  const semitone = noteFrequencies[note];

  if (semitone === undefined) {
    console.error("Unknown note name:", noteName);
    return 261.63;
  }

  const midiNumber = (octave + 1) * 12 + semitone;

  return 440 * Math.pow(2, (midiNumber - 69) / 12);
}


// Play a piano-like electronic tone.
async function playPianoNote(noteName) {
  if (!pianoAudio) {
    console.error("Audio is not supported by this browser.");
    return;
  }

  if (pianoAudio.state === "suspended") {
    await pianoAudio.resume();
  }

  const frequency = getPianoFrequency(noteName);
  const now = pianoAudio.currentTime;

  const oscillator = pianoAudio.createOscillator();
  const gain = pianoAudio.createGain();

  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.35, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);

  oscillator.connect(gain);
  gain.connect(pianoAudio.destination);

  oscillator.start(now);
  oscillator.stop(now + 1.25);
}

const playNoteButton =
  document.getElementById("play-note-btn");

const nextQuestionButton =
  document.getElementById("next-question-btn");

const answerButtons =
  document.querySelectorAll(".answer-btn");

const questionCount =
  document.getElementById("question-count");

const scoreDisplay =
  document.getElementById("score-display");

const progressFill =
  document.getElementById("progress-fill");

const feedbackMessage =
  document.getElementById("feedback-message");

const quizPanel =
  document.getElementById("quiz-panel");

const resultsPanel =
  document.getElementById("results-panel");

const finalScore =
  document.getElementById("final-score");

const finalMessage =
  document.getElementById("final-message");

const restartQuizButton =
  document.getElementById("restart-quiz-btn");


// All 12 chromatic notes.
const quizNotes = [
  "C", "C#", "D", "D#", "E", "F",
  "F#", "G", "G#", "A", "A#", "B"
];

const totalQuestions = 10;

let currentQuestion = 1;
let score = 0;
let correctNote = "";
let previousNote = "";
let hasAnswered = false;
let noteQuizFinished = false;


// Choose a random note without immediately repeating the previous one.
function chooseRandomNote() {
  let newNote;

  do {
    newNote = quizNotes[
      Math.floor(Math.random() * quizNotes.length)
    ];
  } while (
    quizNotes.length > 1 &&
    newNote === previousNote
  );

  previousNote = newNote;

  return newNote;
}


// Play the current question's note.
addListener(playNoteButton, "click", function() {
  playPianoNote(correctNote + "4");
});


// Check the selected answer.
function checkAnswer(selectedNote, button) {
  if (hasAnswered) {
    return;
  }

  hasAnswered = true;

  const isCorrect = selectedNote === correctNote;

  if (isCorrect) {
    score++;

    feedbackMessage.textContent =
      "Correct! You identified the note " + correctNote + ".";

    feedbackMessage.className =
      "feedback-message is-correct";

    button.classList.add("correct");

  } else {
    feedbackMessage.textContent =
      "Not quite! The note was " + correctNote +
      ". Keep listening and try again next time.";

    feedbackMessage.className =
      "feedback-message is-incorrect";

    button.classList.add("incorrect");

    answerButtons.forEach(function(answerButton) {
      if (answerButton.dataset.note === correctNote) {
        answerButton.classList.add("correct");
      }
    });
  }

  answerButtons.forEach(function(answerButton) {
    answerButton.disabled = true;
  });

  scoreDisplay.textContent = "Score: " + score;

  progressFill.style.width =
    (currentQuestion / totalQuestions) * 100 + "%";

  if (currentQuestion === totalQuestions) {
    nextQuestionButton.textContent = "See results →";
  }

  nextQuestionButton.disabled = false;
}


// Connect the answer buttons.
answerButtons.forEach(function(button) {
  addListener(button, "click", function() {
    checkAnswer(button.dataset.note, button);
  });
});


// Move to the next question.
function nextQuestion() {
  if (!hasAnswered) {
    return;
  }

  if (currentQuestion === totalQuestions) {
    showResults();
    return;
  }

  currentQuestion++;
  hasAnswered = false;
  correctNote = chooseRandomNote();

  questionCount.textContent =
    currentQuestion + " / " + totalQuestions;

  answerButtons.forEach(function(button) {
    button.disabled = false;
    button.classList.remove("correct", "incorrect");
  });

  feedbackMessage.textContent =
    "Listen to the note, then choose your answer.";

  feedbackMessage.className = "feedback-message";

  nextQuestionButton.disabled = true;
  nextQuestionButton.textContent = "Next question →";
}


// Show the final quiz results.
function showResults() {
  noteQuizFinished = true;

  quizPanel.hidden = true;
  resultsPanel.hidden = false;

  finalScore.textContent =
    "You scored " + score + " out of " + totalQuestions + ".";

  if (score === totalQuestions) {
    finalMessage.textContent =
      "Perfect score! Excellent listening.";

  } else if (score >= 7) {
    finalMessage.textContent =
      "Great job! Keep practicing to strengthen your pitch recognition.";

  } else {
    finalMessage.textContent =
      "Good start! Replay the notes and practice again to improve.";
  }
}


// Restart the quiz.
function restartQuiz() {
  currentQuestion = 1;
  score = 0;
  previousNote = "";
  hasAnswered = false;
  noteQuizFinished = false;

  correctNote = chooseRandomNote();

  scoreDisplay.textContent = "Score: 0";
  questionCount.textContent = "1 / " + totalQuestions;
  progressFill.style.width = "0%";

  feedbackMessage.textContent =
    "Listen to the note, then choose your answer.";

  feedbackMessage.className = "feedback-message";

  answerButtons.forEach(function(button) {
    button.disabled = false;
    button.classList.remove("correct", "incorrect");
  });

  nextQuestionButton.disabled = true;
  nextQuestionButton.textContent = "Next question →";

  resultsPanel.hidden = true;
  quizPanel.hidden = false;
}


// Connect quiz controls.
addListener(nextQuestionButton, "click", nextQuestion);
addListener(restartQuizButton, "click", restartQuiz);


// Prepare the first question.
correctNote = chooseRandomNote();

const pianoKeys =
  document.querySelectorAll(".piano-key");

const currentNoteDisplay =
  document.getElementById("current-note");

pianoKeys.forEach(function(key) {
  addListener(key, "click", function() {
    const noteName = key.dataset.note;

    playPianoNote(noteName);

    if (currentNoteDisplay) {
      currentNoteDisplay.textContent = noteName;
    }

    key.classList.add("active");

    setTimeout(function() {
      key.classList.remove("active");
    }, 180);
  });
});

const bpmDisplay =
  document.getElementById("bpm-display");

const bpmSlider =
  document.getElementById("bpm-slider");

const decreaseBpmButton =
  document.getElementById("decrease-bpm");

const increaseBpmButton =
  document.getElementById("increase-bpm");

const timeSignatureSelect =
  document.getElementById("time-signature");

const metroVolumeSlider =
  document.getElementById("metro-volume");

const startMetronomeButton =
  document.getElementById("start-metronome");

const stopMetronomeButton =
  document.getElementById("stop-metronome");

const tapTempoButton =
  document.getElementById("tap-tempo");

const beatIndicators =
  document.querySelectorAll(".beat-dot");

const beatCountDisplay =
  document.getElementById("beat-count");

const metronomeMessage =
  document.getElementById("metronome-message");


let bpm = 120;
let currentBeat = 0;
let isMetronomeRunning = false;
let metronomeTimer = null;
let tapTimes = [];


// Update BPM.
function updateBpm(newBpm) {
  bpm = Math.max(40, Math.min(240, newBpm));

  if (bpmDisplay) {
    bpmDisplay.textContent = bpm;
  }

  if (bpmSlider) {
    bpmSlider.value = bpm;
  }
}


// Decrease BPM.
addListener(decreaseBpmButton, "click", function() {
  updateBpm(bpm - 1);
});


// Increase BPM.
addListener(increaseBpmButton, "click", function() {
  updateBpm(bpm + 1);
});


// Update BPM using the slider.
addListener(bpmSlider, "input", function() {
  updateBpm(Number(bpmSlider.value));
});


// Play one metronome click.
function playMetronomeClick(isAccent) {
  if (!pianoAudio) {
    return;
  }

  const now = pianoAudio.currentTime;

  const oscillator = pianoAudio.createOscillator();
  const gain = pianoAudio.createGain();

  oscillator.type = "sine";

  oscillator.frequency.setValueAtTime(
    isAccent ? 1400 : 900,
    now
  );

  const volume = metroVolumeSlider
    ? Number(metroVolumeSlider.value) / 100
    : 1;

  const clickVolume = isAccent ? 0.35 : 0.20;

  gain.gain.setValueAtTime(0.0001, now);

  gain.gain.exponentialRampToValueAtTime(
    Math.max(0.0001, volume * clickVolume),
    now + 0.005
  );

  gain.gain.exponentialRampToValueAtTime(
    0.0001,
    now + 0.07
  );

  oscillator.connect(gain);
  gain.connect(pianoAudio.destination);

  oscillator.start(now);
  oscillator.stop(now + 0.08);
}


// Update the beat display.
function updateBeatDisplay() {
  beatIndicators.forEach(function(dot, index) {
    dot.classList.toggle("active", index === currentBeat);
  });

  if (beatCountDisplay && timeSignatureSelect) {
    beatCountDisplay.textContent =
      "Beat " + (currentBeat + 1) + " of " +
      timeSignatureSelect.value;
  }
}


// Play beats repeatedly.
function metronomeTick() {
  if (!isMetronomeRunning || !timeSignatureSelect) {
    return;
  }

  const beatsPerMeasure =
    Number(timeSignatureSelect.value);

  currentBeat = (currentBeat + 1) % beatsPerMeasure;

  const isAccent = currentBeat === 0;

  playMetronomeClick(isAccent);
  updateBeatDisplay();

  const interval = 60000 / bpm;

  metronomeTimer = setTimeout(metronomeTick, interval);
}


// Start the metronome.
addListener(startMetronomeButton, "click", async function() {
  if (isMetronomeRunning) {
    return;
  }

  if (!pianoAudio) {
    if (metronomeMessage) {
      metronomeMessage.textContent =
        "Audio is not supported by this browser.";
    }
    return;
  }

  if (pianoAudio.state === "suspended") {
    await pianoAudio.resume();
  }

  isMetronomeRunning = true;
  currentBeat = -1;

  startMetronomeButton.disabled = true;

  if (stopMetronomeButton) {
    stopMetronomeButton.disabled = false;
  }

  if (metronomeMessage) {
    metronomeMessage.textContent =
      "Metronome is running. Stay on beat!";
  }

  metronomeTick();
});


// Stop the metronome.
addListener(stopMetronomeButton, "click", function() {
  isMetronomeRunning = false;

  clearTimeout(metronomeTimer);

  if (startMetronomeButton) {
    startMetronomeButton.disabled = false;
  }

  if (stopMetronomeButton) {
    stopMetronomeButton.disabled = true;
  }

  currentBeat = 0;

  beatIndicators.forEach(function(dot, index) {
    dot.classList.toggle("active", index === 0);
  });

  if (beatCountDisplay) {
    beatCountDisplay.textContent = "Ready to begin";
  }

  if (metronomeMessage) {
    metronomeMessage.textContent = "Metronome stopped.";
  }
});


// Tap Tempo.
addListener(tapTempoButton, "click", function() {
  const currentTime = Date.now();

  if (
    tapTimes.length > 0 &&
    currentTime - tapTimes[tapTimes.length - 1] > 2000
  ) {
    tapTimes = [];
  }

  tapTimes.push(currentTime);

  if (tapTimes.length > 5) {
    tapTimes.shift();
  }

  if (tapTimes.length >= 2) {
    let totalInterval = 0;

    for (let i = 1; i < tapTimes.length; i++) {
      totalInterval += tapTimes[i] - tapTimes[i - 1];
    }

    const averageInterval =
      totalInterval / (tapTimes.length - 1);

    const estimatedBpm =
      Math.round(60000 / averageInterval);

    updateBpm(estimatedBpm);

    if (metronomeMessage) {
      metronomeMessage.textContent =
        "Estimated tempo: " + bpm + " BPM.";
    }

  } else if (metronomeMessage) {
    metronomeMessage.textContent =
      "Keep tapping to calculate your tempo.";
  }
});


// Update beat indicators when the time signature changes.
addListener(timeSignatureSelect, "change", function() {
  const beatsPerMeasure =
    Number(timeSignatureSelect.value);

  beatIndicators.forEach(function(dot, index) {
    dot.style.display =
      index < beatsPerMeasure ? "block" : "none";
  });

  currentBeat = 0;

  if (!isMetronomeRunning) {
    beatIndicators.forEach(function(dot, index) {
      dot.classList.toggle("active", index === 0);
    });

    if (beatCountDisplay) {
      beatCountDisplay.textContent = "Ready to begin";
    }
  }
});

updateBpm(120);

const proceedToMemoryButton =
  document.getElementById("proceed-to-memory");

const backToNoteTrainingButton =
  document.getElementById("back-to-note-training-btn");

const memoryPanel =
  document.getElementById("memory-panel");

const memoryLengthSelect =
  document.getElementById("memory-length");

const playSequenceButton =
  document.getElementById("play-sequence-btn");

const memoryAnswerSlots =
  document.getElementById("memory-answer-slots");

const memoryAnswerButtons =
  document.querySelectorAll(".memory-answer-btn");

const memoryFeedback =
  document.getElementById("memory-feedback");

const submitMemoryAnswerButton =
  document.getElementById("submit-memory-answer-btn");

const nextMemorySequenceButton =
  document.getElementById("next-memory-sequence-btn");

const tryAgainMemoryButton =
  document.getElementById("try-again-memory-btn");

const showMemoryAnswerButton =
  document.getElementById("show-memory-answer-btn");

const removeMemoryNoteButton =
  document.getElementById("remove-memory-note-btn");

const clearMemoryAnswerButton =
  document.getElementById("clear-memory-answer-btn");

const trainingTip =
  document.querySelector(".training-tip");

const nextTrainingContainer =
  document.querySelector(".next-training-container");


let memorySequence = [];
let memoryAnswers = [];

let isPlayingSequence = false;
let memoryAnswerSubmitted = false;


// Wait for a specified amount of time.
function memoryDelay(milliseconds) {
  return new Promise(function(resolve) {
    setTimeout(resolve, milliseconds);
  });
}


// Clear the selected answers.
function clearMemoryAnswers() {
  memoryAnswers = [];

  updateMemoryAnswerSlots();

  if (submitMemoryAnswerButton) {
    submitMemoryAnswerButton.disabled = true;
  }
}


// Display the answer slots.
function updateMemoryAnswerSlots() {
  if (!memoryAnswerSlots || !memoryLengthSelect) {
    return;
  }

  const numberOfNotes =
    Number(memoryLengthSelect.value);

  memoryAnswerSlots.innerHTML = "";

  for (let i = 0; i < numberOfNotes; i++) {
    const slot = document.createElement("span");

    slot.className = "memory-slot";
    slot.textContent = memoryAnswers[i] || (i + 1);

    memoryAnswerSlots.appendChild(slot);
  }
}


// Reset Musical Memory.
function resetMemoryTraining() {
  memorySequence = [];
  memoryAnswers = [];

  isPlayingSequence = false;
  memoryAnswerSubmitted = false;

  if (memoryLengthSelect) {
    memoryLengthSelect.value = "3";
    memoryLengthSelect.disabled = false;
  }

  if (playSequenceButton) {
    playSequenceButton.disabled = false;
  }

  if (submitMemoryAnswerButton) {
    submitMemoryAnswerButton.disabled = true;
  }

  if (tryAgainMemoryButton) {
    tryAgainMemoryButton.hidden = true;
  }

  if (showMemoryAnswerButton) {
    showMemoryAnswerButton.hidden = true;
  }

  if (nextMemorySequenceButton) {
    nextMemorySequenceButton.hidden = true;
  }

  memoryAnswerButtons.forEach(function(button) {
    button.disabled = false;
  });

  if (backToNoteTrainingButton) {
    backToNoteTrainingButton.disabled = false;
  }

  if (memoryFeedback) {
    memoryFeedback.textContent =
      "Press Play Sequence to begin.";

    memoryFeedback.className = "feedback-message";
  }

  updateMemoryAnswerSlots();
}


// Switch to Musical Memory.
addListener(proceedToMemoryButton, "click", function() {
  if (quizPanel) quizPanel.hidden = true;
  if (resultsPanel) resultsPanel.hidden = true;

  if (trainingTip) trainingTip.hidden = true;
  if (nextTrainingContainer) nextTrainingContainer.hidden = true;

  if (memoryPanel) memoryPanel.hidden = false;

  resetMemoryTraining();
});


// Return to Note Recognition.
addListener(backToNoteTrainingButton, "click", function() {
  if (isPlayingSequence) {
    return;
  }

  if (memoryPanel) memoryPanel.hidden = true;

  if (trainingTip) trainingTip.hidden = false;
  if (nextTrainingContainer) nextTrainingContainer.hidden = false;

  if (noteQuizFinished) {
    if (resultsPanel) resultsPanel.hidden = false;
    if (quizPanel) quizPanel.hidden = true;
  } else {
    if (quizPanel) quizPanel.hidden = false;
    if (resultsPanel) resultsPanel.hidden = true;
  }
});


// Generate a random sequence.
function generateMemorySequence() {
  const numberOfNotes =
    Number(memoryLengthSelect.value);

  memorySequence = [];

  for (let i = 0; i < numberOfNotes; i++) {
    const randomIndex =
      Math.floor(Math.random() * quizNotes.length);

    memorySequence.push(quizNotes[randomIndex]);
  }
}


// Play the generated sequence.
async function playMemorySequence() {
  if (
    isPlayingSequence ||
    memoryAnswerSubmitted ||
    !memoryLengthSelect
  ) {
    return;
  }

  if (!pianoAudio) {
    if (memoryFeedback) {
      memoryFeedback.textContent =
        "Your browser does not support audio playback.";
    }
    return;
  }

  if (memorySequence.length === 0) {
    generateMemorySequence();
  }

  isPlayingSequence = true;

  playSequenceButton.disabled = true;
  memoryLengthSelect.disabled = true;

  if (backToNoteTrainingButton) {
    backToNoteTrainingButton.disabled = true;
  }

  memoryAnswerButtons.forEach(function(button) {
    button.disabled = true;
  });

  clearMemoryAnswers();

  memoryFeedback.textContent =
    "Listen carefully! Remember the order of the notes.";

  memoryFeedback.className = "feedback-message";

  if (pianoAudio.state === "suspended") {
    await pianoAudio.resume();
  }

  for (let i = 0; i < memorySequence.length; i++) {
    await playPianoNote(memorySequence[i] + "4");

    await memoryDelay(1500);
  }

  isPlayingSequence = false;

  playSequenceButton.disabled = false;
  memoryLengthSelect.disabled = false;

  if (backToNoteTrainingButton) {
    backToNoteTrainingButton.disabled = false;
  }

  memoryAnswerButtons.forEach(function(button) {
    button.disabled = false;
  });

  memoryFeedback.textContent =
    "Your turn! Select the notes in the order you heard them.";
}


// Select an answer note.
memoryAnswerButtons.forEach(function(button) {
  addListener(button, "click", async function() {
    if (
      isPlayingSequence ||
      memorySequence.length === 0 ||
      memoryAnswerSubmitted
    ) {
      return;
    }

    const numberOfNotes =
      Number(memoryLengthSelect.value);

    if (memoryAnswers.length >= numberOfNotes) {
      return;
    }

    await playPianoNote(button.dataset.note + "4");

    memoryAnswers.push(button.dataset.note);

    updateMemoryAnswerSlots();

    if (memoryAnswers.length === numberOfNotes) {
      submitMemoryAnswerButton.disabled = false;

      memoryFeedback.textContent =
        "All notes selected! Submit your answer.";
    }
  });
});


// Remove the last selected note.
addListener(removeMemoryNoteButton, "click", function() {
  if (
    memoryAnswers.length === 0 ||
    memoryAnswerSubmitted ||
    isPlayingSequence
  ) {
    return;
  }

  memoryAnswers.pop();

  updateMemoryAnswerSlots();

  submitMemoryAnswerButton.disabled = true;

  memoryFeedback.textContent =
    "You can continue selecting your notes.";
});


// Clear all selected answers.
addListener(clearMemoryAnswerButton, "click", function() {
  if (memoryAnswerSubmitted || isPlayingSequence) {
    return;
  }

  clearMemoryAnswers();

  memoryFeedback.textContent =
    "Your answer has been cleared.";
});


// Submit and check the sequence.
addListener(submitMemoryAnswerButton, "click", function() {
  if (
    memoryAnswers.length !== memorySequence.length ||
    memoryAnswerSubmitted
  ) {
    return;
  }

  memoryAnswerSubmitted = true;

  let correctPositions = 0;

  const answerSlots =
    memoryAnswerSlots.querySelectorAll(".memory-slot");

  for (let i = 0; i < memorySequence.length; i++) {
    if (memoryAnswers[i] === memorySequence[i]) {
      correctPositions++;

      answerSlots[i].classList.add("is-correct");

    } else {
      answerSlots[i].classList.add("is-incorrect");
    }
  }

  submitMemoryAnswerButton.disabled = true;

  memoryAnswerButtons.forEach(function(button) {
    button.disabled = true;
  });

  playSequenceButton.disabled = true;

  if (correctPositions === memorySequence.length) {
    memoryFeedback.textContent =
      "Perfect! You remembered the entire sequence!";

    memoryFeedback.className =
      "feedback-message is-correct";

    nextMemorySequenceButton.hidden = false;

  } else {
    memoryFeedback.textContent =
      "You got " + correctPositions + " out of " +
      memorySequence.length +
      " notes in the correct positions. " +
      "Would you like to try again or see the correct answer?";

    memoryFeedback.className =
      "feedback-message is-incorrect";

    tryAgainMemoryButton.hidden = false;
    showMemoryAnswerButton.hidden = false;
  }
});


// Try the same sequence again.
addListener(tryAgainMemoryButton, "click", function() {
  memoryAnswers = [];
  memoryAnswerSubmitted = false;

  updateMemoryAnswerSlots();

  submitMemoryAnswerButton.disabled = true;

  memoryAnswerButtons.forEach(function(button) {
    button.disabled = false;
  });

  playSequenceButton.disabled = false;

  tryAgainMemoryButton.hidden = true;
  showMemoryAnswerButton.hidden = true;
  nextMemorySequenceButton.hidden = true;

  memoryFeedback.textContent =
    "Try again! You can replay the same sequence if needed.";

  memoryFeedback.className = "feedback-message";
});


// Reveal the correct sequence.
addListener(showMemoryAnswerButton, "click", function() {
  memoryAnswers = [...memorySequence];

  memoryAnswerSubmitted = true;

  updateMemoryAnswerSlots();

  const answerSlots =
    memoryAnswerSlots.querySelectorAll(".memory-slot");

  answerSlots.forEach(function(slot) {
    slot.classList.add("is-correct");
  });

  memoryAnswerButtons.forEach(function(button) {
    button.disabled = true;
  });

  submitMemoryAnswerButton.disabled = true;
  playSequenceButton.disabled = true;

  tryAgainMemoryButton.hidden = true;
  showMemoryAnswerButton.hidden = true;

  nextMemorySequenceButton.hidden = false;

  memoryFeedback.textContent =
    "Here is the correct sequence: " +
    memorySequence.join(", ") + ".";

  memoryFeedback.className =
    "feedback-message is-correct";
});


// Play the sequence.
addListener(playSequenceButton, "click", playMemorySequence);


// Generate the next sequence.
addListener(nextMemorySequenceButton, "click", function() {
  memorySequence = [];
  memoryAnswers = [];

  memoryAnswerSubmitted = false;

  nextMemorySequenceButton.hidden = true;
  tryAgainMemoryButton.hidden = true;
  showMemoryAnswerButton.hidden = true;

  memoryAnswerButtons.forEach(function(button) {
    button.disabled = false;
  });

  playSequenceButton.disabled = false;
  submitMemoryAnswerButton.disabled = true;

  memoryFeedback.textContent =
    "Listen carefully to the next sequence!";

  memoryFeedback.className = "feedback-message";

  updateMemoryAnswerSlots();

  playMemorySequence();
});


// Change the sequence length.
addListener(memoryLengthSelect, "change", function() {
  memorySequence = [];
  memoryAnswers = [];

  memoryAnswerSubmitted = false;

  submitMemoryAnswerButton.disabled = true;
  playSequenceButton.disabled = false;

  tryAgainMemoryButton.hidden = true;
  showMemoryAnswerButton.hidden = true;
  nextMemorySequenceButton.hidden = true;

  memoryAnswerButtons.forEach(function(button) {
    button.disabled = false;
  });

  memoryFeedback.textContent =
    "Press Play Sequence to hear your new sequence.";

  memoryFeedback.className = "feedback-message";

  updateMemoryAnswerSlots();
});


// Prepare Musical Memory when the page loads.
if (memoryPanel) {
  resetMemoryTraining();
}

const tunerStatus =
  document.getElementById("tuner-status");

const tunerNote =
  document.getElementById("tuner-note");

const tunerOctave =
  document.getElementById("tuner-octave");

const tunerMeter =
  document.getElementById("tuner-meter");

const tunerNeedle =
  document.getElementById("tuner-needle");

const tunerFeedback =
  document.getElementById("tuner-feedback");

const tunerFrequency =
  document.getElementById("tuner-frequency");

const tunerCents =
  document.getElementById("tuner-cents");

const startTunerButton =
  document.getElementById("start-tuner-btn");

const stopTunerButton =
  document.getElementById("stop-tuner-btn");

const tunerMessage =
  document.getElementById("tuner-message");


let tunerStream = null;
let tunerSource = null;
let tunerAnalyser = null;
let tunerAnimationFrame = null;

let isTunerRunning = false;

let tunerWasInTune = false;


// All 12 musical notes.
const tunerNotes = [
  "C", "C#", "D", "D#", "E", "F",
  "F#", "G", "G#", "A", "A#", "B"
];


// TUNER SUCCESS SOUND.
function playTunerSuccessClick() {
  if (!pianoAudio) {
    return;
  }

  const now = pianoAudio.currentTime;

  const oscillator = pianoAudio.createOscillator();
  const gain = pianoAudio.createGain();

  oscillator.type = "sine";

  oscillator.frequency.setValueAtTime(1200, now);

  oscillator.frequency.exponentialRampToValueAtTime(
    1800,
    now + 0.06
  );

  gain.gain.setValueAtTime(0.0001, now);

  gain.gain.exponentialRampToValueAtTime(
    0.18,
    now + 0.01
  );

  gain.gain.exponentialRampToValueAtTime(
    0.0001,
    now + 0.12
  );

  oscillator.connect(gain);
  gain.connect(pianoAudio.destination);

  oscillator.start(now);
  oscillator.stop(now + 0.13);
}


// Convert frequency into a musical note.
function getTunerNote(frequency) {
  const midiNumber =
    69 + 12 * Math.log2(frequency / 440);

  const nearestMidiNote = Math.round(midiNumber);

  const cents =
    Math.round((midiNumber - nearestMidiNote) * 100);

  const noteIndex =
    ((nearestMidiNote % 12) + 12) % 12;

  const octave =
    Math.floor(nearestMidiNote / 12) - 1;

  return {
    note: tunerNotes[noteIndex],
    octave: octave,
    cents: cents,
    midi: nearestMidiNote
  };
}


// Detect the frequency from the microphone.
function detectPitch(buffer, sampleRate) {
  const bufferSize = buffer.length;

  let average = 0;

  for (let i = 0; i < bufferSize; i++) {
    average += buffer[i];
  }

  average /= bufferSize;

  for (let i = 0; i < bufferSize; i++) {
    buffer[i] -= average;
  }

  let rms = 0;

  for (let i = 0; i < bufferSize; i++) {
    rms += buffer[i] * buffer[i];
  }

  rms = Math.sqrt(rms / bufferSize);

  if (rms < 0.01) {
    return -1;
  }

  const minimumFrequency = 65;
  const maximumFrequency = 1000;

  const minimumLag =
    Math.floor(sampleRate / maximumFrequency);

  const maximumLag =
    Math.floor(sampleRate / minimumFrequency);

  let bestLag = -1;
  let bestCorrelation = 0;

  for (
    let lag = minimumLag;
    lag <= maximumLag;
    lag++
  ) {
    let correlation = 0;
    let normalizer = 0;

    for (let i = 0; i < bufferSize - lag; i++) {
      correlation += buffer[i] * buffer[i + lag];
      normalizer += buffer[i] * buffer[i];
    }

    if (normalizer > 0) {
      correlation /= normalizer;
    }

    if (correlation > bestCorrelation) {
      bestCorrelation = correlation;
      bestLag = lag;
    }
  }

  if (bestLag === -1 || bestCorrelation < 0.65) {
    return -1;
  }

  return sampleRate / bestLag;
}


// Update the tuner display.
function updateTunerDisplay(frequency) {
  const detected = getTunerNote(frequency);
  const cents = detected.cents;

  if (tunerNote) {
    tunerNote.textContent = detected.note;
  }

  if (tunerOctave) {
    tunerOctave.textContent = detected.octave;
  }

  if (tunerFrequency) {
    tunerFrequency.textContent =
      frequency.toFixed(2) + " Hz";
  }

  if (tunerCents) {
    tunerCents.textContent =
      (cents > 0 ? "+" : "") + cents + " cents";
  }

  const limitedCents =
    Math.max(-50, Math.min(50, cents));

  if (tunerNeedle) {
    tunerNeedle.style.transform =
      "translateX(" + limitedCents + "%)";
  }

  const statusElements = [
    tunerMeter,
    tunerStatus,
    tunerFeedback
  ];

  statusElements.forEach(function(element) {
    if (element) {
      element.classList.remove(
        "is-flat",
        "is-sharp",
        "is-in-tune"
      );
    }
  });


  if (Math.abs(cents) <= 5) {

    if (!tunerWasInTune) {
      playTunerSuccessClick();
    }

    tunerWasInTune = true;

    if (tunerFeedback) {
      tunerFeedback.textContent = "In Tune";
      tunerFeedback.classList.add("is-in-tune");
    }

    if (tunerStatus) {
      tunerStatus.textContent = "In Tune";
      tunerStatus.classList.add("is-in-tune");
    }

    if (tunerMeter) {
      tunerMeter.classList.add("is-in-tune");
    }

  } else if (cents < 0) {

    tunerWasInTune = false;

    if (tunerFeedback) {
      tunerFeedback.textContent = "Too Flat";
      tunerFeedback.classList.add("is-flat");
    }

    if (tunerStatus) {
      tunerStatus.textContent = "Flat";
      tunerStatus.classList.add("is-flat");
    }

    if (tunerMeter) {
      tunerMeter.classList.add("is-flat");
    }

  } else {

    tunerWasInTune = false;

    if (tunerFeedback) {
      tunerFeedback.textContent = "Too Sharp";
      tunerFeedback.classList.add("is-sharp");
    }

    if (tunerStatus) {
      tunerStatus.textContent = "Sharp";
      tunerStatus.classList.add("is-sharp");
    }

    if (tunerMeter) {
      tunerMeter.classList.add("is-sharp");
    }
  }
}


// Reset the tuner display.
function resetTunerDisplay() {
  tunerWasInTune = false;

  if (tunerNote) {
    tunerNote.textContent = "--";
  }

  if (tunerOctave) {
    tunerOctave.textContent = "";
  }

  if (tunerFrequency) {
    tunerFrequency.textContent = "-- Hz";
  }

  if (tunerCents) {
    tunerCents.textContent = "0 cents";
  }

  if (tunerFeedback) {
    tunerFeedback.textContent = "Waiting for sound...";

    tunerFeedback.classList.remove(
      "is-flat",
      "is-sharp",
      "is-in-tune"
    );
  }

  if (tunerStatus) {
    tunerStatus.textContent = "Not Active";

    tunerStatus.classList.remove(
      "is-flat",
      "is-sharp",
      "is-in-tune"
    );
  }

  if (tunerMeter) {
    tunerMeter.classList.remove(
      "is-flat",
      "is-sharp",
      "is-in-tune"
    );
  }

  if (tunerNeedle) {
    tunerNeedle.style.transform = "translateX(0%)";
  }
}


// Continuously analyze microphone sound.
function tunerLoop() {
  if (
    !isTunerRunning ||
    !tunerAnalyser
  ) {
    return;
  }

  const buffer = new Float32Array(
    tunerAnalyser.fftSize
  );

  tunerAnalyser.getFloatTimeDomainData(buffer);

  const frequency = detectPitch(
    buffer,
    pianoAudio.sampleRate
  );

  if (frequency > 0) {
    updateTunerDisplay(frequency);

  } else {
    tunerWasInTune = false;

    if (tunerFeedback) {
      tunerFeedback.textContent =
        "Listening for a clear note...";

      tunerFeedback.classList.remove(
        "is-flat",
        "is-sharp",
        "is-in-tune"
      );
    }

    if (tunerStatus) {
      tunerStatus.textContent = "Listening";
    }
  }

  tunerAnimationFrame =
    requestAnimationFrame(tunerLoop);
}


// Start the tuner.
async function startTuner() {
  if (isTunerRunning) {
    return;
  }

  if (
    !navigator.mediaDevices ||
    !navigator.mediaDevices.getUserMedia
  ) {
    if (tunerMessage) {
      tunerMessage.textContent =
        "Microphone access is not supported. Try a modern browser and a secure connection.";
    }

    return;
  }

  if (!pianoAudio) {
    if (tunerMessage) {
      tunerMessage.textContent =
        "Audio is not supported by this browser.";
    }

    return;
  }

  try {
    if (tunerMessage) {
      tunerMessage.textContent =
        "Requesting microphone permission...";
    }

    tunerStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false
      }
    });

    if (pianoAudio.state === "suspended") {
      await pianoAudio.resume();
    }

    tunerSource =
      pianoAudio.createMediaStreamSource(tunerStream);

    tunerAnalyser =
      pianoAudio.createAnalyser();

    tunerAnalyser.fftSize = 8192;
    tunerAnalyser.smoothingTimeConstant = 0;

    tunerSource.connect(tunerAnalyser);

    isTunerRunning = true;

    if (startTunerButton) {
      startTunerButton.disabled = true;
    }

    if (stopTunerButton) {
      stopTunerButton.disabled = false;
    }

    if (tunerMessage) {
      tunerMessage.textContent =
        "Microphone active. Play a note or instrument near your microphone.";
    }

    if (tunerStatus) {
      tunerStatus.textContent = "Listening";
    }

    if (tunerFeedback) {
      tunerFeedback.textContent =
        "Play a note to begin tuning.";
    }

    tunerLoop();

  } catch (error) {
    console.error("Tuner microphone error:", error);

    if (tunerMessage) {
      if (error.name === "NotAllowedError") {
        tunerMessage.textContent =
          "Microphone permission was denied. Allow microphone access in your browser settings to use the tuner.";

      } else if (error.name === "NotFoundError") {
        tunerMessage.textContent =
          "No microphone was found. Connect a microphone and try again.";

      } else {
        tunerMessage.textContent =
          "Unable to start the tuner. Check your microphone and try again.";
      }
    }

    stopTuner();
  }
}


// Stop the tuner.
function stopTuner() {
  isTunerRunning = false;

  if (tunerAnimationFrame !== null) {
    cancelAnimationFrame(tunerAnimationFrame);
    tunerAnimationFrame = null;
  }

  if (tunerSource) {
    tunerSource.disconnect();
    tunerSource = null;
  }

  if (tunerStream) {
    tunerStream.getTracks().forEach(function(track) {
      track.stop();
    });

    tunerStream = null;
  }

  tunerAnalyser = null;

  if (startTunerButton) {
    startTunerButton.disabled = false;
  }

  if (stopTunerButton) {
    stopTunerButton.disabled = true;
  }

  resetTunerDisplay();

  if (tunerMessage) {
    tunerMessage.textContent =
      "Tuner stopped. Press Start Tuner when you're ready.";
  }
}


// Connect tuner buttons.
addListener(startTunerButton, "click", startTuner);
addListener(stopTunerButton, "click", stopTuner);


// Prepare the tuner.
resetTunerDisplay();

if (stopTunerButton) {
  stopTunerButton.disabled = true;
}

// Find the Music Theory page elements.
const theoryLessonList =
  document.getElementById("theory-lesson-list");

const theoryLessonView =
  document.getElementById("theory-lesson-view");

const theoryLessonButtons =
  document.querySelectorAll(".theory-lesson-btn");

const theoryBackButton =
  document.getElementById("back-to-theory-lessons");

const theoryCurrentLesson =
  document.getElementById("theory-current-lesson");

const theoryProgressText =
  document.getElementById("theory-progress-text");

const theoryProgressFill =
  document.getElementById("theory-progress-fill");

const theoryLessonLabel =
  document.getElementById("theory-lesson-label");

const theoryLessonTitle =
  document.getElementById("theory-lesson-title");

const theoryLessonDescription =
  document.getElementById("theory-lesson-description");

const theoryLessonMaterial =
  document.getElementById("theory-lesson-material");

const theoryQuizContent =
  document.getElementById("theory-quiz-content");

const theoryQuizFeedback =
  document.getElementById("theory-quiz-feedback");

const checkTheoryAnswerButton =
  document.getElementById("check-theory-answer");

const nextTheoryQuestionButton =
  document.getElementById("next-theory-question");

const retryTheoryQuizButton =
  document.getElementById("retry-theory-quiz");

const theoryQuizResult =
  document.getElementById("theory-quiz-result");

// FIXED: Renamed this HTML element variable to avoid
// conflicting with the numerical theoryQuizScore variable.
const theoryQuizScoreDisplay =
  document.getElementById("theory-quiz-score");

const previousTheoryLessonButton =
  document.getElementById("previous-theory-lesson");

const nextTheoryLessonButton =
  document.getElementById("next-theory-lesson");

const theoryLessons = [

  // LESSON 1: MUSICAL NOTES
  {
    id: "notes",
    title: "Musical Notes",
    description: "Learn the basic building blocks of music.",

    content: `
      <div class="theory-topic-card">
        <h3>What are musical notes?</h3>
        <p>
          Musical notes are symbols used to represent sounds.
          Each note has a name and a specific pitch.
          Notes are the basic building blocks of melodies,
          scales, and chords.
        </p>
      </div>

      <div class="theory-topic-card">
        <h3>The seven natural notes</h3>
        <p>
          Music uses seven basic natural note names.
          They are arranged alphabetically and repeat
          as you move higher or lower in pitch.
        </p>

        <div class="theory-example-box">
          <strong>C - D - E - F - G - A - B</strong>
          <p>After B, the next natural note is C again.</p>
        </div>
      </div>

      <div class="theory-topic-card">
        <h3>Sharps and flats</h3>
        <p>
          There are also notes between some of the natural
          notes. These are represented by accidentals.
        </p>

        <ul>
          <li><strong>Sharp (#):</strong> Raises a note by one semitone.</li>
          <li><strong>Flat (b):</strong> Lowers a note by one semitone.</li>
          <li><strong>Natural (♮):</strong> Cancels a previous sharp or flat.</li>
        </ul>

        <div class="theory-example-box">
          <p>C → C# means C is raised by one semitone.</p>
          <p>D → Db means D is lowered by one semitone.</p>
        </div>
      </div>

      <div class="theory-topic-card">
        <h3>The 12 chromatic notes</h3>
        <p>
          In Western music, an octave is divided into
          twelve semitones.
        </p>

        <div class="theory-example-box">
          <strong>
            C - C# - D - D# - E - F - F# - G - G# - A - A# - B
          </strong>
        </div>

        <p>
          After B, the sequence starts again at C,
          but at a higher octave.
        </p>
      </div>

      <div class="theory-topic-card">
        <h3>Semitones and whole tones</h3>
        <ul>
          <li><strong>Semitone:</strong> The smallest standard distance between two adjacent notes on a piano.</li>
          <li><strong>Whole tone:</strong> A distance equal to two semitones.</li>
        </ul>

        <div class="theory-example-box">
          <p>C to C# = 1 semitone</p>
          <p>C to D = 1 whole tone</p>
          <p>E to F = 1 semitone</p>
        </div>
      </div>
    `,

    questions: [
      {
        question: "How many natural musical note names are there?",
        options: ["5", "7", "10", "12"],
        answer: 1,
        explanation: "There are seven natural notes: A, B, C, D, E, F, and G."
      },
      {
        question: "What does a sharp symbol (#) do?",
        options: [
          "Lowers a note",
          "Raises a note by one semitone",
          "Makes a note louder",
          "Cancels a note"
        ],
        answer: 1,
        explanation: "A sharp raises a note by one semitone."
      },
      {
        question: "How many semitones are in an octave?",
        options: ["7", "8", "10", "12"],
        answer: 3,
        explanation: "An octave contains twelve semitones."
      }
    ]
  },


  // LESSON 2: READING SHEET MUSIC
  {
    id: "sheet",
    title: "Reading Sheet Music",
    description: "Understand the musical staff, clefs, and note positions.",

    content: `
      <div class="theory-topic-card">
        <h3>What is sheet music?</h3>
        <p>
          Sheet music is a written way of representing
          music. It tells musicians which notes to play
          and how long to play them.
        </p>
      </div>

      <div class="theory-topic-card">
        <h3>The musical staff</h3>
        <p>
          A staff consists of five horizontal lines and
          four spaces. Notes are placed on these lines
          and spaces.
        </p>

        <div class="theory-example-box">
          <strong>5 lines + 4 spaces = 1 musical staff</strong>
        </div>
      </div>

      <div class="theory-topic-card">
        <h3>Treble clef</h3>
        <p>
          The treble clef is commonly used for higher
          notes. It is often used for the right hand
          when playing piano.
        </p>

        <div class="theory-example-box">
          <strong>Treble clef lines, bottom to top:</strong>
          <p>E - G - B - D - F</p>
          <strong>Treble clef spaces, bottom to top:</strong>
          <p>F - A - C - E</p>
        </div>
      </div>

      <div class="theory-topic-card">
        <h3>Bass clef</h3>
        <p>
          The bass clef is commonly used for lower notes.
          It is often used for the left hand when playing piano.
        </p>

        <div class="theory-example-box">
          <strong>Bass clef lines, bottom to top:</strong>
          <p>G - B - D - F - A</p>
          <strong>Bass clef spaces, bottom to top:</strong>
          <p>A - C - E - G</p>
        </div>
      </div>

      <div class="theory-topic-card">
        <h3>Ledger lines and middle C</h3>
        <p>
          Ledger lines are short additional lines used
          when notes go above or below the five-line staff.
        </p>
        <p>
          Middle C is an important reference note.
          It is located between the treble and bass staves
          when both are used together.
        </p>
      </div>
    `,

    questions: [
      {
        question: "How many lines are in a standard musical staff?",
        options: ["3", "4", "5", "6"],
        answer: 2,
        explanation: "A standard musical staff has five horizontal lines."
      },
      {
        question: "What are the treble clef lines from bottom to top?",
        options: [
          "F - A - C - E - G",
          "E - G - B - D - F",
          "G - B - D - F - A",
          "A - C - E - G - B"
        ],
        answer: 1,
        explanation: "The treble clef lines are E, G, B, D, and F."
      },
      {
        question: "Which clef is commonly used for lower notes?",
        options: [
          "Treble clef",
          "Bass clef",
          "Alto clef",
          "Tenor clef"
        ],
        answer: 1,
        explanation: "The bass clef is commonly used for lower notes."
      }
    ]
  },


  // LESSON 3: RHYTHM AND TIMING
  {
    id: "rhythm",
    title: "Rhythm and Timing",
    description: "Learn note durations, beats, tempo, and time signatures.",

    content: `
      <div class="theory-topic-card">
        <h3>What is rhythm?</h3>
        <p>
          Rhythm is the arrangement of sounds and silences
          over time. It gives music its pattern and movement.
        </p>
      </div>

      <div class="theory-topic-card">
        <h3>What is a beat?</h3>
        <p>
          A beat is the steady pulse that you feel in music.
          It is what you commonly count when tapping your
          foot along with a song.
        </p>
      </div>

      <div class="theory-topic-card">
        <h3>Note durations</h3>
        <p>
          Different note symbols represent different
          durations.
        </p>

        <div class="theory-example-box">
          <p><strong>Whole note:</strong> 4 beats in 4/4 time.</p>
          <p><strong>Half note:</strong> 2 beats.</p>
          <p><strong>Quarter note:</strong> 1 beat.</p>
          <p><strong>Eighth note:</strong> 1/2 beat.</p>
        </div>

        <p>
          The exact duration depends on the time signature
          and the tempo.
        </p>
      </div>

      <div class="theory-topic-card">
        <h3>Rests</h3>
        <p>
          Rests represent silence. Just like notes,
          rests have different durations.
        </p>

        <div class="theory-example-box">
          <p>Whole rest = 4 beats in 4/4 time.</p>
          <p>Half rest = 2 beats.</p>
          <p>Quarter rest = 1 beat.</p>
        </div>
      </div>

      <div class="theory-topic-card">
        <h3>Tempo and BPM</h3>
        <p>
          Tempo describes how fast or slow the beat is.
          BPM means beats per minute.
        </p>

        <div class="theory-example-box">
          <p>60 BPM = 60 beats in one minute.</p>
          <p>120 BPM = 120 beats in one minute.</p>
        </div>
      </div>

      <div class="theory-topic-card">
        <h3>Time signatures</h3>
        <p>
          A time signature tells you how beats are grouped
          into measures.
        </p>

        <div class="theory-example-box">
          <p><strong>4/4:</strong> Four quarter-note beats per measure.</p>
          <p><strong>3/4:</strong> Three quarter-note beats per measure.</p>
          <p><strong>2/4:</strong> Two quarter-note beats per measure.</p>
        </div>
      </div>
    `,

    questions: [
      {
        question: "What does BPM stand for?",
        options: [
          "Bars Per Measure",
          "Beats Per Minute",
          "Basic Piano Music",
          "Beats Per Melody"
        ],
        answer: 1,
        explanation: "BPM means beats per minute."
      },
      {
        question: "How many quarter-note beats are in a 4/4 measure?",
        options: ["2", "3", "4", "8"],
        answer: 2,
        explanation: "A 4/4 measure contains four quarter-note beats."
      },
      {
        question: "What does a rest represent?",
        options: [
          "A louder sound",
          "A higher pitch",
          "Silence",
          "A faster tempo"
        ],
        answer: 2,
        explanation: "A rest represents a period of silence."
      }
    ]
  },


  // LESSON 4: MUSICAL SCALES
  {
    id: "scales",
    title: "Musical Scales",
    description: "Discover major and minor scales and their patterns.",

    content: `
      <div class="theory-topic-card">
        <h3>What is a musical scale?</h3>
        <p>
          A musical scale is an organized sequence of notes
          arranged from low to high or high to low.
          Scales provide the foundation for melodies and harmony.
        </p>
      </div>

      <div class="theory-topic-card">
        <h3>Whole steps and half steps</h3>
        <p>
          Scales are built using specific distances
          between notes.
        </p>

        <div class="theory-example-box">
          <p><strong>Half step:</strong> One semitone.</p>
          <p><strong>Whole step:</strong> Two semitones.</p>
        </div>
      </div>

      <div class="theory-topic-card">
        <h3>Major scale</h3>
        <p>
          The major scale commonly sounds bright or happy.
          It follows this pattern:
        </p>

        <div class="theory-example-box">
          <strong>W - W - H - W - W - W - H</strong>
          <p>W = Whole step</p>
          <p>H = Half step</p>
        </div>

        <p><strong>Example: C Major</strong></p>
        <p>C - D - E - F - G - A - B - C</p>
      </div>

      <div class="theory-topic-card">
        <h3>Natural minor scale</h3>
        <p>
          The natural minor scale often has a darker
          or more serious sound.
        </p>

        <div class="theory-example-box">
          <strong>W - H - W - W - H - W - W</strong>
        </div>

        <p><strong>Example: A Natural Minor</strong></p>
        <p>A - B - C - D - E - F - G - A</p>
      </div>

      <div class="theory-topic-card">
        <h3>Relative major and minor</h3>
        <p>
          Every major scale has a relative minor scale
          that shares the same notes.
        </p>

        <div class="theory-example-box">
          <p>C Major and A Minor share the same natural notes.</p>
          <p>Both use C, D, E, F, G, A, and B.</p>
        </div>
      </div>
    `,

    questions: [
      {
        question: "What is the pattern of a major scale?",
        options: [
          "W - H - W - W - H - W - W",
          "W - W - H - W - W - W - H",
          "H - W - W - H - W - W - W",
          "W - W - W - W - W - W - W"
        ],
        answer: 1,
        explanation: "The major scale pattern is W-W-H-W-W-W-H."
      },
      {
        question: "Which scale is commonly associated with a darker sound?",
        options: [
          "Major scale",
          "Natural minor scale",
          "Chromatic scale",
          "Pentatonic major scale"
        ],
        answer: 1,
        explanation: "The natural minor scale often has a darker or more serious sound."
      },
      {
        question: "What is the relative minor of C Major?",
        options: ["D Minor", "E Minor", "A Minor", "G Minor"],
        answer: 2,
        explanation: "A Minor is the relative minor of C Major."
      }
    ]
  },


  // LESSON 5: CHORDS
  {
    id: "chords",
    title: "Chords",
    description: "Understand how notes combine to create harmony.",

    content: `
      <div class="theory-topic-card">
        <h3>What is a chord?</h3>
        <p>
          A chord is a group of notes played together.
          Chords create harmony and support melodies.
        </p>
      </div>

      <div class="theory-topic-card">
        <h3>Triads</h3>
        <p>
          A triad is a basic chord made up of three notes.
          These notes are called:
        </p>

        <ul>
          <li><strong>Root:</strong> The starting note.</li>
          <li><strong>Third:</strong> The note a third above the root.</li>
          <li><strong>Fifth:</strong> The note a fifth above the root.</li>
        </ul>
      </div>

      <div class="theory-topic-card">
        <h3>Major chords</h3>
        <p>
          A major triad uses the root, major third,
          and perfect fifth.
        </p>

        <div class="theory-example-box">
          <strong>Formula: 1 - 3 - 5</strong>
          <p>C Major = C - E - G</p>
        </div>
      </div>

      <div class="theory-topic-card">
        <h3>Minor chords</h3>
        <p>
          A minor triad uses the root, minor third,
          and perfect fifth.
        </p>

        <div class="theory-example-box">
          <strong>Formula: 1 - b3 - 5</strong>
          <p>C Minor = C - Eb - G</p>
        </div>
      </div>

      <div class="theory-topic-card">
        <h3>Diminished chords</h3>
        <p>
          A diminished triad uses the root, minor third,
          and diminished fifth.
        </p>

        <div class="theory-example-box">
          <strong>Formula: 1 - b3 - b5</strong>
          <p>C Diminished = C - Eb - Gb</p>
        </div>
      </div>

      <div class="theory-topic-card">
        <h3>Seventh chords</h3>
        <p>
          Seventh chords add another note to a basic
          triad, creating a four-note chord.
        </p>

        <div class="theory-example-box">
          <p>Cmaj7 = C - E - G - B</p>
          <p>C7 = C - E - G - Bb</p>
        </div>
      </div>
    `,

    questions: [
      {
        question: "How many notes are in a basic triad?",
        options: ["2", "3", "4", "5"],
        answer: 1,
        explanation: "A triad contains three notes."
      },
      {
        question: "What is the formula of a major triad?",
        options: [
          "1 - b3 - 5",
          "1 - 3 - 5",
          "1 - b3 - b5",
          "1 - 4 - 5"
        ],
        answer: 1,
        explanation: "A major triad uses the root, major third, and perfect fifth."
      },
      {
        question: "Which notes form a C Major chord?",
        options: [
          "C - Eb - G",
          "C - E - G",
          "C - E - Gb",
          "C - F - G"
        ],
        answer: 1,
        explanation: "C Major consists of C, E, and G."
      }
    ]
  },


  // LESSON 6: INTERVALS
  {
    id: "intervals",
    title: "Musical Intervals",
    description: "Learn the distance between two musical notes.",

    content: `
      <div class="theory-topic-card">
        <h3>What is an interval?</h3>
        <p>
          An interval is the distance in pitch between
          two notes. Intervals help explain melodies,
          chords, and harmony.
        </p>
      </div>

      <div class="theory-topic-card">
        <h3>Measuring intervals</h3>
        <p>
          Intervals can be measured using semitones.
          On a piano, each adjacent key is one semitone
          away from the next key.
        </p>

        <div class="theory-example-box">
          <p>C to C# = 1 semitone</p>
          <p>C to D = 2 semitones</p>
          <p>C to E = 4 semitones</p>
        </div>
      </div>

      <div class="theory-topic-card">
        <h3>Common intervals</h3>

        <div class="theory-example-box">
          <p><strong>Perfect unison:</strong> 0 semitones.</p>
          <p><strong>Minor second:</strong> 1 semitone.</p>
          <p><strong>Major second:</strong> 2 semitones.</p>
          <p><strong>Minor third:</strong> 3 semitones.</p>
          <p><strong>Major third:</strong> 4 semitones.</p>
          <p><strong>Perfect fourth:</strong> 5 semitones.</p>
          <p><strong>Perfect fifth:</strong> 7 semitones.</p>
          <p><strong>Octave:</strong> 12 semitones.</p>
        </div>
      </div>

      <div class="theory-topic-card">
        <h3>Examples using C</h3>

        <div class="theory-example-box">
          <p>C to D = Major second.</p>
          <p>C to Eb = Minor third.</p>
          <p>C to E = Major third.</p>
          <p>C to G = Perfect fifth.</p>
          <p>C to C (higher octave) = Perfect octave.</p>
        </div>
      </div>
    `,

    questions: [
      {
        question: "How many semitones are in a perfect fifth?",
        options: ["3", "4", "5", "7"],
        answer: 3,
        explanation: "A perfect fifth spans seven semitones."
      },
      {
        question: "How many semitones are in a major third?",
        options: ["2", "3", "4", "5"],
        answer: 2,
        explanation: "A major third spans four semitones."
      },
      {
        question: "What is the distance of an octave?",
        options: ["5 semitones", "7 semitones", "10 semitones", "12 semitones"],
        answer: 3,
        explanation: "An octave spans twelve semitones."
      }
    ]
  },


  // LESSON 7: CIRCLE OF FIFTHS
  {
    id: "circle",
    title: "Circle of Fifths",
    description: "Explore key relationships and the order of fifths.",

    content: `
      <div class="theory-topic-card">
        <h3>What is the Circle of Fifths?</h3>
        <p>
          The Circle of Fifths is a diagram that organizes
          musical keys according to their relationships.
          It helps musicians understand key signatures,
          scales, and chord progressions.
        </p>
      </div>

      <div class="theory-topic-card">
        <h3>The clockwise order</h3>
        <p>
          Moving clockwise around the circle follows
          the order of perfect fifths.
        </p>

        <div class="theory-example-box">
          <strong>C - G - D - A - E - B - F# - C#</strong>
          <p>Each step moves up by a perfect fifth.</p>
        </div>
      </div>

      <div class="theory-topic-card">
        <h3>The counterclockwise order</h3>
        <p>
          Moving counterclockwise follows the order
          of perfect fourths.
        </p>

        <div class="theory-example-box">
          <strong>C - F - Bb - Eb - Ab - Db - Gb</strong>
        </div>
      </div>

      <div class="theory-topic-card">
        <h3>Key signatures</h3>
        <p>
          The Circle of Fifths helps you identify how many
          sharps or flats are in a major key.
        </p>

        <div class="theory-example-box">
          <p>C Major = No sharps or flats.</p>
          <p>G Major = 1 sharp.</p>
          <p>D Major = 2 sharps.</p>
          <p>F Major = 1 flat.</p>
          <p>Bb Major = 2 flats.</p>
        </div>
      </div>

      <div class="theory-topic-card">
        <h3>Relative minor keys</h3>
        <p>
          Every major key has a relative minor key.
          They share the same key signature.
        </p>

        <div class="theory-example-box">
          <p>C Major = A Minor.</p>
          <p>G Major = E Minor.</p>
          <p>D Major = B Minor.</p>
          <p>F Major = D Minor.</p>
        </div>
      </div>

      <div class="theory-topic-card">
        <h3>Why is it useful?</h3>
        <p>
          Musicians use the Circle of Fifths to understand
          key signatures, find related keys, build chord
          progressions, and compose music.
        </p>
      </div>
    `,

    questions: [
      {
        question: "Which key comes after C when moving clockwise?",
        options: ["F", "G", "D", "A"],
        answer: 1,
        explanation: "G comes after C in the clockwise Circle of Fifths."
      },
      {
        question: "How many sharps are in G Major?",
        options: ["None", "1", "2", "3"],
        answer: 1,
        explanation: "G Major has one sharp: F#."
      },
      {
        question: "What is the relative minor of G Major?",
        options: ["A Minor", "B Minor", "E Minor", "D Minor"],
        answer: 2,
        explanation: "E Minor is the relative minor of G Major."
      }
    ]
  }

];

let currentTheoryLessonIndex = 0;
let currentTheoryQuestionIndex = 0;
let selectedTheoryAnswer = null;

// This variable stores the numerical quiz score.
let theoryQuizScore = 0;

let theoryQuestionAnswered = false;

function openTheoryLesson(lessonId) {
  const lessonIndex = theoryLessons.findIndex(function(lesson) {
    return lesson.id === lessonId;
  });

  if (lessonIndex === -1) {
    return;
  }

  currentTheoryLessonIndex = lessonIndex;

  if (theoryLessonList) {
    theoryLessonList.hidden = true;
  }

  if (theoryLessonView) {
    theoryLessonView.hidden = false;
  }

  displayTheoryLesson();
}

function displayTheoryLesson() {
  const lesson = theoryLessons[currentTheoryLessonIndex];

  if (!lesson) {
    return;
  }

  const lessonNumber =
    String(currentTheoryLessonIndex + 1).padStart(2, "0");

  if (theoryCurrentLesson) {
    theoryCurrentLesson.textContent =
      "LESSON " + lessonNumber;
  }

  if (theoryLessonLabel) {
    theoryLessonLabel.textContent =
      "LESSON " + lessonNumber;
  }

  if (theoryLessonTitle) {
    theoryLessonTitle.textContent = lesson.title;
  }

  if (theoryLessonDescription) {
    theoryLessonDescription.textContent = lesson.description;
  }

  
  if (theoryLessonMaterial) {
    // Extra visuals are added only to the two lessons that need diagrams.
    const lessonVisuals = {
      sheet: `
        <div class="theory-staff-card">
          <span class="theory-example-label">TREBLE STAFF • LINES FROM BOTTOM TO TOP</span>
          <svg class="theory-staff-svg" viewBox="0 0 620 190" role="img" aria-label="Treble clef staff showing E G B D F">
            <g class="staff-lines">
              <line x1="82" y1="42" x2="590" y2="42"/><line x1="82" y1="66" x2="590" y2="66"/>
              <line x1="82" y1="90" x2="590" y2="90"/><line x1="82" y1="114" x2="590" y2="114"/>
              <line x1="82" y1="138" x2="590" y2="138"/>
            </g>
            <text class="clef-symbol" x="24" y="137">𝄞</text>
            <g class="staff-notes">
              <circle cx="150" cy="138" r="7"/><circle cx="235" cy="114" r="7"/><circle cx="320" cy="90" r="7"/><circle cx="405" cy="66" r="7"/><circle cx="490" cy="42" r="7"/>
            </g>
            <g class="staff-note-labels"><text x="150" y="166">E</text><text x="235" y="166">G</text><text x="320" y="166">B</text><text x="405" y="166">D</text><text x="490" y="166">F</text></g>
          </svg>
          <p class="theory-diagram-caption">The five lines spell <strong>E–G–B–D–F</strong>. The spaces, from bottom to top, spell <strong>F–A–C–E</strong>.</p>
        </div>
        <div class="theory-staff-card">
          <span class="theory-example-label">BASS STAFF • LINES FROM BOTTOM TO TOP</span>
          <svg class="theory-staff-svg" viewBox="0 0 620 190" role="img" aria-label="Bass clef staff showing G B D F A">
            <g class="staff-lines">
              <line x1="82" y1="42" x2="590" y2="42"/><line x1="82" y1="66" x2="590" y2="66"/>
              <line x1="82" y1="90" x2="590" y2="90"/><line x1="82" y1="114" x2="590" y2="114"/>
              <line x1="82" y1="138" x2="590" y2="138"/>
            </g>
            <text class="clef-symbol bass-clef-symbol" x="20" y="119">𝄢</text>
            <g class="staff-notes">
              <circle cx="150" cy="138" r="7"/><circle cx="235" cy="114" r="7"/><circle cx="320" cy="90" r="7"/><circle cx="405" cy="66" r="7"/><circle cx="490" cy="42" r="7"/>
            </g>
            <g class="staff-note-labels"><text x="150" y="166">G</text><text x="235" y="166">B</text><text x="320" y="166">D</text><text x="405" y="166">F</text><text x="490" y="166">A</text></g>
          </svg>
          <p class="theory-diagram-caption">The five lines spell <strong>G–B–D–F–A</strong>. The spaces, from bottom to top, spell <strong>A–C–E–G</strong>.</p>
        </div>
        <div class="theory-staff-card">
          <span class="theory-example-label">MIDDLE C AND LEDGER LINES</span>
          <svg class="theory-staff-svg middle-c-svg" viewBox="0 0 620 170" role="img" aria-label="Middle C on a ledger line below the treble staff">
            <g class="staff-lines"><line x1="70" y1="30" x2="570" y2="30"/><line x1="70" y1="48" x2="570" y2="48"/><line x1="70" y1="66" x2="570" y2="66"/><line x1="70" y1="84" x2="570" y2="84"/><line x1="70" y1="102" x2="570" y2="102"/></g>
            <line class="ledger-line" x1="270" y1="138" x2="350" y2="138"/>
            <ellipse class="middle-c-note" cx="310" cy="138" rx="9" ry="6"/>
            <text class="middle-c-label" x="420" y="143">Middle C</text>
          </svg>
          <p class="theory-diagram-caption">A ledger line extends the staff so notes outside the five lines can be written clearly.</p>
        </div>
      `,
      circle: `
        <div class="theory-circle-card">
          <svg class="circle-of-fifths-svg" viewBox="0 0 520 520" role="img" aria-label="Circle of Fifths showing twelve major keys and their relative minor keys">
            <circle class="circle-ring" cx="260" cy="260" r="190"/>
            <circle class="circle-inner-ring" cx="260" cy="260" r="128"/>
            <g class="circle-key major"><text x="260" y="56">C</text><text x="355" y="82">G</text><text x="425" y="151">D</text><text x="451" y="265">A</text><text x="425" y="377">E</text><text x="355" y="447">B</text><text x="260" y="474">F♯ / G♭</text><text x="165" y="447">D♭</text><text x="95" y="377">A♭</text><text x="69" y="265">E♭</text><text x="95" y="151">B♭</text><text x="165" y="82">F</text></g>
            <g class="circle-key minor"><text x="260" y="112">Am</text><text x="326" y="132">Em</text><text x="374" y="184">Bm</text><text x="389" y="266">F♯m</text><text x="374" y="342">C♯m</text><text x="326" y="394">G♯m</text><text x="260" y="412">D♯m / E♭m</text><text x="194" y="394">B♭m</text><text x="146" y="342">Fm</text><text x="131" y="266">Cm</text><text x="146" y="184">Gm</text><text x="194" y="132">Dm</text></g>
            <text class="circle-center-title" x="260" y="244">CIRCLE</text><text class="circle-center-title" x="260" y="273">OF FIFTHS</text><text class="circle-center-subtitle" x="260" y="300">major + relative minor</text>
          </svg>
          <p class="theory-diagram-caption">Move clockwise to add one sharp (or remove one flat). Move counterclockwise to add one flat (or remove one sharp). F♯ major and G♭ major are enharmonic keys.</p>
        </div>
      `
    };

    // Extra beginner-friendly explanations expand every lesson.
    
const lessonExtensions = {

  notes: `
    <div class="theory-topic-card">
      <h3>Understanding pitch and frequency</h3>
      <p>Pitch describes how high or low a sound seems to our ears. It is related to the frequency of a sound wave, measured in Hertz (Hz). A higher frequency generally produces a higher-pitched sound, while a lower frequency produces a lower-pitched sound.</p>
      <p>For example, the C note in a higher octave sounds higher than the C note in a lower octave. Both are still called C because they share the same note name.</p>
    </div>
    <div class="theory-topic-card">
      <h3>Understanding octaves</h3>
      <p>An octave is the distance between one note and the next note with the same name at a higher or lower pitch. In an octave, the higher note has twice the frequency of the lower note.</p>
      <div class="theory-example-box">
        <strong>Example: C4 and C5</strong>
        <p>C5 is one octave higher than C4.</p>
      </div>
    </div>
    <div class="theory-topic-card">
      <h3>Enharmonic equivalents</h3>
      <p>Some notes have different written names but sound the same on a standard piano. These are called enharmonic equivalents.</p>
      <div class="theory-example-box">
        <strong>C♯ = D♭</strong>
        <p>Both names refer to the same piano key in standard equal temperament. The spelling used depends on the musical key and context.</p>
      </div>
    </div>
  `,

  sheet: `
    <div class="theory-topic-card">
      <h3>How to identify a note on the staff</h3>
      <p>Before reading a note, identify the clef at the beginning of the staff. The clef tells you which pitches belong to the lines and spaces.</p>
      <p>Start from the bottom line and count upward through the musical alphabet. Notes alternate between lines and spaces. Once you know the clef, you can identify the note's letter name.</p>
    </div>
    <div class="theory-topic-card">
      <h3>Ledger lines</h3>
      <p>Sometimes a note is too high or too low to fit inside the five-line staff. Short additional lines called ledger lines are used to write these notes.</p>
      <p>Middle C is a common example. It is written on a ledger line below the treble staff or above the bass staff.</p>
    </div>
    <div class="theory-topic-card">
      <h3>Measures and bar lines</h3>
      <p>Sheet music is divided into smaller sections called measures or bars. Vertical bar lines separate these measures. The time signature tells musicians how beats are grouped inside each measure.</p>
    </div>
    <div class="theory-topic-card">
      <h3>Dynamics and expression</h3>
      <p>Music notation also communicates how a piece should be performed. Dynamic markings indicate volume, while tempo markings indicate speed.</p>
      <div class="theory-example-box">
        <p><strong>p — Piano:</strong> Play softly.</p>
        <p><strong>f — Forte:</strong> Play loudly.</p>
        <p><strong>pp — Pianissimo:</strong> Play very softly.</p>
        <p><strong>ff — Fortissimo:</strong> Play very loudly.</p>
      </div>
    </div>
  `,

  rhythm: `
    <div class="theory-topic-card">
      <h3>Understanding dotted notes</h3>
      <p>A dot placed after a note increases its duration by half of its original value. This allows musicians to create longer and more varied rhythmic patterns.</p>
      <div class="theory-example-box">
        <p><strong>Dotted half note:</strong> 2 + 1 = 3 beats.</p>
        <p><strong>Dotted quarter note:</strong> 1 + 0.5 = 1.5 beats.</p>
      </div>
    </div>
    <div class="theory-topic-card">
      <h3>Syncopation</h3>
      <p>Syncopation happens when musical emphasis is placed on unexpected beats or between the main beats. Instead of emphasizing only the regular strong beats, the rhythm highlights weaker parts of the measure.</p>
      <p>This creates a feeling of movement and surprise. Syncopation is common in jazz, funk, pop, and many dance styles.</p>
    </div>
    <div class="theory-topic-card">
      <h3>Ties and slurs</h3>
      <p>A tie connects two notes of the same pitch, combining their durations into one longer sound. A slur is a curved line that tells the performer to connect notes smoothly.</p>
      <p>Although they look similar in notation, they communicate different musical instructions.</p>
    </div>
    <div class="theory-topic-card">
      <h3>Developing a steady sense of rhythm</h3>
      <p>One of the best ways to improve rhythm is to count along with a metronome. Start slowly, tap your foot on each beat, and gradually introduce shorter note values such as eighth notes.</p>
    </div>
  `,

  scales: `
    <div class="theory-topic-card">
      <h3>Understanding scale degrees</h3>
      <p>Each note in a scale has a number called its scale degree. The first degree is called the tonic, which acts as the tonal center or home note of the scale.</p>
      <div class="theory-example-box">
        <strong>C Major Scale</strong>
        <p>C – D – E – F – G – A – B</p>
        <p>1 – 2 – 3 – 4 – 5 – 6 – 7</p>
      </div>
      <p>The fifth degree is called the dominant, and the fourth degree is called the subdominant. These scale degrees are especially important when building chord progressions.</p>
    </div>
    <div class="theory-topic-card">
      <h3>Other types of scales</h3>
      <p>Major and minor scales are not the only types of scales used in music. Other scales provide different sounds and musical possibilities.</p>
      <div class="theory-example-box">
        <p><strong>Major pentatonic:</strong> A five-note scale often used in pop and folk music.</p>
        <p><strong>Minor pentatonic:</strong> A five-note scale commonly used in blues and rock.</p>
        <p><strong>Chromatic scale:</strong> A sequence containing all twelve pitch classes.</p>
      </div>
    </div>
    <div class="theory-topic-card">
      <h3>Why scales matter</h3>
      <p>Scales help musicians understand which notes commonly belong together in a key. They are useful when composing melodies, improvising, practicing instruments, and learning songs by ear.</p>
      <p>Practicing scales slowly and consistently also improves familiarity with the notes on an instrument.</p>
    </div>
  `,

  chords: `
    <div class="theory-topic-card">
      <h3>How chords create harmony</h3>
      <p>Harmony happens when different pitches sound together or relate to one another. Chords are one of the main ways harmony is created in music.</p>
      <p>While a melody usually presents notes one after another, a chord combines several notes to create a fuller sound.</p>
    </div>
    <div class="theory-topic-card">
      <h3>Chord inversions</h3>
      <p>A chord inversion changes which chord note appears at the bottom. The notes remain part of the same chord, but their arrangement changes.</p>
      <div class="theory-example-box">
        <p><strong>C Major root position:</strong> C – E – G</p>
        <p><strong>First inversion:</strong> E – G – C</p>
        <p><strong>Second inversion:</strong> G – C – E</p>
      </div>
    </div>
    <div class="theory-topic-card">
      <h3>Chord progressions</h3>
      <p>A chord progression is a sequence of chords played in a particular order. Progressions help give a song its harmonic structure and sense of direction.</p>
      <div class="theory-example-box">
        <strong>A common progression in C Major</strong>
        <p>C – F – G – C</p>
        <p>I – IV – V – I</p>
      </div>
      <p>Try playing each chord for four beats. Listen to how the progression moves away from C and then returns home.</p>
    </div>
    <div class="theory-topic-card">
      <h3>Seventh chords</h3>
      <p>Seventh chords contain four notes. They are formed by adding a seventh above the root to a triad. They are widely used in jazz, blues, pop, and many other musical styles.</p>
      <div class="theory-example-box">
        <p><strong>Cmaj7:</strong> C – E – G – B</p>
        <p><strong>C7:</strong> C – E – G – B♭</p>
      </div>
    </div>
  `,

  intervals: `
    <div class="theory-topic-card">
      <h3>Interval numbers and qualities</h3>
      <p>An interval has a number and a quality. The number is based on the distance between the note letters, while the quality describes the exact size of the interval.</p>
      <p>For example, C to E is a third because the letter names are C, D, and E. It is specifically a major third because the distance is four semitones.</p>
    </div>
    <div class="theory-topic-card">
      <h3>Perfect, major, and minor intervals</h3>
      <p>Intervals are commonly described as perfect, major, or minor. Some intervals can also be augmented or diminished, depending on how their size is changed.</p>
      <div class="theory-example-box">
        <p><strong>Perfect fifth:</strong> C to G = 7 semitones.</p>
        <p><strong>Major third:</strong> C to E = 4 semitones.</p>
        <p><strong>Minor third:</strong> C to E♭ = 3 semitones.</p>
      </div>
    </div>
    <div class="theory-topic-card">
      <h3>Melodic and harmonic intervals</h3>
      <p>A melodic interval occurs when two notes are played one after another. A harmonic interval occurs when two notes are played at the same time.</p>
      <p>Both types are important for understanding melodies, chords, and musical arrangements.</p>
    </div>
    <div class="theory-topic-card">
      <h3>Why intervals are useful</h3>
      <p>Intervals help musicians recognize melodies by ear, understand chord construction, and identify the distance between notes. Learning their sound can also improve ear training and sight-reading.</p>
    </div>
  `,

  circle: `
    <div class="theory-topic-card">
      <h3>How the Circle of Fifths is organized</h3>
      <p>The Circle of Fifths places twelve major keys around a circle. Each neighboring key in the clockwise direction is a perfect fifth above the previous key. Moving counterclockwise follows perfect fourths.</p>
      <p>This arrangement makes it easier to see relationships between keys and understand how their key signatures differ.</p>
    </div>
    <div class="theory-topic-card">
      <h3>Understanding sharps and flats</h3>
      <p>As you move clockwise from C major, each key adds one sharp to its key signature. Moving counterclockwise adds one flat instead.</p>
      <div class="theory-example-box">
        <p><strong>Clockwise:</strong> C (0), G (1 sharp), D (2 sharps), A (3 sharps).</p>
        <p><strong>Counterclockwise:</strong> C (0), F (1 flat), B♭ (2 flats), E♭ (3 flats).</p>
      </div>
    </div>
    <div class="theory-topic-card">
      <h3>Relative major and minor keys</h3>
      <p>Every major key has a relative minor key. Both keys share the same key signature, but their tonal centers are different.</p>
      <div class="theory-example-box">
        <p><strong>C Major:</strong> A Minor</p>
        <p><strong>G Major:</strong> E Minor</p>
        <p><strong>D Major:</strong> B Minor</p>
        <p><strong>F Major:</strong> D Minor</p>
      </div>
      <p>A useful way to find a major key's relative minor is to move down three semitones from the major tonic.</p>
    </div>
    <div class="theory-topic-card">
      <h3>Using the Circle when making music</h3>
      <p>Musicians use the Circle of Fifths to identify key signatures, find related keys, and plan chord progressions. Nearby keys often share several notes, which can make transitions between them sound natural.</p>
      <p>It is especially useful when composing, arranging, transposing, or learning songs in different keys.</p>
    </div>
  `
};


    // A small practice prompt gives every lesson a real-world activity.
    const practiceNotes = {
      notes: ["Try it on a piano", "Find any C key, then play the white keys in order: C, D, E, F, G, A, B. Notice how the pattern repeats at the next C."],
      sheet: ["Try reading a staff", "Cover the note names in the treble and bass diagrams. Point to each line from bottom to top and say the note names aloud. Then do the same with the spaces."],
      rhythm: ["Try counting a measure", "Set a metronome to a comfortable speed. Count 1–2–3–4 evenly, then clap once on each number. Next, clap twice during each beat to feel eighth notes."],
      scales: ["Try building a scale", "Play C major slowly from C to the next C. Listen for the half steps between E–F and B–C. Those two small steps help create the major-scale sound."],
      chords: ["Try a chord", "Play C, E, and G together. Then lower E to E-flat and play C, E-flat, and G. Compare the major and minor colors of the two triads."],
      intervals: ["Try hearing an interval", "Play C followed by G. Count seven semitones between them: this is a perfect fifth. Then play C to E to hear a major third."],
      circle: ["Try using the circle", "Start at C major and move one step clockwise to G major. G major has one sharp, F-sharp. Its relative minor is E minor, which shares the same key signature."]
    };

    const practice = practiceNotes[lesson.id];
    const visual = lessonVisuals[lesson.id] || "";
    const extension = lessonExtensions[lesson.id] || "";
    const practiceCard = practice ? `
      <aside class="theory-practice-card">
        <span class="theory-practice-icon" aria-hidden="true">✦</span>
        <div><span class="theory-example-label">PUT IT INTO PRACTICE</span>
        <h3>${practice[0]}</h3><p>${practice[1]}</p></div>
      </aside>` : "";

    theoryLessonMaterial.innerHTML = lesson.content + extension + visual + practiceCard;
  }


  // Reset quiz whenever a new lesson opens.
  resetTheoryQuiz();

  // Update lesson progress.
  updateTheoryProgress();

  // Update previous and next lesson buttons.
  if (previousTheoryLessonButton) {
    previousTheoryLessonButton.disabled =
      currentTheoryLessonIndex === 0;
  }

  if (nextTheoryLessonButton) {
    nextTheoryLessonButton.disabled =
      currentTheoryLessonIndex === theoryLessons.length - 1;
  }

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}


function updateTheoryProgress() {
  const lesson = theoryLessons[currentTheoryLessonIndex];

  if (!lesson || !lesson.questions) {
    return;
  }

  const totalQuestions = lesson.questions.length;

  // Count a question as completed once the user checks the answer.
  let completedQuestions = currentTheoryQuestionIndex;

  if (theoryQuestionAnswered) {
    completedQuestions++;
  }

  // Completing the quiz means the lesson is 100% complete.
  if (theoryQuizResult && !theoryQuizResult.hidden) {
    completedQuestions = totalQuestions;
  }

  const percentage = totalQuestions > 0
    ? Math.round((completedQuestions / totalQuestions) * 100)
    : 0;

  if (theoryProgressText) {
    theoryProgressText.textContent =
      percentage + "% complete";
  }

  if (theoryProgressFill) {
    theoryProgressFill.style.width = percentage + "%";
  }
}

function resetTheoryQuiz() {
  currentTheoryQuestionIndex = 0;
  selectedTheoryAnswer = null;
  theoryQuizScore = 0;
  theoryQuestionAnswered = false;

  if (theoryQuizResult) {
    theoryQuizResult.hidden = true;
  }

  if (checkTheoryAnswerButton) {
    checkTheoryAnswerButton.hidden = false;
    checkTheoryAnswerButton.disabled = true;
  }

  if (nextTheoryQuestionButton) {
    nextTheoryQuestionButton.hidden = true;
  }

  if (theoryQuizFeedback) {
    theoryQuizFeedback.textContent = "";
    theoryQuizFeedback.className = "";
  }

  displayTheoryQuestion();
  updateTheoryProgress();
}

function displayTheoryQuestion() {
  const lesson = theoryLessons[currentTheoryLessonIndex];

  if (!lesson || !theoryQuizContent) {
    return;
  }

  const question = lesson.questions[currentTheoryQuestionIndex];

  if (!question) {
    return;
  }

  selectedTheoryAnswer = null;
  theoryQuestionAnswered = false;

  theoryQuizContent.innerHTML = `
    <div class="theory-question">
      <p class="theory-question-number">
        Question ${currentTheoryQuestionIndex + 1}
        of ${lesson.questions.length}
      </p>

      <h4>${question.question}</h4>

      <div class="theory-answer-options">
        ${question.options.map(function(option, index) {
          return `
            <button
              type="button"
              class="theory-answer-option"
              data-answer="${index}"
            >
              <span class="theory-option-letter">
                ${String.fromCharCode(65 + index)}
              </span>
              <span>${option}</span>
            </button>
          `;
        }).join("")}
      </div>
    </div>
  `;

  const optionButtons =
    theoryQuizContent.querySelectorAll(".theory-answer-option");

  optionButtons.forEach(function(button) {
    button.addEventListener("click", function() {
      if (theoryQuestionAnswered) {
        return;
      }

      optionButtons.forEach(function(option) {
        option.classList.remove("selected");
      });

      button.classList.add("selected");

      selectedTheoryAnswer =
        Number(button.dataset.answer);

      if (checkTheoryAnswerButton) {
        checkTheoryAnswerButton.disabled = false;
      }
    });
  });

  if (checkTheoryAnswerButton) {
    checkTheoryAnswerButton.disabled = true;
    checkTheoryAnswerButton.hidden = false;
  }

  if (nextTheoryQuestionButton) {
    nextTheoryQuestionButton.hidden = true;
  }

  if (theoryQuizFeedback) {
    theoryQuizFeedback.textContent = "";
    theoryQuizFeedback.className = "";
  }
}

function checkTheoryAnswer() {
  if (
    selectedTheoryAnswer === null ||
    theoryQuestionAnswered
  ) {
    return;
  }

  const lesson = theoryLessons[currentTheoryLessonIndex];

  const question = lesson.questions[currentTheoryQuestionIndex];

  theoryQuestionAnswered = true;
  updateTheoryProgress();

  const isCorrect =
    selectedTheoryAnswer === question.answer;

  const optionButtons =
    theoryQuizContent.querySelectorAll(".theory-answer-option");

  optionButtons.forEach(function(button) {
    button.disabled = true;

    const answerIndex =
      Number(button.dataset.answer);

    if (answerIndex === question.answer) {
      button.classList.add("correct");
    }

    if (
      answerIndex === selectedTheoryAnswer &&
      !isCorrect
    ) {
      button.classList.add("incorrect");
    }
  });

  if (isCorrect) {
    theoryQuizScore++;

    if (theoryQuizFeedback) {
      theoryQuizFeedback.textContent =
        "Correct! " + question.explanation;

      theoryQuizFeedback.className =
        "feedback-message is-correct";
    }

  } else {
    if (theoryQuizFeedback) {
      theoryQuizFeedback.textContent =
        "Not quite. " + question.explanation;

      theoryQuizFeedback.className =
        "feedback-message is-incorrect";
    }
  }

  if (checkTheoryAnswerButton) {
    checkTheoryAnswerButton.hidden = true;
  }

  if (nextTheoryQuestionButton) {
    nextTheoryQuestionButton.hidden = false;

    if (
      currentTheoryQuestionIndex ===
      lesson.questions.length - 1
    ) {
      nextTheoryQuestionButton.textContent =
        "Finish Quiz →";
    } else {
      nextTheoryQuestionButton.textContent =
        "Next Question →";
    }
  }
}

function nextTheoryQuestion() {
  const lesson = theoryLessons[currentTheoryLessonIndex];

  if (!lesson) {
    return;
  }

  if (
    currentTheoryQuestionIndex <
    lesson.questions.length - 1
  ) {
    currentTheoryQuestionIndex++;

    displayTheoryQuestion();

  } else {
    finishTheoryQuiz();
  }
}

function finishTheoryQuiz() {
  const lesson = theoryLessons[currentTheoryLessonIndex];

  const totalQuestions = lesson.questions.length;

  if (theoryQuizContent) {
    theoryQuizContent.innerHTML = "";
  }

  if (theoryQuizFeedback) {
    theoryQuizFeedback.textContent = "";
  }

  if (checkTheoryAnswerButton) {
    checkTheoryAnswerButton.hidden = true;
  }

  if (nextTheoryQuestionButton) {
    nextTheoryQuestionButton.hidden = true;
  }

  if (theoryQuizResult) {
    theoryQuizResult.hidden = false;
  }

  // FIXED: Use theoryQuizScoreDisplay for the HTML element.
  if (theoryQuizScoreDisplay) {
    theoryQuizScoreDisplay.textContent =
      "You scored " + theoryQuizScoreValue() +
      " out of " + totalQuestions + ".";
  }

  updateTheoryProgress();
}


// Get the quiz score.
function theoryQuizScoreValue() {
  return theoryQuizScore;
}

function retryTheoryQuiz() {
  resetTheoryQuiz();
}

function backToTheoryLessons() {
  if (theoryLessonView) {
    theoryLessonView.hidden = true;
  }

  if (theoryLessonList) {
    theoryLessonList.hidden = false;
  }

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

function goToPreviousTheoryLesson() {
  if (currentTheoryLessonIndex > 0) {
    currentTheoryLessonIndex--;
    displayTheoryLesson();
  }
}


function goToNextTheoryLesson() {
  if (currentTheoryLessonIndex < theoryLessons.length - 1) {
    currentTheoryLessonIndex++;
    displayTheoryLesson();
  }
}

// Make the entire lesson card clickable and keyboard accessible.
const theoryLessonGrid =
  document.querySelector(".theory-lesson-grid");

if (theoryLessonGrid) {
  theoryLessonGrid.addEventListener("click", function(event) {
    // Let the existing Explore Lesson button listener handle its own click.
    if (event.target.closest(".theory-lesson-btn")) {
      return;
    }

    const card = event.target.closest(".theory-lesson-card");

    if (card && card.dataset.lesson) {
      openTheoryLesson(card.dataset.lesson);
    }
  });

  theoryLessonGrid.addEventListener("keydown", function(event) {
    const card = event.target.closest(".theory-lesson-card");

    if (
      !card ||
      !card.dataset.lesson ||
      event.target !== card ||
      (event.key !== "Enter" && event.key !== " ")
    ) {
      return;
    }

    event.preventDefault();
    openTheoryLesson(card.dataset.lesson);
  });
}

// Lesson cards.
theoryLessonButtons.forEach(function(button) {
  addListener(button, "click", function() {
    openTheoryLesson(button.dataset.lesson);
  });
});


// Back to lesson list.
addListener(
  theoryBackButton,
  "click",
  backToTheoryLessons
);


// Check quiz answer.
addListener(
  checkTheoryAnswerButton,
  "click",
  checkTheoryAnswer
);


// Next quiz question.
addListener(
  nextTheoryQuestionButton,
  "click",
  nextTheoryQuestion
);


// Retry quiz.
addListener(
  retryTheoryQuizButton,
  "click",
  retryTheoryQuiz
);


// Previous lesson.
addListener(
  previousTheoryLessonButton,
  "click",
  goToPreviousTheoryLesson
);


// Next lesson.
addListener(
  nextTheoryLessonButton,
  "click",
  goToNextTheoryLesson
);


// Prepare the Music Theory page.
if (theoryLessonView) {
  theoryLessonView.hidden = true;
}

if (theoryLessonList) {
  theoryLessonList.hidden = false;
}

const initialPage = document.querySelector(".page.active");

if (!initialPage) {
  showPage("home");
}