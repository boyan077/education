import { FaceLandmarker, FilesetResolver } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3";

// Elements
const mainMenu = document.getElementById('main-menu');
const startScreen = document.getElementById('start-screen');
const gameScreen = document.getElementById('game-screen');
const resultScreen = document.getElementById('result-screen');
const cameraLoading = document.getElementById('camera-loading');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const playAgainBtn = document.getElementById('play-again-btn');
const backToMenuBtn = document.getElementById('back-to-menu');
const video = document.getElementById('webcam');
const canvasElement = document.getElementById('output_canvas');
const canvasCtx = canvasElement.getContext('2d');
const questionText = document.getElementById('question-text');
const textLeft = document.getElementById('text-left');
const textRight = document.getElementById('text-right');
const scoreSpan = document.getElementById('score');
const qCountSpan = document.getElementById('question-count');
const answerLeftBox = document.getElementById('answer-left');
const answerRightBox = document.getElementById('answer-right');
const finalScore = document.getElementById('final-score');
const indicatorDot = document.getElementById('selection-indicator-dot');
const quitBtn = document.getElementById('quit-btn');

const gameCards = document.querySelectorAll('.game-card');
const selectedGameTitle = document.getElementById('selected-game-title');
const gamePreviewIcon = document.getElementById('game-preview-icon');

// Game State
let faceLandmarker;
let runningMode = "VIDEO";
let webcamRunning = false;
let score = 0;
let currentQuestionIndex = 0;
let isAnswering = false;
let tiltDirection = 0; // -1: left, 0: neutral, 1: right
let tiltStartTime = 0;
let mustReturnToCenter = false;
let gameHistory = [];
let currentCategory = 'math';
let activeQuestions = [];
let gameActive = false;

const ANSWER_TIME = 800; // ms

