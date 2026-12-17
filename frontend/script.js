/* ============================================================
   SpeakUpAI — merged script.js
   Covers: shared UI + practice page + interview page
   Backend routes: POST /upload, POST /get-question
   ============================================================ */

'use strict';

// ================================================================
// DATA — Topics (from topics.js)
// ================================================================
var TOPICS = {
    'Technology': [
        'Impact of AI on jobs',
        'Will AI replace programmers?',
        'Future of automation',
        'Is coding still relevant?',
        'Ethics of artificial intelligence',
        'Can technology make humans lazy?',
        'Role of social media in modern life'
    ],
    'Education': [
        'Should attendance be mandatory?',
        'Online vs offline learning',
        'Is the current education system outdated?',
        'Role of exams in student life',
        'Should coding be taught in schools?',
        'Importance of practical learning',
        'Do grades define intelligence?'
    ],
    'Career & Work': [
        'Work from home vs office work',
        'Importance of internships',
        'Is job security more important than salary?',
        'Startup vs corporate job',
        'Role of networking in career growth',
        'Should passion be prioritized over money?',
        'Future of remote work'
    ],
    'Personal Development': [
        'Importance of communication skills',
        'How to overcome fear of public speaking',
        'Time management for students',
        'Role of discipline in success',
        'Is failure necessary for growth?',
        'Building confidence in daily life',
        'Habits of successful people'
    ],
    'Social Issues': [
        'Is social media harmful?',
        'Impact of technology on relationships',
        'Gender equality in modern society',
        'Role of youth in nation building',
        'Is privacy dead in digital age?',
        'Effects of peer pressure',
        'Mental health awareness'
    ],
    'Fun & Creative': [
        'If you could time travel, where would you go?',
        'Life without internet',
        'Would you rather be famous or rich?',
        'Describe your dream life',
        'One skill everyone should learn',
        'If you could change one thing in the world',
        'A world run by AI'
    ]
};

// ================================================================
// DATA — Interview fields (keys match Flask /get-question roles)
// ================================================================
var FIELDS = [
    { key: 'sde', label: 'Software Dev', icon: 'code', count: 10 },
    { key: 'aiml', label: 'AI / ML', icon: 'chart', count: 10 },
    { key: 'data', label: 'Data Analyst', icon: 'database', count: 10 },
    { key: 'hr', label: 'HR', icon: 'users', count: 10 },
    { key: 'marketing', label: 'Marketing', icon: 'megaphone', count: 10 },
    { key: 'finance', label: 'Finance', icon: 'chart2', count: 10 }
];

var FIELD_ICONS = {
    code: '<path d="M16 18l6-6-6-6M8 6l-6 6 6 6"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    megaphone: '<path d="M3 11l18-5v12L3 14v-3zM11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 14l4-4 4 4 5-5"/>',
    chart2: '<path d="M3 3v18h18"/><rect x="7" y="12" width="3" height="6"/><rect x="13" y="8" width="3" height="10"/><rect x="19" y="5" width="3" height="13"/>'
};

// ================================================================
// UTILITY — Score circle SVG
// ================================================================
function makeScoreCircle(value, label, color, size) {
    size = size || 100;
    var r = size / 2 - 8;
    var c = 2 * Math.PI * r;
    var off = c - (value / 100) * c;
    var colors = {
        purple: ['#8B5CF6', '#A78BFA'],
        cyan: ['#06B6D4', '#67E8F9'],
        blue: ['#3B82F6', '#60A5FA']
    };
    var pair = colors[color] || colors.purple;
    var a = pair[0], b = pair[1];
    var id = 'sc' + Math.random().toString(36).slice(2);
    return '<div class="score-circle" style="width:' + size + 'px;height:' + size + 'px">' +
        '<svg width="' + size + '" height="' + size + '">' +
        '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0%" stop-color="' + a + '"/><stop offset="100%" stop-color="' + b + '"/>' +
        '</linearGradient></defs>' +
        '<circle cx="' + (size / 2) + '" cy="' + (size / 2) + '" r="' + r + '" stroke="rgba(255,255,255,.08)" stroke-width="8" fill="none"/>' +
        '<circle cx="' + (size / 2) + '" cy="' + (size / 2) + '" r="' + r + '" stroke="url(#' + id + ')" stroke-width="8" fill="none"' +
        ' stroke-linecap="round" stroke-dasharray="' + c + '" stroke-dashoffset="' + off + '"' +
        ' style="transition:stroke-dashoffset 1s ease"/>' +
        '</svg>' +
        '<div class="center"><div class="v">' + value + '</div><div class="l">' + label + '</div></div>' +
        '</div>';
}

// ================================================================
// UTILITY — Wave bars builder
// ================================================================
function buildWaves(el, count) {
    if (!el) return;
    el.innerHTML = '';
    for (var i = 0; i < count; i++) {
        var s = document.createElement('span');
        var h = 14 + Math.random() * 30;
        s.style.height = h + 'px';
        s.style.animationDelay = (i * 0.06) + 's';
        el.appendChild(s);
    }
}

// ================================================================
// SHARED — Mobile nav toggle
// ================================================================
document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-nav-toggle]');
    if (t) document.body.classList.toggle('menu-open');
});

// ================================================================
// SHARED — Highlight active nav link
// ================================================================
(function () {
    var path = location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('[data-nav]').forEach(function (a) {
        if ((a.getAttribute('href') || '').endsWith(path)) a.classList.add('active');
    });
})();

// ================================================================
// SHARED — Background blobs + grid injection
// ================================================================
(function () {
    var bg = document.createElement('div');
    bg.className = 'bg-blobs';
    bg.innerHTML = '<div class="bg-grid"></div><div class="blob b1"></div><div class="blob b2"></div><div class="blob b3"></div>';
    document.body.prepend(bg);
})();

// ================================================================
// SHARED — Wheel labels (home page demo wheel)  #changed
// ================================================================
(function () {

    var SLICES = [
        'Technology', 'Education', 'Career', 'Personal', 'Social', 'Fun'
    ];

    document.querySelectorAll('[data-wheel-labels]').forEach(function (disc) {

        var sliceDeg = 360 / SLICES.length;

        SLICES.forEach(function (s, i) {
            var el = document.createElement('span');
            var midAngle =
                i * sliceDeg + sliceDeg / 2;

            el.className = 'label';
            el.textContent = s;
            el.style.position = 'absolute';
            el.style.top = '50%';
            el.style.left = '50%';
            el.style.width = '70px';
            el.style.marginLeft = '-35px';
            el.style.marginTop = '-8px';
            el.style.textAlign = 'center';
            el.style.fontSize = '11px';
            el.style.fontWeight = '700';
            el.style.color = '#fff';
            el.style.textShadow =
                '0 1px 4px rgba(0,0,0,.7)';
            el.style.transformOrigin = '50% 50%';

            el.style.transform =
                'rotate(' + midAngle + 'deg) ' +
                'translateY(-58px) ' +
                'rotate(-' + midAngle + 'deg)';

            disc.appendChild(el);

        });
    });
})();

// ================================================================
// SHARED — Wave bars on [data-waves] elements
// ================================================================
document.querySelectorAll('[data-waves]').forEach(function (el) {
    buildWaves(el, parseInt(el.dataset.waves || '9', 10));
});

// ================================================================
// SHARED — Score circles on [data-score] elements
// ================================================================
document.querySelectorAll('[data-score]').forEach(function (el) {
    var v = +el.dataset.value, l = el.dataset.label, c = el.dataset.color, s = +el.dataset.size || 100;
    el.innerHTML = makeScoreCircle(v, l, c, s);
});

// ================================================================
// SHARED — Mini countdown ring (home page feature card)
// ================================================================
(function () {
    var el = document.querySelector('[data-mini-timer]');
    if (!el) return;
    var r = 24, c = 2 * Math.PI * r, frac = 0.3;
    el.innerHTML =
        '<svg viewBox="0 0 56 56">' +
        '<circle cx="28" cy="28" r="' + r + '" stroke="rgba(255,255,255,.08)" stroke-width="3" fill="none"/>' +
        '<circle cx="28" cy="28" r="' + r + '" stroke="#06B6D4" stroke-width="3" fill="none" stroke-linecap="round"' +
        ' stroke-dasharray="' + c + '" stroke-dashoffset="' + (c * frac) + '"' +
        ' style="filter:drop-shadow(0 0 6px #06B6D4)"/>' +
        '</svg>' +
        '<span class="num">07</span>';
})();