// Question Database
const questionBank = {
    math: [
        { q: "Колко е 7 x 8?", a: "54", b: "56", correct: 'b' },
        { q: "Корен квадратен от 81?", a: "9", b: "7", correct: 'a' },
        { q: "Колко е 125 + 75?", a: "200", b: "210", correct: 'a' },
        { q: "Колко е 15% от 200?", a: "30", b: "25", correct: 'a' },
        { q: "Кое е просто число?", a: "15", b: "17", correct: 'b' },
        { q: "Колко е 3 на трета степен?", a: "9", b: "27", correct: 'b' },
        { q: "Сборът на ъглите в триъгълник?", a: "180°", b: "360°", correct: 'a' },
        { q: "Лице на квадрат със страна 5?", a: "20", b: "25", correct: 'b' },
        { q: "Колко е 1000 - 455?", a: "545", b: "555", correct: 'a' },
        { q: "Кое е по-голямо: 0.5 или 1/4?", a: "0.5", b: "1/4", correct: 'a' },
        { q: "Колко е 9 x 9?", a: "81", b: "72", correct: 'a' },
        { q: "Колко е 2 на пета степен?", a: "16", b: "32", correct: 'b' },
        { q: "Колко страни има петоъгълник?", a: "5", b: "6", correct: 'a' },
        { q: "Колко е 50% от 150?", a: "75", b: "70", correct: 'a' },
        { q: "Колко е 144 ÷ 12?", a: "11", b: "12", correct: 'b' },
        { q: "Периметър на правоъгълник 4x6?", a: "20", b: "24", correct: 'a' },
        { q: "Кое е четно число?", a: "37", b: "48", correct: 'b' },
        { q: "Колко е 0.25 x 4?", a: "1", b: "0.8", correct: 'a' },
        { q: "Сборът на ъглите в квадрат?", a: "360°", b: "270°", correct: 'a' },
        { q: "Корен квадратен от 144?", a: "11", b: "12", correct: 'b' },   
    ],
    bulgarian: [
        { q: "Какъв вид дума е 'бързо'?", a: "Съществително", b: "Наречие", correct: 'b' },
        { q: "Кой е подлогът в 'Котката спи'?", a: "Котката", b: "спи", correct: 'a' },
        { q: "Антоним на 'висок'?", a: "нисък", b: "дълъг", correct: 'a' },
        { q: "Кое е правилно изписано?", a: "Очилище", b: "Училище", correct: 'b' },
        { q: "Кой е написал 'Под игото'?", a: "Иван Вазов", b: "Елин Пелин", correct: 'a' },
        { q: "Вид на изречението: 'Ела тук!'", a: "Съобщително", b: "Подбудително", correct: 'b' },
        { q: "Коя дума е синоним на 'красив'?", a: "хубав", b: "умен", correct: 'a' },
        { q: "Колко срички има в 'портокал'?", a: "3", b: "4", correct: 'a' },
        { q: "Глаголно време в 'Тя ще пее'?", a: "Минало", b: "Бъдеще", correct: 'b' },
        { q: "Кое е съществително име?", a: "синьо", b: "небе", correct: 'b' }, 
        { q: "Какъв вид дума е 'красив'?", a: "Прилагателно", b: "Наречие", correct: 'a' },
        { q: "Кой е написал 'Немили-недраги'?", a: "Христо Ботев", b: "Иван Вазов", correct: 'b' },
        { q: "Кое е правилно изписано?", a: "Пясъчен", b: "Песъчен", correct: 'a' },
        { q: "Колко срички има в 'ябълка'?", a: "2", b: "3", correct: 'b' },
        { q: "Кое е глагол?", a: "тичане", b: "тича", correct: 'b' },
        { q: "Антоним на 'тъмно'?", a: "светло", b: "ярко", correct: 'a' },
        { q: "Кое изречение е въпросително?", a: "Вали дъжд.", b: "Вали ли дъжд?", correct: 'b' },
        { q: "Какъв падеж е 'на майката'?", a: "Родителен", b: "Дателен", correct: 'a' },
        { q: "Синоним на 'бърз'?", a: "силен", b: "стремителен", correct: 'b' },
        { q: "Кое е правилно: пишем 'тъй' или 'тай'?", a: "тъй", b: "тай", correct: 'a' },
    ],
    science: [
        { q: "При колко градуса замръзва водата?", a: "0°C", b: "100°C", correct: 'a' },
        { q: "Коя е най-близката планета до Слънцето?", a: "Меркурий", b: "Венера", correct: 'a' },
        { q: "Какъв газ издишваме хората?", a: "Кислород", b: "Въглероден диоксид", correct: 'b' },
        { q: "Най-големият океан на Земята?", a: "Атлантически", b: "Тихи", correct: 'b' },
        { q: "Кое животно е бозайник?", a: "Кит", b: "Акула", correct: 'a' },
        { q: "Колко планети има в Слънчевата система?", a: "8", b: "9", correct: 'a' },
        { q: "Кое е символът на кислорода?", a: "O", b: "K", correct: 'a' },
        { q: "Коя част от растението провежда вода?", a: "Корен", b: "Стъбло", correct: 'b' },
        { q: "Слънцето е звезда или планета?", a: "Звезда", b: "Планета", correct: 'a' },
        { q: "Кой орган изпомпва кръвта?", a: "Бели дробове", b: "Сърце", correct: 'b' },
        { q: "При колко градуса кипи водата?", a: "100°C", b: "90°C", correct: 'a' },
        { q: "Коя е най-голямата планета?", a: "Сатурн", b: "Юпитер", correct: 'b' },
        { q: "Какъв газ поемат растенията?", a: "Кислород", b: "Въглероден диоксид", correct: 'b' },
        { q: "Колко хромозоми има човек?", a: "46", b: "48", correct: 'a' },
        { q: "Кое животно е влечуго?", a: "Жаба", b: "Гущер", correct: 'b' },
        { q: "Кой орган пречиства кръвта?", a: "Бъбреци", b: "Черен дроб", correct: 'a' },
        { q: "Символът на водорода е?", a: "H", b: "W", correct: 'a' },
        { q: "Коя е най-малката планета?", a: "Меркурий", b: "Марс", correct: 'a' },
        { q: "Откъде растението получава енергия?", a: "От почвата", b: "От слънчевата светлина", correct: 'b' },
        { q: "Кой процес произвежда кислород в природата?", a: "Фотосинтеза", b: "Дишане", correct: 'a' },
    ],
    history: [
        { q: "В коя година е създадена България?", a: "681", b: "861", correct: 'a' },
        { q: "Кой е Апостолът на свободата?", a: "Васил Левски", b: "Христо Ботев", correct: 'a' },
        { q: "Кой е 'Златният век' на България?", a: "Цар Симеон", b: "Цар Борис", correct: 'a' },
        { q: "Градът, столица на Първото царство?", a: "Плиска", b: "Велико Търново", correct: 'a' },
        { q: "Кой е създал славянската азбука?", a: "Кирил и Методий", b: "Паисий", correct: 'a' },
        { q: "Битката при Ахелой е през...?", a: "917 г.", b: "1014 г.", correct: 'a' },
        { q: "Къде е убит Христо Ботев?", a: "Врачанския Балкан", b: "Шипка", correct: 'a' },
        { q: "Кой цар въвежда християнството?", a: "Борис I", b: "Симеон I", correct: 'a' },
        { q: "Кой написва 'История славянобългарска'?", a: "Паисий Хилендарски", b: "Софроний", correct: 'a' },
        { q: "Кога е Съединението на България?", a: "1878 г.", b: "1885 г.", correct: 'b' },
        { q: "Столицата на Второто българско царство?", a: "Велико Търново", b: "Плиска", correct: 'a' },
        { q: "Кой основава Второто царство?", a: "Асен и Петър", b: "Крум и Омуртаг", correct: 'a' },
        { q: "Кога е Освобождението на България?", a: "1878 г.", b: "1876 г.", correct: 'a' },
        { q: "Кой е последният цар на Второто царство?", a: "Иван Шишман", b: "Иван Асен II", correct: 'a' },
        { q: "Кога е Априлското въстание?", a: "1876 г.", b: "1878 г.", correct: 'a' },
        { q: "Договорът след Освобождението е...?", a: "Санстефански", b: "Берлински", correct: 'b' },
        { q: "Кой разгромява армията при Клокотница?", a: "Иван Асен II", b: "Калоян", correct: 'a' },
        { q: "Кога пада България под османска власт?", a: "1396 г.", b: "1453 г.", correct: 'a' },
        { q: "Кой е вожд на Априлското въстание?", a: "Георги Бенковски", b: "Панайот Хитов", correct: 'a' },
        { q: "Кой построява Мадарския конник?", a: "Крум", b: "Тервел", correct: 'b' },
    ]
};

function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

// Initialize MediaPipe
async function createFaceLandmarker() {
    const filesetResolver = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
    );
    faceLandmarker = await FaceLandmarker.createFromOptions(filesetResolver, {
        baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task`,
            delegate: "GPU"
        },
        outputFaceBlendshapes: true,
        runningMode,
        numFaces: 1
    });
    console.log("Face Landmarker initialized");
}

// Setup Webcam
async function startWebcam() {
    if (!faceLandmarker) return;
    
    cameraLoading.classList.remove('hidden');
    
    const constraints = { video: true };
    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    video.srcObject = stream;
    
    video.addEventListener("loadeddata", () => {
        if (!webcamRunning) {
            webcamRunning = true;
            renderLoop();
        }
        cameraLoading.classList.add('hidden');
    });
}

// Detection Loop
let lastVideoTime = -1;
let results = undefined;

async function renderLoop() {
    if (lastVideoTime !== video.currentTime) {
        lastVideoTime = video.currentTime;
        results = faceLandmarker.detectForVideo(video, lastVideoTime);
    }

    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
    
    if (results && results.faceLandmarks) {
        for (const landmarks of results.faceLandmarks) {
            processHeadTilt(landmarks);
        }
    }

    if (webcamRunning) {
        window.requestAnimationFrame(renderLoop);
    }
}

function processHeadTilt(landmarks) {
    if (!gameActive || isAnswering) return;

    const leftEye = landmarks[33];
    const rightEye = landmarks[263];
    
    const dy = rightEye.y - leftEye.y;
    const dx = rightEye.x - leftEye.x;
    const angle = Math.atan2(dy, dx); 
    
    const tiltValue = angle * 2.0; 
    const actualTilt = -tiltValue; 
    const indicatorPos = 50 + (actualTilt * 150); 
    const clampedPos = Math.max(0, Math.min(100, indicatorPos));
    indicatorDot.style.left = clampedPos + '%';

    let targetDirection = 0;
    const ROLL_THRESHOLD = 0.15;

    if (actualTilt > ROLL_THRESHOLD) targetDirection = 1;
    else if (actualTilt < -ROLL_THRESHOLD) targetDirection = -1;

    if (mustReturnToCenter) {
        if (targetDirection === 0) {
            mustReturnToCenter = false;
        } else {
            updateVisualFeedback(0, 0);
            return;
        }
    }

    if (targetDirection !== 0) {
        if (tiltDirection !== targetDirection) {
            tiltDirection = targetDirection;
            tiltStartTime = Date.now();
        } else {
            const progress = (Date.now() - tiltStartTime) / ANSWER_TIME;
            updateVisualFeedback(tiltDirection, progress);
            
            if (progress >= 1) {
                submitAnswer(tiltDirection === -1 ? 'a' : 'b');
            }
        }
    } else {
        tiltDirection = 0;
        updateVisualFeedback(0, 0);
    }
}

function updateVisualFeedback(dir, progress) {
    answerLeftBox.classList.remove('selected');
    answerRightBox.classList.remove('selected');
    
    const leftRing = answerLeftBox.querySelector('.progress-ring');
    const rightRing = answerRightBox.querySelector('.progress-ring');
    leftRing.style.width = '0%';
    rightRing.style.width = '0%';

    if (dir === -1) {
        answerLeftBox.classList.add('selected');
        leftRing.style.width = (progress * 100) + '%';
    } else if (dir === 1) {
        answerRightBox.classList.add('selected');
        rightRing.style.width = (progress * 100) + '%';
    }
}

function submitAnswer(choice) {
    if (isAnswering) return;
    isAnswering = true;
    mustReturnToCenter = true;
    
    const q = activeQuestions[currentQuestionIndex];
    if (!q) {
        console.warn("Attempted to submit answer but no active question found.");
        return;
    }

    const isCorrect = choice === q.correct;
    
    gameHistory.push({
        question: q.q,
        correctAnswer: q.correct === 'a' ? q.a : q.b,
        userAnswer: choice === 'a' ? q.a : q.b,
        isCorrect: isCorrect
    });

    if (isCorrect) {
        score += 100;
        scoreSpan.textContent = score;
        feedbackCorrect();
    } else {
        feedbackWrong();
    }
    
    setTimeout(nextQuestion, 1500);
}

function feedbackCorrect() {
    const activeBox = tiltDirection === -1 ? answerLeftBox : answerRightBox;
    activeBox.style.background = 'rgba(34, 197, 94, 0.4)';
}

function feedbackWrong() {
    const activeBox = tiltDirection === -1 ? answerLeftBox : answerRightBox;
    activeBox.style.background = 'rgba(239, 68, 68, 0.4)';

    const q = activeQuestions[currentQuestionIndex];
    if (!q) return;

    const correctBox = q.correct === 'a' ? answerLeftBox : answerRightBox;
    correctBox.style.border = '3px solid var(--accent)';
}

function nextQuestion() {
    currentQuestionIndex++;
    isAnswering = false;
    tiltDirection = 0;
    
    answerLeftBox.style.background = '';
    answerRightBox.style.background = '';
    answerLeftBox.style.border = '';
    answerRightBox.style.border = '';
    
    if (currentQuestionIndex < activeQuestions.length) {
        loadQuestion();
    } else {
        endGame();
    }
}

function loadQuestion() {
    const q = activeQuestions[currentQuestionIndex];
    questionText.textContent = q.q;
    textLeft.textContent = q.a;
    textRight.textContent = q.b;
    qCountSpan.textContent = currentQuestionIndex + 1;
}

function endGame() {
    gameActive = false;
    isAnswering = true; // Prevent further answers
    gameScreen.classList.remove('visible');
    
    const summaryContainer = document.getElementById('results-summary');
    summaryContainer.innerHTML = '';
    
    gameHistory.forEach(item => {
        const div = document.createElement('div');
        div.className = `summary-item ${item.isCorrect ? 'correct' : 'wrong'}`;
        div.innerHTML = `
            <div class="summary-q">${item.question}</div>
            <div class="summary-a">Отговор: ${item.correctAnswer}</div>
            <div class="summary-icon">${item.isCorrect ? '✅' : '❌'}</div>
        `;
        summaryContainer.appendChild(div);
    });

    const resultMsg = document.getElementById('result-message');
    if (score >= 800) resultMsg.textContent = "Невероятно! Ти си истински експерт! 🏆";
    else if (score >= 500) resultMsg.textContent = "Много добре! Продължавай в същия дух! ✨";
    else resultMsg.textContent = "Добър опит! Опитай пак, за да подобриш резултата си! 💪";

    setTimeout(() => {
        gameScreen.classList.add('hidden');
        resultScreen.classList.remove('hidden');
        resultScreen.classList.add('visible');
        finalScore.textContent = score;
    }, 500);
}

function initGame() {
    score = 0;
    currentQuestionIndex = 0;
    gameHistory = [];
    isAnswering = false;
    mustReturnToCenter = true; // Force centering before first answer
    tiltDirection = 0;
    gameActive = true;
    
    activeQuestions = [...questionBank[currentCategory]];
    shuffleArray(activeQuestions);
    activeQuestions = activeQuestions.slice(0, 10);
    
    scoreSpan.textContent = "0";
    loadQuestion();
    
    startScreen.classList.remove('visible');
    setTimeout(() => {
        startScreen.classList.add('hidden');
        gameScreen.classList.remove('hidden');
        gameScreen.classList.add('visible');
        startWebcam();
    }, 500);
}

// Menu Logic
gameCards.forEach(card => {
    card.addEventListener('click', () => {
        currentCategory = card.dataset.category;
        const title = card.querySelector('h3').textContent;
        const icon = card.querySelector('.card-icon').textContent;
        
        selectedGameTitle.textContent = title;
        gamePreviewIcon.textContent = icon;
        
        mainMenu.classList.remove('visible');
        setTimeout(() => {
            mainMenu.classList.add('hidden');
            startScreen.classList.remove('hidden');
            startScreen.classList.add('visible');
        }, 500);
    });
});

backToMenuBtn.addEventListener('click', () => {
    startScreen.classList.remove('visible');
    setTimeout(() => {
        startScreen.classList.add('hidden');
        mainMenu.classList.remove('hidden');
        mainMenu.classList.add('visible');
    }, 500);
});

// Event Listeners
startBtn.addEventListener('click', initGame);

quitBtn.addEventListener('click', () => {
    if (confirm('Сигурни ли сте, че искате да прекъснете играта?')) {
        gameActive = false;
        isAnswering = true;
        gameScreen.classList.remove('visible');
        setTimeout(() => {
            gameScreen.classList.add('hidden');
            mainMenu.classList.remove('hidden');
            mainMenu.classList.add('visible');
        }, 500);
    }
});

restartBtn.addEventListener('click', () => {
    resultScreen.classList.remove('visible');
    setTimeout(() => {
        resultScreen.classList.add('hidden');
        mainMenu.classList.remove('hidden');
        mainMenu.classList.add('visible');
    }, 500);
});

playAgainBtn.addEventListener('click', () => {
    resultScreen.classList.remove('visible');
    setTimeout(() => {
        resultScreen.classList.add('hidden');
        initGame();
    }, 500);
});

// Pre-init
createFaceLandmarker();