// ================================================================
// SHARED — Mini line chart (home page dashboard)
// ================================================================
(function () {
    var cv = document.querySelector('[data-chart]');
    if (!cv) return;
    var ctx = cv.getContext('2d');
    var dpr = window.devicePixelRatio || 1;
    function draw() {
        var w = cv.clientWidth, h = cv.clientHeight;
        cv.width = w * dpr; cv.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        var N = 12;
        var data1 = Array.from({ length: N }, function (_, i) { return 50 + Math.round(Math.sin(i / 1.5) * 12 + i * 3); });
        var data2 = Array.from({ length: N }, function (_, i) { return 45 + Math.round(Math.cos(i / 2) * 10 + i * 2.6); });
        var pad = 30, min = 30, max = 100;
        var x = function (i) { return pad + (i * (w - pad * 2)) / (N - 1); };
        var y = function (v) { return h - pad - ((v - min) / (max - min)) * (h - pad * 2); };
        ctx.strokeStyle = 'rgba(255,255,255,.06)'; ctx.lineWidth = 1;
        for (var g = 0; g < 5; g++) {
            var yy = pad + g * ((h - pad * 2) / 4);
            ctx.beginPath(); ctx.moveTo(pad, yy); ctx.lineTo(w - pad, yy); ctx.stroke();
        }
        function area(data, c1, c2) {
            var grad = ctx.createLinearGradient(0, pad, 0, h - pad);
            grad.addColorStop(0, c1); grad.addColorStop(1, c2);
            ctx.fillStyle = grad;
            ctx.beginPath(); ctx.moveTo(x(0), h - pad);
            data.forEach(function (v, i) { ctx.lineTo(x(i), y(v)); });
            ctx.lineTo(x(N - 1), h - pad); ctx.closePath(); ctx.fill();
        }
        function line(data, color) {
            ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
            ctx.shadowColor = color; ctx.shadowBlur = 12;
            ctx.beginPath();
            data.forEach(function (v, i) { if (i === 0) ctx.moveTo(x(i), y(v)); else ctx.lineTo(x(i), y(v)); });
            ctx.stroke(); ctx.shadowBlur = 0;
        }
        area(data1, 'rgba(139,92,246,.55)', 'rgba(139,92,246,0)');
        area(data2, 'rgba(6,182,212,.45)', 'rgba(6,182,212,0)');
        line(data1, '#A78BFA'); line(data2, '#67E8F9');
    }
    draw();
    window.addEventListener('resize', draw);
})();

// ================================================================
// SHARED — Footer year
// ================================================================
var yrEl = document.getElementById('yr');
if (yrEl) yrEl.textContent = new Date().getFullYear();

// ================================================================
// PRACTICE PAGE
// IDs used: practice-root, spin-btn, .spin-big-disc, topic-box,
//           start-rec, stop-rec, duration, duration-val,
//           live-section, live-bars, live-time, live-prog, analysis
// Backend: POST /upload → {transcript, word_count, filler_count, wpm, score, feedback}
// ================================================================
(function () {
    var root = document.getElementById('practice-root');
    if (!root) return;

    // ---- Element refs ----
    var disc = root.querySelector('.spin-big-disc');
    var topicBox = root.querySelector('#topic-box');
    var spinBtn = root.querySelector('#spin-btn');
    var startBtn = root.querySelector('#start-rec');
    var stopBtn = root.querySelector('#stop-rec');
    var durInput = root.querySelector('#duration');
    var durVal = root.querySelector('#duration-val');
    var liveSection = root.querySelector('#live-section');
    var liveBars = root.querySelector('#live-bars');
    var liveTime = root.querySelector('#live-time');
    var liveProg = root.querySelector('#live-prog');
    var analysisEl = root.querySelector('#analysis');

    // ---- State ----
    var angle = 0;
    var currentTopic = null;
    var countdownTimer = null;
    var mediaRecorder = null;
    var audioChunks = [];
    var recStartTime = null;

    // Flatten all topics to one array for spin
    var allTopics = [];
    Object.values(TOPICS).forEach(function (arr) { allTopics = allTopics.concat(arr); });
    var themeNames = Object.keys(TOPICS);

    // ---- Populate spin disc labels (one per slice, absolutely positioned) ----
    if (disc) {
        // Ensure the disc is a positioned container
        disc.style.position = 'relative';
        var nSlices = themeNames.length; // 6
        var sliceDeg = 360 / nSlices;
        themeNames.forEach(function (theme, i) {
            var el = document.createElement('span');
            // Mid-angle of this slice
            var midAngle = i * sliceDeg + sliceDeg / 2;
            el.textContent = theme.split(' ')[0]; // short first word (Tech, Education, Career…)
            // Position from disc center, rotate to slice angle, push outward, then counter-rotate text
            el.style.cssText = [
                'position:absolute',
                'top:50%',
                'left:50%',
                'width:70px',
                'text-align:center',
                'font-size:11px',
                'font-weight:700',
                'color:#fff',
                'text-shadow:0 1px 4px rgba(0,0,0,.7)',
                'pointer-events:none',
                'margin-top:-8px',
                'margin-left:-35px',
                'transform-origin:50% 50%',
                'transform:rotate(' + midAngle + 'deg) translateY(-92px) rotate(-' + midAngle + 'deg)'  /*changed*/
            ].join(';');
            disc.appendChild(el);
        });
    }

    // ---- Build live wave bars ----
    buildWaves(liveBars, 22);

    // ---- Duration slider ----
    if (durInput) {
        durInput.addEventListener('input', function () {
            if (durVal) durVal.textContent = durInput.value + 's';
        });
    }

    // ---- Spin button #changed----
    if (spinBtn) {

        spinBtn.addEventListener('click', function () {

            var totalThemes = themeNames.length;
            var sliceAngle = 360 / totalThemes;
            // random theme
            var selectedThemeIndex =
                Math.floor(Math.random() * totalThemes);
            // smooth spin
            angle += 360 * 6 +
                (360 - selectedThemeIndex * sliceAngle);

            if (disc) {
                disc.style.transform =
                    'rotate(' + angle + 'deg)';
            }
            // loading text
            if (topicBox) {
                topicBox.innerHTML =
                    '<div class="lbl">Spinning...</div>';
            }
            // choose topic from selected theme
            var selectedTheme =
                themeNames[selectedThemeIndex];

            var topicArr =
                TOPICS[selectedTheme];

            var topicIndex =
                Math.floor(Math.random() * topicArr.length);

            currentTopic =
                topicArr[topicIndex];
            // show final topic
            setTimeout(function () {

                if (topicBox) {

                    topicBox.innerHTML =
                        '<div class="lbl">Your Topic</div>' +
                        '<div class="topic">' +
                        currentTopic +
                        '</div>';
                }
                if (startBtn) {
                    startBtn.disabled = false;
                    startBtn.style.opacity = '1';
                }
            }, 4000);
        });
    }
    // ---- Start recording ----
    if (startBtn) {
        startBtn.addEventListener('click', function () {
            if (!currentTopic) { alert('Please spin first to get a topic!'); return; }
            if (mediaRecorder && mediaRecorder.state === 'recording') return;

            var total = durInput ? parseInt(durInput.value) : 60;

            navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
                mediaRecorder = new MediaRecorder(stream);
                audioChunks = [];
                recStartTime = Date.now();

                mediaRecorder.ondataavailable = function (e) { audioChunks.push(e.data); };

                mediaRecorder.onstop = function () {
                    var duration = (Date.now() - recStartTime) / 1000;
                    var blob = new Blob(audioChunks, { type: 'audio/wav' });
                    var fd = new FormData();
                    fd.append('audio', blob, 'recording.wav');
                    fd.append('duration', duration);

                    // Show loading state
                    if (analysisEl) analysisEl.innerHTML = '<div class="analysis-empty glass" style="text-align:center">⏳ Analysing your speech…</div>';

                    fetch('/upload', { method: 'POST', body: fd })
                        .then(function (res) { return res.json(); })
                        .then(function (data) { renderPracticeAnalysis(data); })
                        .catch(function (err) {
                            if (analysisEl) analysisEl.innerHTML = '<div class="analysis-empty glass" style="color:#f87171">Upload failed: ' + err.message + '</div>';
                        });

                    // Reset UI
                    startBtn.style.display = 'inline-flex';
                    stopBtn.style.display = 'none';
                    if (liveSection) liveSection.style.display = 'none';
                    clearInterval(countdownTimer);

                    // Re-enable spin after recording stops
                    if (spinBtn) { spinBtn.disabled = false; spinBtn.style.opacity = '1'; }

                    // Stop all tracks
                    stream.getTracks().forEach(function (t) { t.stop(); });
                };

                mediaRecorder.start();

                // Disable spin while recording
                if (spinBtn) { spinBtn.disabled = true; spinBtn.style.opacity = '0.35'; }

                // Show live UI
                startBtn.style.display = 'none';
                stopBtn.style.display = 'inline-flex';
                if (liveSection) liveSection.style.display = 'flex';
                if (analysisEl) analysisEl.innerHTML = '<div class="analysis-empty glass">Recording in progress…</div>';

                // Countdown timer
                var elapsed = 0;
                if (liveTime) liveTime.textContent = '0s / ' + total + 's';
                if (liveProg && liveProg.firstElementChild) liveProg.firstElementChild.style.width = '0%';

                clearInterval(countdownTimer);
                countdownTimer = setInterval(function () {
                    elapsed++;
                    if (liveTime) liveTime.textContent = elapsed + 's / ' + total + 's';
                    if (liveProg && liveProg.firstElementChild) liveProg.firstElementChild.style.width = (elapsed / total * 100) + '%';
                    if (elapsed >= total && stopBtn) stopBtn.click();
                }, 1000);

            }).catch(function () { alert('Microphone access failed'); });
        });
    }

    // ---- Stop recording ----
    if (stopBtn) {
        stopBtn.addEventListener('click', function () {
            clearInterval(countdownTimer);
            if (!mediaRecorder || mediaRecorder.state !== 'recording') {
                alert('No active recording');
                return;
            }
            mediaRecorder.stop();
        });
    }

    // ---- Render real backend analysis ----
    function renderPracticeAnalysis(data) {
        var transcript = data.transcript || '';
        var wordCount = data.word_count || 0;
        var fillers = data.filler_count || 0;
        var wpm = data.wpm || 0;
        var score = data.score || 0;
        var feedback = data.feedback || '';

        // Derive visual percentages from backend values
        var conf = Math.min(100, Math.round(score * 10));
        var flu = Math.min(100, Math.max(0, Math.round(Math.min(wpm / 1.5, 100))));
        var pace = Math.min(100, Math.max(0, 100 - fillers * 5));

        if (!analysisEl) return;
        analysisEl.innerHTML =
            '<div class="scores">' +
            '<div id="_sc1"></div><div id="_sc2"></div><div id="_sc3"></div>' +
            '</div>' +
            '<div style="margin-top:16px;padding:14px;background:rgba(255,255,255,.04);border-radius:12px;border:1px solid rgba(255,255,255,.08)">' +
            '<div style="font-size:12px;color:var(--muted);margin-bottom:6px;text-transform:uppercase;letter-spacing:.5px">Transcript</div>' +
            '<p style="font-size:14px;line-height:1.6;color:var(--text)">' + (transcript || '<em style="color:var(--muted)">No speech detected</em>') + '</p>' +
            '</div>' +
            '<div style="margin-top:16px">' +
            '<div class="bar"><div class="bar-label"><span class="l">Words spoken</span><span>' + wordCount + '</span></div></div>' +
            '<div class="bar"><div class="bar-label"><span class="l">Words per minute</span><span>' + wpm + '</span></div></div>' +
            '<div class="bar"><div class="bar-label"><span class="l">Filler words</span><span>' + fillers + '</span></div></div>' +
            '<div class="bar"><div class="bar-label"><span class="l">Score</span><span>' + score + ' / 10</span></div></div>' +
            '</div>' +
            '<div style="margin-top:16px;padding:14px;background:rgba(255,255,255,.04);border-radius:12px;border:1px solid rgba(255,255,255,.08)">' +
            '<div style="font-size:12px;color:#7DD3FC;margin-bottom:6px;font-weight:600">✦ AI Feedback</div>' +
            '<p style="font-size:14px;line-height:1.6">' + (feedback || '—') + '</p>' +
            '</div>';

        // Inject score circles
        var sc1 = analysisEl.querySelector('#_sc1');
        var sc2 = analysisEl.querySelector('#_sc2');
        var sc3 = analysisEl.querySelector('#_sc3');
        if (sc1) sc1.innerHTML = makeScoreCircle(conf, 'Confidence', 'purple', 92);
        if (sc2) sc2.innerHTML = makeScoreCircle(flu, 'Fluency', 'cyan', 92);
        if (sc3) sc3.innerHTML = makeScoreCircle(pace, 'Pace', 'blue', 92);
    }

})(); // end practice page

// ================================================================
// INTERVIEW PAGE
// IDs in interview.html: interview-root, fields-grid, session, report,
//   q-text, q-meta, q-prog (>div), big-num, big-ring, next-q,
//   exit-session, report-title, report-sub, run-again,
//   start-answer, stop-answer, answer-status
// Backend: POST /start-session        →  {questions: [str, ...]}
//          POST /upload (mode=interview) → {transcript, word_count, ...}
//          POST /final-analysis       →  full report JSON
// ================================================================
(function () {
    var root = document.getElementById('interview-root');
    if (!root) return;

    // ---- Constants ----
    var QT = 15;           // seconds per question timer (matches 15s auto-skip)
    var MAX_QUESTIONS = 10;
    var RC = 2 * Math.PI * 56; // ring circumference (r=56 in SVG viewBox 128, dasharray=351.86)

    // ---- Element refs ----
    // Mode switcher
    var modeBtnGeneral = root.querySelector('#mode-btn-general');
    var modeBtnResume = root.querySelector('#mode-btn-resume');
    var fieldsList = root.querySelector('#fields-grid');
    var resumePrepSection = root.querySelector('#resume-prep-section');

    // Resume upload & preview elements
    var resumeUploadCard = root.querySelector('#resume-upload-card');
    var resumeLoadingCard = root.querySelector('#resume-loading-card');
    var resumePreviewCard = root.querySelector('#resume-preview-card');
    var resumeDropzone = root.querySelector('#resume-dropzone');
    var resumeFileInput = root.querySelector('#resume-file-input');
    var browseResumeLink = root.querySelector('#browse-resume-link');
    var resumeFileBar = root.querySelector('#resume-file-bar');
    var resumeFilenameDisplay = root.querySelector('#resume-filename-display');
    var resumeFilesizeDisplay = root.querySelector('#resume-filesize-display');
    var resumeRemoveBtn = root.querySelector('#resume-remove-btn');
    var resumeErrorAlert = root.querySelector('#resume-error-alert');
    var resumeErrorText = root.querySelector('#resume-error-text');
    var generateResumeBtn = root.querySelector('#generate-resume-btn');
    var previewCandidateName = root.querySelector('#preview-candidate-name');
    var previewDetectedRole = root.querySelector('#preview-detected-role');
    var readyQuestionCount = root.querySelector('#ready-question-count');
    var startResumeInterviewBtn = root.querySelector('#start-resume-interview-btn');
    var changeResumeBtn = root.querySelector('#change-resume-btn');

    // Active session elements
    var sessionView = root.querySelector('#session');
    var reportView = root.querySelector('#report');
    var qEl = root.querySelector('#q-text');
    var qMetaEl = root.querySelector('#q-meta');
    var qProgBar = root.querySelector('#q-prog > div');
    var qTags = root.querySelector('#q-tags');
    var qCatBadge = root.querySelector('#q-category-badge');
    var qDiffBadge = root.querySelector('#q-difficulty-badge');
    var bigNum = root.querySelector('#big-num');
    var bigRing = root.querySelector('#big-ring');
    var prevBtn = root.querySelector('#prev-q');
    var skipBtn = root.querySelector('#skip-q');
    var nextBtn = root.querySelector('#next-q');
    var exitBtn = root.querySelector('#exit-session');
    var runAgainBtn = root.querySelector('#run-again');
    var startAnsBtn = root.querySelector('#start-answer');
    var stopAnsBtn = root.querySelector('#stop-answer');
    var ansStatusEl = root.querySelector('#answer-status');
    var reportTitle = root.querySelector('#report-title');
    var reportSub = root.querySelector('#report-sub');
    var metricOverallScore = root.querySelector('#metric-overall-score');
    var metricOverallSub = root.querySelector('#metric-overall-sub');
    var metricAnswerQuality = root.querySelector('#metric-answer-quality');
    var metricQualitySub = root.querySelector('#metric-quality-sub');
    var metricCompletionRate = root.querySelector('#metric-completion-rate');
    var metricCompletionSub = root.querySelector('#metric-completion-sub');
    var allSkippedBanner = root.querySelector('#all-skipped-banner');
    var allSkippedMessage = root.querySelector('#all-skipped-message');
    var reportSpeechMetrics = root.querySelector('#report-speech-metrics');
    var suggestionsSideCard = root.querySelector('#suggestions-side-card');
    var downloadPdfBtn = root.querySelector('#download-pdf-btn');
    var downloadPdfLabel = root.querySelector('#download-pdf-label');
    var pdfDownloadStatus = root.querySelector('#pdf-download-status');
    var qaReviewContainer = root.querySelector('#qa-review-container');
    var qaReviewList = root.querySelector('#qa-review-list');

    // ---- State ----
    var activeMode = 'general'; // 'general' | 'resume'
    var currentRole = 'hr';
    var currentIndex = 0;
    var tickTimer = null;
    var timeLeft = QT;
    var results = [];
    var answered = false;
    var interviewStarted = false;
    var delayPenalty = 0;
    var warningTimer = null;
    var penaltyTimer = null;
    var autoSkipTimer = null;
    var autoSkipAdvanceTimer = null;
    var questionEpoch = 0;
    var mediaRecorder = null;
    var audioChunks = [];
    var recStartTime = null;
    var currentQuestion = '';
    var sessionQuestions = [];  // array of strings OR question objects {id, category, difficulty, question}
    var selectedResumeFile = null;
    var resumeGeneratedData = null;
    var lastReportSnapshot = null;

    function getTotalQuestions() {
        return sessionQuestions.length || MAX_QUESTIONS;
    }

    // ================================================================
    // Step 1: Mode Switcher (General vs Resume-Based)
    // ================================================================
    function switchMode(mode) {
        activeMode = mode;
        if (mode === 'general') {
            if (modeBtnGeneral) modeBtnGeneral.classList.add('active');
            if (modeBtnResume) modeBtnResume.classList.remove('active');
            if (fieldsList) fieldsList.style.display = 'grid';
            if (resumePrepSection) resumePrepSection.style.display = 'none';
        } else {
            if (modeBtnResume) modeBtnResume.classList.add('active');
            if (modeBtnGeneral) modeBtnGeneral.classList.remove('active');
            if (fieldsList) fieldsList.style.display = 'none';
            if (resumePrepSection) resumePrepSection.style.display = 'block';

            if (resumeGeneratedData) {
                showResumeState('preview');
            } else {
                showResumeState('upload');
            }
        }
    }

    if (modeBtnGeneral) {
        modeBtnGeneral.addEventListener('click', function () {
            switchMode('general');
        });
    }

    if (modeBtnResume) {
        modeBtnResume.addEventListener('click', function () {
            switchMode('resume');
        });
    }

    // ================================================================
    // Step 2 & 3: Resume Upload & Drag-and-Drop Handling
    // ================================================================
    function showResumeState(state) {
        if (resumeUploadCard) resumeUploadCard.style.display = (state === 'upload') ? 'block' : 'none';
        if (resumeLoadingCard) resumeLoadingCard.style.display = (state === 'loading') ? 'block' : 'none';
        if (resumePreviewCard) resumePreviewCard.style.display = (state === 'preview') ? 'block' : 'none';
    }

    function showResumeError(msg) {
        if (!resumeErrorAlert || !resumeErrorText) return;
        resumeErrorText.textContent = msg;
        resumeErrorAlert.style.display = 'flex';
    }

    function hideResumeError() {
        if (resumeErrorAlert) resumeErrorAlert.style.display = 'none';
    }

    function handleSelectedFile(file) {
        hideResumeError();
        if (!file) return;

        var name = file.name || '';
        var ext = name.split('.').pop().toLowerCase();
        if (ext !== 'pdf' && ext !== 'docx') {
            showResumeError('Invalid file type (.' + ext + '). Only PDF (.pdf) and Word documents (.docx) are supported.');
            return;
        }

        var maxBytes = 10 * 1024 * 1024; // 10MB
        if (file.size > maxBytes) {
            showResumeError('File size exceeds the 10MB limit. Please upload a smaller resume.');
            return;
        }

        selectedResumeFile = file;

        if (resumeFilenameDisplay) resumeFilenameDisplay.textContent = name;
        if (resumeFilesizeDisplay) {
            var kb = Math.round(file.size / 1024);
            var sizeStr = kb >= 1024 ? (kb / 1024).toFixed(1) + ' MB' : kb + ' KB';
            resumeFilesizeDisplay.textContent = sizeStr + ' · ' + ext.toUpperCase();
        }

        if (resumeDropzone) resumeDropzone.style.display = 'none';
        if (resumeFileBar) resumeFileBar.style.display = 'flex';
        if (generateResumeBtn) generateResumeBtn.disabled = false;
    }

    function resetResumeFile() {
        selectedResumeFile = null;
        if (resumeFileInput) resumeFileInput.value = '';
        if (resumeDropzone) resumeDropzone.style.display = 'flex';
        if (resumeFileBar) resumeFileBar.style.display = 'none';
        if (generateResumeBtn) generateResumeBtn.disabled = true;
        hideResumeError();
    }

    if (resumeDropzone) {
        resumeDropzone.addEventListener('click', function () {
            if (resumeFileInput) resumeFileInput.click();
        });

        resumeDropzone.addEventListener('dragover', function (e) {
            e.preventDefault();
            resumeDropzone.classList.add('dragover');
        });

        resumeDropzone.addEventListener('dragenter', function (e) {
            e.preventDefault();
            resumeDropzone.classList.add('dragover');
        });

        resumeDropzone.addEventListener('dragleave', function () {
            resumeDropzone.classList.remove('dragover');
        });

        resumeDropzone.addEventListener('drop', function (e) {
            e.preventDefault();
            resumeDropzone.classList.remove('dragover');
            if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                handleSelectedFile(e.dataTransfer.files[0]);
            }
        });
    }

    if (browseResumeLink) {
        browseResumeLink.addEventListener('click', function (e) {
            e.stopPropagation();
            if (resumeFileInput) resumeFileInput.click();
        });
    }

    if (resumeFileInput) {
        resumeFileInput.addEventListener('change', function (e) {
            if (e.target.files && e.target.files.length > 0) {
                handleSelectedFile(e.target.files[0]);
            }
        });
    }

    if (resumeRemoveBtn) {
        resumeRemoveBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            resetResumeFile();
        });
    }

    // ================================================================
    // Step 4 & 5: AI-Based Question Generation Call
    // ================================================================
    if (generateResumeBtn) {
        generateResumeBtn.addEventListener('click', function () {
            if (!selectedResumeFile) {
                showResumeError('Please select a resume file first.');
                return;
            }

            hideResumeError();
            showResumeState('loading');

            var fd = new FormData();
            fd.append('resume', selectedResumeFile);

            fetch('/generate-resume-interview', {
                method: 'POST',
                body: fd
            })
                .then(function (res) {
                    return res.json().then(function (data) {
                        return { status: res.status, ok: res.ok, data: data };
                    });
                })
                .then(function (resObj) {
                    if (!resObj.ok || !resObj.data || !resObj.data.questions) {
                        var errMsg = (resObj.data && resObj.data.error) || 'Failed to generate interview questions. Please try again.';
                        showResumeState('upload');
                        showResumeError(errMsg);
                        return;
                    }

                    resumeGeneratedData = resObj.data;
                    renderResumePreview(resObj.data);
                    showResumeState('preview');
                })
                .catch(function (err) {
                    console.error('Resume question generation error:', err);
                    showResumeState('upload');
                    showResumeError('Network error connecting to the server. Please check your connection and try again.');
                });
        });
    }

    // ================================================================
    // Step 6: Render Resume Ready Confirmation (Questions Hidden)
    // ================================================================
    function renderResumePreview(data) {
        if (previewCandidateName) previewCandidateName.textContent = data.candidate_name || 'Candidate';
        if (previewDetectedRole) previewDetectedRole.textContent = data.detected_role || 'Personalized Specialization';
        if (readyQuestionCount) {
            var qCount = (data && data.questions && data.questions.length) ? data.questions.length : MAX_QUESTIONS;
            readyQuestionCount.textContent = String(qCount);
        }
    }

    if (startResumeInterviewBtn) {
        startResumeInterviewBtn.addEventListener('click', function () {
            if (!resumeGeneratedData || !resumeGeneratedData.questions || resumeGeneratedData.questions.length === 0) {
                alert('No questions generated. Please generate questions first.');
                return;
            }

            questionEpoch++;
            activeMode = 'resume';
            currentRole = 'Resume: ' + (resumeGeneratedData.detected_role || 'Personalized');
            currentIndex = 0;
            results = [];
            sessionQuestions = resumeGeneratedData.questions;
            answered = false;
            interviewStarted = true;

            if (resumePrepSection) resumePrepSection.style.display = 'none';
            if (fieldsList) fieldsList.style.display = 'none';
            if (sessionView) sessionView.style.display = 'block';
            if (reportView) reportView.style.display = 'none';

            resetAnswerUI();
            showCurrentQuestion();
        });
    }

    if (changeResumeBtn) {
        changeResumeBtn.addEventListener('click', function () {
            resumeGeneratedData = null;
            resetResumeFile();
            showResumeState('upload');
        });
    }

    // ================================================================
    // Populate General Interview Cards (Existing Functionality Preserved)
    // ================================================================
    if (fieldsList) {
        fieldsList.innerHTML = FIELDS.map(function (f) {
            return '<button class="field-card glass-strong" data-field="' + f.key + '">' +
                '<div class="icon-box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (FIELD_ICONS[f.icon] || '') + '</svg></div>' +
                '<h3>' + f.label + '</h3>' +
                '<div class="sub">' + f.count + ' questions · 15s each</div>' +
                '<div class="go">Start <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M13 5l7 7-7 7"/></svg></div>' +
                '</button>';
        }).join('');
    }

    // Field card click → start General Interview session
    if (fieldsList) {
        fieldsList.addEventListener('click', function (e) {
            var btn = e.target.closest('[data-field]');
            if (!btn) return;
            questionEpoch++;
            activeMode = 'general';
            currentRole = btn.dataset.field;
            currentIndex = 0;
            results = [];
            sessionQuestions = [];
            answered = false;
            interviewStarted = false;

            fieldsList.style.display = 'none';
            if (resumePrepSection) resumePrepSection.style.display = 'none';
            if (reportView) reportView.style.display = 'none';
            if (sessionView) sessionView.style.display = 'block';

            var fieldInfo = FIELDS.find(function (f) { return f.key === currentRole; });
            var label = fieldInfo ? fieldInfo.label : currentRole;
            if (qMetaEl) qMetaEl.textContent = label + ' — Loading questions…';
            if (qEl) qEl.textContent = '⏳ Generating questions…';
            if (qTags) qTags.style.display = 'none';
            if (prevBtn) prevBtn.style.display = 'none';
            if (skipBtn) skipBtn.disabled = true;
            if (nextBtn) nextBtn.disabled = true;
            if (startAnsBtn) { startAnsBtn.disabled = true; startAnsBtn.style.opacity = '0.4'; }

            var fd = new FormData();
            fd.append('role', currentRole);
            fetch('/start-session', { method: 'POST', body: fd })
                .then(function (res) { return res.json(); })
                .then(function (data) {
                    sessionQuestions = data.questions || [];
                    if (sessionQuestions.length === 0) {
                        if (qEl) qEl.textContent = 'Error: no questions generated';
                        return;
                    }
                    interviewStarted = true;
                    resetAnswerUI();
                    showCurrentQuestion();
                })
                .catch(function (err) {
                    console.error('start-session error:', err);
                    if (qEl) qEl.textContent = 'Failed to load questions. Please try again.';
                });
        });
    }

    // ================================================================
    // Session Controls & Navigation (Step 6 & 7)
    // ================================================================
    function advanceToNextOrReport() {
        var total = getTotalQuestions();
        currentIndex++;
        if (currentIndex < total) {
            resetAnswerUI();
            showCurrentQuestion();
        } else {
            showFinalReport();
        }
    }

    function skipCurrentQuestion() {
        if (!interviewStarted || sessionQuestions.length === 0) return;

        // Invalidate any in-flight recording/upload for this question so Whisper/Gemini are never called
        questionEpoch++;
        clearTimeout(autoSkipTimer);
        clearTimeout(autoSkipAdvanceTimer);
        clearInterval(tickTimer);
        clearDelayTracking();
        if (window.speechSynthesis) speechSynthesis.cancel();

        if (mediaRecorder && mediaRecorder.state === 'recording') {
            mediaRecorder.stop();
        }
        mediaRecorder = null;

        var rawQ = sessionQuestions[currentIndex];
        results[currentIndex] = {
            question: currentQuestion || (typeof rawQ === 'object' && rawQ ? rawQ.question : String(rawQ || '')),
            category: (typeof rawQ === 'object' && rawQ) ? rawQ.category : '',
            difficulty: (typeof rawQ === 'object' && rawQ) ? rawQ.difficulty : '',
            status: 'skipped',
            skipped: true,
            transcript: '',
            duration: 0,
            word_count: 0
        };

        answered = false;
        advanceToNextOrReport();
    }

    if (exitBtn) {
        exitBtn.addEventListener('click', function () {
            questionEpoch++;
            stopAll();
            resetAnswerUI();
            currentIndex = 0;
            results = [];
            sessionQuestions = [];
            if (sessionView) sessionView.style.display = 'none';
            if (reportView) reportView.style.display = 'none';

            if (activeMode === 'resume') {
                if (resumePrepSection) resumePrepSection.style.display = 'block';
                if (resumeGeneratedData) {
                    showResumeState('preview');
                } else {
                    showResumeState('upload');
                }
            } else {
                if (fieldsList) fieldsList.style.display = 'grid';
            }
        });
    }

    // Previous Question Navigation
    if (prevBtn) {
        prevBtn.addEventListener('click', function () {
            questionEpoch++;
            clearTimeout(autoSkipTimer);
            clearTimeout(autoSkipAdvanceTimer);
            clearInterval(tickTimer);
            clearDelayTracking();
            if (window.speechSynthesis) speechSynthesis.cancel();
            if (mediaRecorder && mediaRecorder.state === 'recording') {
                mediaRecorder.stop();
            }
            mediaRecorder = null;
            if (currentIndex > 0) {
                currentIndex--;
                resetAnswerUI();
                showCurrentQuestion();
            }
        });
    }

    // Skip Question Action
    if (skipBtn) {
        skipBtn.addEventListener('click', skipCurrentQuestion);
    }

    // Next Question Navigation
    if (nextBtn) {
        nextBtn.addEventListener('click', function () {
            if (!answered) {
                return;
            }
            questionEpoch++;
            clearTimeout(autoSkipTimer);
            clearTimeout(autoSkipAdvanceTimer);
            answered = false;
            advanceToNextOrReport();
        });
    }

    // Run Again Button
    if (runAgainBtn) {
        runAgainBtn.addEventListener('click', function () {
            if (reportView) reportView.style.display = 'none';
            if (activeMode === 'resume') {
                if (resumePrepSection) resumePrepSection.style.display = 'block';
                showResumeState('upload');
                resetResumeFile();
                resumeGeneratedData = null;
            } else {
                if (fieldsList) fieldsList.style.display = 'grid';
            }
        });
    }

    // ================================================================
    // Speech Pipeline: Recording & Transcription (Whisper)
    // ================================================================
    if (startAnsBtn) {
        startAnsBtn.addEventListener('click', function () {
            if (!interviewStarted) {
                alert('Please start an interview first.');
                return;
            }
            if (mediaRecorder && mediaRecorder.state === 'recording') return;

            // Stop timer and cancel auto-skip
            clearTimeout(autoSkipTimer);
            clearTimeout(autoSkipAdvanceTimer);
            clearInterval(tickTimer);
            clearDelayTracking();
            if (ansStatusEl) ansStatusEl.textContent = '🎙️ Press Stop when you finish your answer.';

            var recEpoch = questionEpoch;
            var recIndex = currentIndex;
            var recQuestion = currentQuestion;
            var recRawQ = sessionQuestions[recIndex];

            navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
                // Guard if user skipped or exited while waiting for mic permission
                if (!interviewStarted || recEpoch !== questionEpoch) {
                    stream.getTracks().forEach(function (t) { t.stop(); });
                    return;
                }

                mediaRecorder = new MediaRecorder(stream);
                audioChunks = [];
                recStartTime = Date.now();

                mediaRecorder.ondataavailable = function (e) {
                    audioChunks.push(e.data);
                };

                mediaRecorder.onstop = function () {
                    stream.getTracks().forEach(function (t) { t.stop(); });
                    if (stopAnsBtn) stopAnsBtn.style.display = 'none';
                    if (startAnsBtn) startAnsBtn.style.display = 'inline-flex';

                    // If question was skipped or session exited, discard recording (do NOT send to Whisper)
                    if (!interviewStarted || recEpoch !== questionEpoch) {
                        return;
                    }

                    var duration = (Date.now() - recStartTime) / 1000;
                    var blob = new Blob(audioChunks, { type: 'audio/wav' });
                    var fd = new FormData();
                    fd.append('audio', blob, 'recording.wav');
                    fd.append('duration', duration);
                    fd.append('mode', 'interview'); // Fast path — Whisper only

                    if (ansStatusEl) ansStatusEl.textContent = '⏳ Transcribing…';

                    fetch('/upload', { method: 'POST', body: fd })
                        .then(function (res) { return res.json(); })
                        .then(function (data) {
                            if (!interviewStarted || recEpoch !== questionEpoch) return;
                            var cat = (typeof recRawQ === 'object' && recRawQ) ? recRawQ.category : '';
                            var diff = (typeof recRawQ === 'object' && recRawQ) ? recRawQ.difficulty : '';

                            results[recIndex] = {
                                question: recQuestion,
                                category: cat,
                                difficulty: diff,
                                status: 'answered',
                                skipped: false,
                                transcript: data.transcript || '',
                                duration: duration,
                                word_count: data.word_count || 0,
                                wpm: data.wpm != null ? data.wpm : null,
                                filler_count: data.filler_count != null ? data.filler_count : null
                            };
                            answered = true;
                            delayPenalty = 0;
                            if (nextBtn) nextBtn.disabled = false;
                            if (ansStatusEl) ansStatusEl.textContent = '✅ Answer recorded (' + (data.word_count || 0) + ' words)';
                            if (startAnsBtn) { startAnsBtn.disabled = false; startAnsBtn.style.opacity = '1'; }
                        })
                        .catch(function (err) {
                            if (!interviewStarted || recEpoch !== questionEpoch) return;
                            results[recIndex] = {
                                question: recQuestion,
                                category: (typeof recRawQ === 'object' && recRawQ) ? recRawQ.category : '',
                                difficulty: (typeof recRawQ === 'object' && recRawQ) ? recRawQ.difficulty : '',
                                status: 'answered',
                                skipped: false,
                                transcript: '',
                                duration: duration,
                                word_count: 0
                            };
                            answered = true;
                            if (nextBtn) nextBtn.disabled = false;
                            if (ansStatusEl) ansStatusEl.textContent = '⚠️ Transcription failed, answer saved';
                            if (startAnsBtn) { startAnsBtn.disabled = false; startAnsBtn.style.opacity = '1'; }
                        });
                };

                mediaRecorder.start();
                if (startAnsBtn) startAnsBtn.style.display = 'none';
                if (stopAnsBtn) stopAnsBtn.style.display = 'inline-flex';
                if (ansStatusEl) ansStatusEl.textContent = '🎙️ Recording…';

            }).catch(function () {
                alert('Microphone access denied. Please allow microphone access to record your answers.');
            });
        });
    }

    if (stopAnsBtn) {
        stopAnsBtn.addEventListener('click', function () {
            clearTimeout(autoSkipTimer);
            clearTimeout(autoSkipAdvanceTimer);
            if (!mediaRecorder || mediaRecorder.state !== 'recording') {
                alert('No active recording');
                return;
            }
            mediaRecorder.stop();
            if (ansStatusEl) ansStatusEl.textContent = '⏳ Processing…';
        });
    }

    // ================================================================
    // Helper Functions
    // ================================================================
    function escapeHtml(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function showCurrentQuestion() {
        var total = getTotalQuestions();
        var rawQ = sessionQuestions[currentIndex];
        var qText = '';
        var qCat = '';
        var qDiff = '';

        if (typeof rawQ === 'object' && rawQ !== null) {
            qText = rawQ.question || '';
            qCat = rawQ.category || '';
            qDiff = rawQ.difficulty || '';
        } else {
            qText = String(rawQ || '—');
        }

        currentQuestion = qText;
        if (qEl) qEl.textContent = currentQuestion;

        var label = currentRole;
        if (activeMode === 'general') {
            var fieldInfo = FIELDS.find(function (f) { return f.key === currentRole; });
            label = fieldInfo ? fieldInfo.label : currentRole;
        }

        if (qMetaEl) qMetaEl.textContent = label + ' · Question ' + (currentIndex + 1) + ' / ' + total;
        if (qProgBar) qProgBar.style.width = ((currentIndex) / total * 100) + '%';

        // Display category & difficulty badges if in resume mode
        if (qTags && qCatBadge && qDiffBadge) {
            if (qCat && qDiff) {
                qTags.style.display = 'flex';
                qCatBadge.textContent = qCat;
                qCatBadge.className = 'badge-cat badge-cat-' + qCat.toLowerCase();
                qDiffBadge.textContent = qDiff;
                qDiffBadge.className = 'badge-diff badge-diff-' + qDiff.toLowerCase();
            } else {
                qTags.style.display = 'none';
            }
        }

        // Show/hide previous button
        if (prevBtn) {
            prevBtn.style.display = currentIndex > 0 ? 'inline-flex' : 'none';
        }
        if (skipBtn) {
            skipBtn.disabled = false;
        }

        // If user already answered or skipped this question earlier
        var existingAnswer = results[currentIndex];
        if (existingAnswer && !existingAnswer.skipped && (existingAnswer.status === 'answered' || existingAnswer.transcript)) {
            answered = true;
            if (nextBtn) nextBtn.disabled = false;
            if (ansStatusEl) {
                ansStatusEl.textContent = '✅ Answer recorded (' + (existingAnswer.word_count || 0) + ' words). Press Start Answer to re-record, or Skip Question to skip.';
            }
            if (bigNum) bigNum.textContent = '00';
            if (bigRing) bigRing.setAttribute('stroke-dashoffset', String(RC));
        } else if (existingAnswer && existingAnswer.skipped) {
            answered = false;
            if (nextBtn) nextBtn.disabled = true;
            if (ansStatusEl) {
                ansStatusEl.textContent = '⏭ Question marked as skipped. Press Start Answer to answer it, or Skip Question to continue.';
            }
            if (bigNum) bigNum.textContent = '00';
            if (bigRing) bigRing.setAttribute('stroke-dashoffset', String(RC));
        } else {
            speakQuestion(currentQuestion);
            if (ansStatusEl) ansStatusEl.textContent = '🔊 Listening… press Start Answer within 15s';
            startTick();
            startAutoSkip();
        }
    }

    function speakQuestion(text) {
        if (!window.speechSynthesis) return;
        speechSynthesis.cancel();
        var utt = new SpeechSynthesisUtterance(text);
        speechSynthesis.speak(utt);
    }

    function startTick() {
        clearInterval(tickTimer);
        timeLeft = QT;
        updateRing();
        tickTimer = setInterval(function () {
            timeLeft--;
            if (timeLeft <= 0) {
                timeLeft = 0;
                updateRing();
                clearInterval(tickTimer);
                return;
            }
            updateRing();
        }, 1000);
    }

    function updateRing() {
        if (bigNum) bigNum.textContent = String(timeLeft).padStart(2, '0');
        if (bigRing) bigRing.setAttribute('stroke-dashoffset', String(RC * (1 - timeLeft / QT)));
    }

    function startDelayTracking() {
        clearDelayTracking();
        delayPenalty = 0;
        penaltyTimer = setTimeout(function () {
            delayPenalty = 2;
        }, 8000);
    }

    function clearDelayTracking() {
        clearTimeout(warningTimer);
        clearTimeout(penaltyTimer);
    }

    function startAutoSkip() {
        clearTimeout(autoSkipTimer);
        clearTimeout(autoSkipAdvanceTimer);
        var autoEpoch = questionEpoch;
        autoSkipTimer = setTimeout(function () {
            if (interviewStarted && !answered && autoEpoch === questionEpoch &&
                (!mediaRecorder || mediaRecorder.state !== 'recording')) {
                if (ansStatusEl) ansStatusEl.textContent = '⏭ No answer detected — skipping to next question…';
                var rawQ = sessionQuestions[currentIndex];
                if (!results[currentIndex]) {
                    results[currentIndex] = {
                        question: currentQuestion,
                        category: (typeof rawQ === 'object' && rawQ) ? rawQ.category : '',
                        difficulty: (typeof rawQ === 'object' && rawQ) ? rawQ.difficulty : '',
                        status: 'skipped',
                        skipped: true,
                        transcript: '',
                        duration: 0,
                        word_count: 0
                    };
                }
                autoSkipAdvanceTimer = setTimeout(function () {
                    if (!interviewStarted || autoEpoch !== questionEpoch) return;
                    questionEpoch++;
                    advanceToNextOrReport();
                }, 1500);
            }
        }, 15000);
    }

    function resetAnswerUI() {
        answered = false;
        if (nextBtn) nextBtn.disabled = true;
        if (skipBtn) skipBtn.disabled = !interviewStarted;
        if (startAnsBtn) {
            startAnsBtn.disabled = false;
            startAnsBtn.style.opacity = '1';
            startAnsBtn.style.display = 'inline-flex';
        }
        if (stopAnsBtn) stopAnsBtn.style.display = 'none';
        if (ansStatusEl) ansStatusEl.textContent = '';
    }

    function stopAll() {
        clearInterval(tickTimer);
        clearTimeout(autoSkipTimer);
        clearTimeout(autoSkipAdvanceTimer);
        clearDelayTracking();
        if (window.speechSynthesis) speechSynthesis.cancel();
        if (mediaRecorder && mediaRecorder.state === 'recording') {
            mediaRecorder.stop();
        }
        mediaRecorder = null;
        interviewStarted = false;
        timeLeft = QT;
        updateRing();
    }

    // ================================================================
    // Step 8: Interview Results & Detailed Q&A Breakdown
    // ================================================================
    function showFinalReport() {
        questionEpoch++;
        stopAll();
        if (sessionView) sessionView.style.display = 'none';
        if (reportView) reportView.style.display = 'grid';

        var label = currentRole;
        if (activeMode === 'general') {
            var fieldInfo = FIELDS.find(function (f) { return f.key === currentRole; });
            label = fieldInfo ? fieldInfo.label : currentRole;
        }

        if (reportTitle) reportTitle.textContent = '⏳ Generating AI Report…';
        if (reportSub) reportSub.textContent = 'Analysing answers for ' + label + '…';

        // Consolidate answers for all questions
        var sanitizedAnswers = [];
        for (var i = 0; i < sessionQuestions.length; i++) {
            var rawQ = sessionQuestions[i];
            var qText = typeof rawQ === 'object' ? rawQ.question : String(rawQ);
            var existing = results[i];
            if (existing) {
                var isSkipped = Boolean(existing.skipped || existing.status === 'skipped');
                sanitizedAnswers.push({
                    question: existing.question || qText,
                    category: existing.category || ((typeof rawQ === 'object' && rawQ) ? rawQ.category : ''),
                    difficulty: existing.difficulty || ((typeof rawQ === 'object' && rawQ) ? rawQ.difficulty : ''),
                    status: isSkipped ? 'skipped' : 'answered',
                    skipped: isSkipped,
                    transcript: isSkipped ? '' : (existing.transcript || ''),
                    duration: isSkipped ? 0 : (existing.duration || 0),
                    word_count: isSkipped ? 0 : (existing.word_count || 0),
                    wpm: isSkipped ? null : (existing.wpm != null ? existing.wpm : null),
                    filler_count: isSkipped ? null : (existing.filler_count != null ? existing.filler_count : null)
                });
            } else {
                sanitizedAnswers.push({
                    question: qText,
                    category: (typeof rawQ === 'object' && rawQ) ? rawQ.category : '',
                    difficulty: (typeof rawQ === 'object' && rawQ) ? rawQ.difficulty : '',
                    status: 'skipped',
                    skipped: true,
                    transcript: '',
                    duration: 0,
                    word_count: 0
                });
            }
        }
        results = sanitizedAnswers;

        var totalQ = results.length;
        var answeredCount = results.filter(function (r) { return !r.skipped; }).length;
        var skippedCount = totalQ - answeredCount;
        var completionPct = totalQ > 0 ? Math.round((answeredCount / totalQ) * 1000) / 10 : 0;

        // Pre-populate completion metrics while AI analysis runs
        if (metricOverallScore) metricOverallScore.textContent = '…';
        if (metricOverallSub) metricOverallSub.textContent = 'Calculating…';
        if (metricAnswerQuality) metricAnswerQuality.textContent = answeredCount === 0 ? 'N/A' : '…';
        if (metricQualitySub) metricQualitySub.textContent = answeredCount === 0 ? 'No answered questions' : 'Across ' + answeredCount + ' answered';
        if (metricCompletionRate) metricCompletionRate.textContent = completionPct + '%';
        if (metricCompletionSub) metricCompletionSub.textContent = answeredCount + ' answered · ' + skippedCount + ' skipped';
        if (allSkippedBanner) allSkippedBanner.style.display = 'none';
        if (reportSpeechMetrics) reportSpeechMetrics.style.display = answeredCount === 0 ? 'none' : 'block';
        if (suggestionsSideCard) suggestionsSideCard.style.display = 'none';
        lastReportSnapshot = null;
        if (downloadPdfBtn) downloadPdfBtn.disabled = true;
        if (downloadPdfLabel) downloadPdfLabel.textContent = 'Download Interview Report (PDF)';
        if (pdfDownloadStatus) {
            pdfDownloadStatus.style.display = 'none';
            pdfDownloadStatus.className = 'pdf-download-status';
            pdfDownloadStatus.textContent = '';
        }

        // Render Q&A Breakdown
        renderQABreakdown();

        // Placeholders in score circles
        var scoreEls = reportView ? reportView.querySelectorAll('[data-score]') : [];
        scoreEls.forEach(function (el) {
            el.innerHTML = makeScoreCircle(0, el.dataset.label, 'purple', +el.dataset.size || 100);
        });

        // Reset bars to 0% while loading
        var bars = reportView ? reportView.querySelectorAll('.bar') : [];
        bars.forEach(function (bar) {
            var fill = bar.querySelector('.bar-fill');
            var span = bar.querySelector('.bar-label span:last-child');
            if (fill) fill.style.width = '0%';
            if (span) span.textContent = '0%';
        });

        // Clear strengths/weaknesses while loading
        var strengthsCard = reportView ? reportView.querySelector('.side-card.s ul') : null;
        if (strengthsCard) strengthsCard.innerHTML = '<li style="opacity:0.5">Analysing…</li>';
        var weakCard = reportView ? reportView.querySelector('.side-card.w ul') : null;
        if (weakCard) weakCard.innerHTML = '<li style="opacity:0.5">Analysing…</li>';

        var interviewTypeLabel = activeMode === 'resume' ? 'Resume-Based Interview' : 'General Interview';
        var candidateName = (activeMode === 'resume' && resumeGeneratedData && resumeGeneratedData.candidate_name)
            ? resumeGeneratedData.candidate_name
            : '';

        // Send all Q&A entries (with skipped status metadata) to /final-analysis
        var payload = {
            role: label,
            interview_type: interviewTypeLabel,
            candidate_name: candidateName,
            answers: results.map(function (r) {
                var isSkipped = Boolean(r.skipped || r.status === 'skipped');
                var entry = {
                    question: r.question || '',
                    category: r.category || '',
                    difficulty: r.difficulty || '',
                    status: isSkipped ? 'skipped' : 'answered',
                    skipped: isSkipped,
                    transcript: isSkipped ? '' : (r.transcript || ''),
                    duration: isSkipped ? 0 : (r.duration || 0),
                    word_count: isSkipped ? 0 : (r.word_count || 0)
                };
                if (!isSkipped && r.wpm != null) entry.wpm = r.wpm;
                if (!isSkipped && r.filler_count != null) entry.filler_count = r.filler_count;
                return entry;
            })
        };

        fetch('/final-analysis', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        })
            .then(function (res) { return res.json(); })
            .then(function (data) { renderReport(data, label); })
            .catch(function (err) {
                console.error('final-analysis error:', err);
                if (answeredCount === 0) {
                    renderReport({
                        all_skipped: true,
                        total_questions: totalQ,
                        answered_count: 0,
                        skipped_count: skippedCount,
                        completion_rate: 0,
                        answer_quality_score: null,
                        overall_score: 0,
                        strengths: [],
                        weaknesses: ['All ' + totalQ + ' questions were skipped — no spoken answers were available to evaluate.'],
                        suggestions: ['Attempt at least a few questions in your next session to receive an Answer Quality Score.'],
                        summary: 'All questions were skipped. An Answer Quality Score cannot be calculated without answered questions.'
                    }, label);
                } else {
                    var fallbackQuality = 50;
                    var fallbackOverall = Math.round(fallbackQuality * (answeredCount / (totalQ || 1)));
                    renderReport({
                        all_skipped: false,
                        total_questions: totalQ,
                        answered_count: answeredCount,
                        skipped_count: skippedCount,
                        completion_rate: completionPct,
                        answer_quality_score: fallbackQuality,
                        overall_score: fallbackOverall,
                        confidence: 50, fluency: 50, pace: 50,
                        communication: 50, structure: 50, technical_depth: 50,
                        strengths: ['Completed the interview', 'Answered ' + answeredCount + ' of ' + totalQ + ' questions', 'Showed up and tried'],
                        weaknesses: ['Report generation failed', 'Try again for detailed feedback', 'Keep practicing'],
                        suggestions: ['Practice aloud regularly', 'Use the STAR method', 'Record and review answers'],
                        summary: 'Could not generate AI report. Showing completion metrics.'
                    }, label);
                }
            });
    }

    function renderQABreakdown() {
        if (!qaReviewContainer || !qaReviewList) return;
        qaReviewContainer.style.display = 'block';

        qaReviewList.innerHTML = results.map(function (r, idx) {
            var isSkipped = Boolean(r.skipped || r.status === 'skipped');
            var catBadge = r.category ? '<span class="badge-cat badge-cat-' + escapeHtml(r.category.toLowerCase()) + '">' + escapeHtml(r.category) + '</span>' : '';
            var diffBadge = r.difficulty ? '<span class="badge-diff badge-diff-' + escapeHtml(r.difficulty.toLowerCase()) + '">' + escapeHtml(r.difficulty) + '</span>' : '';
            var statusBadge = isSkipped
                ? '<span class="badge-status-skipped">Skipped</span>'
                : '<span class="badge-status-answered">Answered</span>';
            var metricsPill = isSkipped
                ? '<span class="qa-metrics-pill">Not evaluated</span>'
                : '<span class="qa-metrics-pill">⏱ ' + Math.round(r.duration || 0) + 's · ' + (r.word_count || 0) + ' words</span>';
            var answerHtml = isSkipped
                ? '<div class="qa-card-answer"><strong>Status:</strong> Skipped — Question was skipped and excluded from Answer Quality scoring.</div>'
                : '<div class="qa-card-answer"><strong>Your Answer:</strong> ' +
                  (r.transcript && r.transcript.trim() ? escapeHtml(r.transcript) : '<em style="color:var(--muted)">(No speech response recorded)</em>') +
                  '</div>';

            return '<div class="qa-card-item' + (isSkipped ? ' is-skipped' : '') + '">' +
                '<div class="qa-card-header">' +
                    '<span style="font-weight:700;font-size:13px;color:#7DD3FC">Question ' + (idx + 1) + '</span>' +
                    '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">' +
                        statusBadge + catBadge + diffBadge + metricsPill +
                    '</div>' +
                '</div>' +
                '<div class="qa-card-q">' + escapeHtml(r.question || '—') + '</div>' +
                answerHtml +
            '</div>';
        }).join('');
    }

    function renderReport(data, label) {
        var totalQ = data.total_questions != null ? data.total_questions : results.length;
        var answeredCount = data.answered_count != null
            ? data.answered_count
            : results.filter(function (r) { return !r.skipped; }).length;
        var skippedCount = data.skipped_count != null
            ? data.skipped_count
            : (totalQ - answeredCount);
        var completionRate = data.completion_rate != null
            ? data.completion_rate
            : (totalQ > 0 ? Math.round((answeredCount / totalQ) * 1000) / 10 : 0);
        var allSkipped = Boolean(data.all_skipped || answeredCount === 0);

        if (reportTitle) reportTitle.textContent = 'Final Report — ' + label;
        if (reportSub) {
            reportSub.textContent = answeredCount + ' of ' + totalQ + ' answered · ' +
                skippedCount + ' skipped · ' + completionRate + '% completion' +
                (data.summary ? ' · ' + data.summary : '');
        }

        // Update Evaluation Summary cards (Overall Score, Answer Quality, Completion Rate)
        var overallScore = allSkipped ? 0 : (data.overall_score != null ? data.overall_score : 0);
        var answerQuality = (!allSkipped && data.answer_quality_score != null)
            ? data.answer_quality_score
            : null;

        if (metricOverallScore) {
            metricOverallScore.textContent = overallScore + ' / 100';
        }
        if (metricOverallSub) {
            metricOverallSub.textContent = allSkipped
                ? '0 answered questions'
                : 'Quality (' + (answerQuality != null ? answerQuality : overallScore) + ') × ' + completionRate + '% completion';
        }
        if (metricAnswerQuality) {
            metricAnswerQuality.textContent = (allSkipped || answerQuality == null) ? 'N/A' : (answerQuality + ' / 100');
        }
        if (metricQualitySub) {
            metricQualitySub.textContent = allSkipped
                ? 'Not calculated (all skipped)'
                : 'Across ' + answeredCount + ' answered question' + (answeredCount !== 1 ? 's' : '');
        }
        if (metricCompletionRate) {
            metricCompletionRate.textContent = completionRate + '%';
        }
        if (metricCompletionSub) {
            metricCompletionSub.textContent = answeredCount + ' answered · ' + skippedCount + ' skipped';
        }

        // Handle all-skipped message vs speech metrics
        if (allSkipped) {
            if (allSkippedBanner) allSkippedBanner.style.display = 'flex';
            if (allSkippedMessage) {
                allSkippedMessage.textContent = data.summary ||
                    'All questions were skipped. An Answer Quality Score cannot be calculated without at least one answered question.';
            }
            if (reportSpeechMetrics) reportSpeechMetrics.style.display = 'none';
        } else {
            if (allSkippedBanner) allSkippedBanner.style.display = 'none';
            if (reportSpeechMetrics) reportSpeechMetrics.style.display = 'block';

            var conf = data.confidence || 0;
            var clarity = data.fluency || 0;

            // Update score circles (Overall Interview Score, Confidence, Clarity)
            var scoreEls = reportView ? reportView.querySelectorAll('[data-score]') : [];
            var vals = [overallScore, conf, clarity];
            var colors = ['purple', 'cyan', 'blue'];
            scoreEls.forEach(function (el, i) {
                el.innerHTML = makeScoreCircle(vals[i] || 0, el.dataset.label, colors[i] || 'purple', +el.dataset.size || 100);
            });

            // Update bar values (Communication, Structure, Technical depth)
            var barVals = [
                Math.max(0, Math.min(100, data.communication != null ? data.communication : 50)),
                Math.max(0, Math.min(100, data.structure != null ? data.structure : 50)),
                Math.max(0, Math.min(100, data.technical_depth != null ? data.technical_depth : 50))
            ];

            var bars = reportView ? reportView.querySelectorAll('.bar') : [];
            bars.forEach(function (bar, i) {
                var fill = bar.querySelector('.bar-fill');
                var span = bar.querySelector('.bar-label span:last-child');
                if (fill && barVals[i] !== undefined) fill.style.width = barVals[i] + '%';
                if (span && barVals[i] !== undefined) span.textContent = barVals[i] + '%';
            });
        }

        // Update Strengths side card
        var strengthsCard = reportView ? reportView.querySelector('.side-card.s ul') : null;
        if (strengthsCard) {
            if (data.strengths && data.strengths.length) {
                strengthsCard.innerHTML = data.strengths.map(function (s) {
                    return '<li>• ' + escapeHtml(s) + '</li>';
                }).join('');
            } else {
                strengthsCard.innerHTML = '<li class="muted">• No answered responses available to highlight strengths yet.</li>';
            }
        }

        // Update Weaknesses / Improve side card
        var weakCard = reportView ? reportView.querySelector('.side-card.w ul') : null;
        if (weakCard && data.weaknesses && data.weaknesses.length) {
            weakCard.innerHTML = data.weaknesses.map(function (w) {
                return '<li>• ' + escapeHtml(w) + '</li>';
            }).join('');
        }

        // Update Suggestions / Recommendations side card
        if (suggestionsSideCard) {
            var suggList = suggestionsSideCard.querySelector('ul');
            if (suggList && data.suggestions && data.suggestions.length) {
                suggestionsSideCard.style.display = 'block';
                suggList.innerHTML = data.suggestions.map(function (s) {
                    return '<li>• ' + escapeHtml(s) + '</li>';
                }).join('');
            } else {
                suggestionsSideCard.style.display = 'none';
            }
        }

        // Store snapshot for PDF download and enable Download button
        var interviewTypeLabel = data.interview_type || (activeMode === 'resume' ? 'Resume-Based Interview' : 'General Interview');
        var candidateName = data.candidate_name || ((activeMode === 'resume' && resumeGeneratedData && resumeGeneratedData.candidate_name) ? resumeGeneratedData.candidate_name : '');
        lastReportSnapshot = {
            report_id: data.report_id || '',
            completed_at: data.completed_at || '',
            interview_type: interviewTypeLabel,
            role: data.role || label,
            candidate_name: candidateName,
            all_skipped: allSkipped,
            total_questions: totalQ,
            answered_count: answeredCount,
            skipped_count: skippedCount,
            completion_rate: completionRate,
            answer_quality_score: answerQuality,
            overall_score: overallScore,
            confidence: allSkipped ? null : data.confidence,
            fluency: allSkipped ? null : data.fluency,
            pace: allSkipped ? null : data.pace,
            communication: allSkipped ? null : data.communication,
            structure: allSkipped ? null : data.structure,
            technical_depth: allSkipped ? null : data.technical_depth,
            strengths: data.strengths || [],
            weaknesses: data.weaknesses || [],
            suggestions: data.suggestions || [],
            summary: data.summary || '',
            answers: results.map(function (r) {
                var isSkipped = Boolean(r.skipped || r.status === 'skipped');
                var item = {
                    question: r.question || '',
                    category: r.category || '',
                    difficulty: r.difficulty || '',
                    status: isSkipped ? 'skipped' : 'answered',
                    skipped: isSkipped,
                    transcript: isSkipped ? '' : (r.transcript || ''),
                    duration: isSkipped ? 0 : (r.duration || 0),
                    word_count: isSkipped ? 0 : (r.word_count || 0)
                };
                if (!isSkipped && r.wpm != null) item.wpm = r.wpm;
                if (!isSkipped && r.filler_count != null) item.filler_count = r.filler_count;
                return item;
            })
        };
        if (downloadPdfBtn) downloadPdfBtn.disabled = false;
    }

    function setPdfDownloadStatus(message, kind) {
        if (!pdfDownloadStatus) return;
        if (!message) {
            pdfDownloadStatus.style.display = 'none';
            pdfDownloadStatus.className = 'pdf-download-status';
            pdfDownloadStatus.textContent = '';
            return;
        }
        pdfDownloadStatus.style.display = 'block';
        pdfDownloadStatus.className = 'pdf-download-status' + (kind ? ' ' + kind : '');
        pdfDownloadStatus.textContent = message;
    }

    if (downloadPdfBtn) {
        downloadPdfBtn.addEventListener('click', function () {
            if (!lastReportSnapshot) {
                setPdfDownloadStatus('Report data is not ready yet. Please wait for analysis to finish.', 'is-error');
                return;
            }

            downloadPdfBtn.disabled = true;
            if (downloadPdfLabel) downloadPdfLabel.textContent = 'Generating PDF Report…';
            setPdfDownloadStatus('⏳ Generating your PDF interview report…', '');

            fetch('/download-report-pdf', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(lastReportSnapshot)
            })
                .then(function (res) {
                    var contentType = (res.headers && res.headers.get && res.headers.get('content-type')) || '';
                    if (!res.ok || contentType.indexOf('application/pdf') === -1) {
                        return res.json().catch(function () {
                            return { error: 'Server returned an unexpected error (' + res.status + ').' };
                        }).then(function (errData) {
                            throw new Error((errData && errData.error) || 'Failed to generate PDF report.');
                        });
                    }
                    var disposition = (res.headers && res.headers.get && res.headers.get('content-disposition')) || '';
                    var match = /filename="?([^";]+)"?/i.exec(disposition);
                    var filename = (match && match[1]) ? match[1] : 'SpeakUpAI_Interview_Report.pdf';
                    return res.blob().then(function (blob) {
                        return { blob: blob, filename: filename };
                    });
                })
                .then(function (fileObj) {
                    var url = URL.createObjectURL(fileObj.blob);
                    var a = document.createElement('a');
                    a.href = url;
                    a.download = fileObj.filename;
                    a.style.display = 'none';
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
                    setPdfDownloadStatus('✅ Report downloaded (' + fileObj.filename + ')', 'is-success');
                })
                .catch(function (err) {
                    console.error('PDF download error:', err);
                    setPdfDownloadStatus('⚠️ ' + (err && err.message ? err.message : 'Unable to download PDF report. Please try again.'), 'is-error');
                })
                .finally(function () {
                    if (downloadPdfBtn) downloadPdfBtn.disabled = false;
                    if (downloadPdfLabel) downloadPdfLabel.textContent = 'Download Interview Report (PDF)';
                });
        });
    }

})(); // end interview page