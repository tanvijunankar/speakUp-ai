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
        'Technology','Education','Career','Personal','Social','Fun'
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
//   start-answer, stop-answer, answer-status (added to interview.html)
// Backend: POST /get-question?role=…  →  {question}
//          POST /upload               →  {transcript, score, feedback, …}
// ================================================================
(function () {
    var root = document.getElementById('interview-root');
    if (!root) return;

    // ---- Constants ----
    var QT = 15;           // seconds per question timer (matches 15s auto-skip)
    var MAX_QUESTIONS = 10;
    var RC = 2 * Math.PI * 56; // ring circumference (r=56 in SVG viewBox 128, dasharray=351.86)

    // ---- Element refs ----
    var fieldsList = root.querySelector('#fields-grid');
    var sessionView = root.querySelector('#session');
    var reportView = root.querySelector('#report');
    var qEl = root.querySelector('#q-text');
    var qMetaEl = root.querySelector('#q-meta');
    var qProgBar = root.querySelector('#q-prog > div');
    var bigNum = root.querySelector('#big-num');
    var bigRing = root.querySelector('#big-ring');
    var nextBtn = root.querySelector('#next-q');
    var exitBtn = root.querySelector('#exit-session');
    var runAgainBtn = root.querySelector('#run-again');
    var startAnsBtn = root.querySelector('#start-answer');
    var stopAnsBtn = root.querySelector('#stop-answer');
    var ansStatusEl = root.querySelector('#answer-status');
    var reportTitle = root.querySelector('#report-title');
    var reportSub = root.querySelector('#report-sub');

    // ---- State ----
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
    var mediaRecorder = null;
    var audioChunks = [];
    var recStartTime = null;
    var currentQuestion = '';

    // ---- Populate field cards ----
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

    // ---- Field card click → start session ----
    if (fieldsList) {
        fieldsList.addEventListener('click', function (e) {
            var btn = e.target.closest('[data-field]');
            if (!btn) return;
            currentRole = btn.dataset.field;
            currentIndex = 0;
            results = [];
            answered = false;
            interviewStarted = true;

            fieldsList.style.display = 'none';
            if (reportView) reportView.style.display = 'none';
            if (sessionView) sessionView.style.display = 'block';

            var fieldInfo = FIELDS.find(function (f) { return f.key === currentRole; });
            var label = fieldInfo ? fieldInfo.label : currentRole;
            if (qMetaEl) qMetaEl.textContent = label + ' — Starting…';

            resetAnswerUI();
            fetchAndShowQuestion();
            // ring + auto-skip start in speakQuestion's utt.onend, after TTS finishes
        });
    }

    // ---- Exit session ----
    if (exitBtn) {
        exitBtn.addEventListener('click', function () {
            stopAll();
            if (sessionView) sessionView.style.display = 'none';
            if (reportView) reportView.style.display = 'none';
            if (fieldsList) fieldsList.style.display = 'grid';
        });
    }

    // ---- Next question button ----
    if (nextBtn) {
        nextBtn.addEventListener('click', function () {
            if (!answered) {
                // Edge case: user clicks next after auto-skip already moved them
                return;
            }
            clearTimeout(autoSkipTimer);
            answered = false;
            currentIndex++;
            if (currentIndex < MAX_QUESTIONS) {
                resetAnswerUI();
                fetchAndShowQuestion();
            } else {
                showFinalReport();
            }
        });
    }

    // ---- Run again ----
    if (runAgainBtn) {
        runAgainBtn.addEventListener('click', function () {
            if (reportView) reportView.style.display = 'none';
            if (fieldsList) fieldsList.style.display = 'grid';
        });
    }

    // ---- Start recording answer ----
    if (startAnsBtn) {
        startAnsBtn.addEventListener('click', function () {
            if (!interviewStarted) { alert('Please select a field to start the interview.'); return; }
            if (mediaRecorder && mediaRecorder.state === 'recording') return;

            // User responded within 15s — cancel auto-skip and freeze the ring
            clearTimeout(autoSkipTimer);
            clearInterval(tickTimer);
            clearDelayTracking();
            if (ansStatusEl) ansStatusEl.textContent = '🎙️ Press Stop when you finish your answer.';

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

                    if (ansStatusEl) ansStatusEl.textContent = '⏳ Processing…';

                    fetch('/upload', { method: 'POST', body: fd })
                        .then(function (res) { return res.json(); })
                        .then(function (data) {
                            var finalScore = Math.max((data.score || 0) - delayPenalty, 0);
                            results.push({ score: finalScore, feedback: data.feedback || '', question: currentQuestion });
                            answered = true;
                            delayPenalty = 0;
                            if (nextBtn) nextBtn.disabled = false;
                            if (ansStatusEl) ansStatusEl.textContent = '✅ Answer recorded (score: ' + finalScore + '/10)';
                            if (startAnsBtn) { startAnsBtn.disabled = true; startAnsBtn.style.opacity = '0.4'; }
                        })
                        .catch(function (err) {
                            if (ansStatusEl) ansStatusEl.textContent = '❌ Upload failed: ' + err.message;
                        });

                    stream.getTracks().forEach(function (t) { t.stop(); });
                    if (stopAnsBtn) stopAnsBtn.style.display = 'none';
                    if (startAnsBtn) startAnsBtn.style.display = 'inline-flex';
                };

                mediaRecorder.start();
                if (startAnsBtn) startAnsBtn.style.display = 'none';
                if (stopAnsBtn) stopAnsBtn.style.display = 'inline-flex';
                if (ansStatusEl) ansStatusEl.textContent = '🎙️ Recording…';

            }).catch(function () { alert('Microphone access denied'); });
        });
    }

    // ---- Stop recording answer ----
    if (stopAnsBtn) {
        stopAnsBtn.addEventListener('click', function () {
            clearTimeout(autoSkipTimer);
            if (!mediaRecorder || mediaRecorder.state !== 'recording') { alert('No active recording'); return; }
            mediaRecorder.stop();
            if (ansStatusEl) ansStatusEl.textContent = '⏳ Processing…';
        });
    }

    // ---- Helpers ----

    function fetchAndShowQuestion() {
        var fd = new FormData();
        fd.append('role', currentRole);
        // Signal backend to reset asked list and return fixed first question
        if (currentIndex === 0) fd.append('first', 'true');
        fetch('/get-question', { method: 'POST', body: fd })
            .then(function (res) { return res.json(); })
            .then(function (data) {
                currentQuestion = data.question || '—';
                if (qEl) qEl.textContent = currentQuestion;

                var fieldInfo = FIELDS.find(function (f) { return f.key === currentRole; });
                var label = fieldInfo ? fieldInfo.label : currentRole;
                if (qMetaEl) qMetaEl.textContent = label + ' · Question ' + (currentIndex + 1) + ' / ' + MAX_QUESTIONS;
                if (qProgBar) qProgBar.style.width = (currentIndex / MAX_QUESTIONS * 100) + '%';

                // TTS fires concurrently (fire-and-forget)
                speakQuestion(currentQuestion);

                // Start countdown + auto-skip IMMEDIATELY — not dependent on TTS onend
                if (ansStatusEl) ansStatusEl.textContent = '🔊 Listening… press Start Answer within 15s';
                startTick();
                startAutoSkip();
            })
            .catch(function (err) {
                if (qEl) qEl.textContent = 'Error loading question';
                console.error('get-question error:', err);
            });
    }

    function speakQuestion(text) {
        // Fire-and-forget: TTS plays in background, timer is independent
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
            if (timeLeft <= 0) { timeLeft = 0; updateRing(); clearInterval(tickTimer); return; }
            updateRing();
        }, 1000);
    }

    function updateRing() {
        if (bigNum) bigNum.textContent = String(timeLeft).padStart(2, '0');
        if (bigRing) bigRing.setAttribute('stroke-dashoffset', String(RC * (1 - timeLeft / QT)));
    }

    function startDelayTracking() {
        // kept for compatibility — penalty no longer shown as alert
        clearDelayTracking();
        delayPenalty = 0;
        penaltyTimer = setTimeout(function () {
            delayPenalty = 2; // silently deduct, no alert
        }, 8000);
    }

    function clearDelayTracking() {
        clearTimeout(warningTimer);
        clearTimeout(penaltyTimer);
    }

    function startAutoSkip() {
        clearTimeout(autoSkipTimer);
        autoSkipTimer = setTimeout(function () {
            if (interviewStarted && !answered &&
                (!mediaRecorder || mediaRecorder.state !== 'recording')) {
                // Show non-intrusive message instead of alert
                if (ansStatusEl) ansStatusEl.textContent = '⏭ No answer detected — moving to next question…';
                results.push({ score: 0, feedback: 'No response', question: currentQuestion });
                setTimeout(function () {
                    currentIndex++;
                    if (currentIndex < MAX_QUESTIONS) {
                        resetAnswerUI();
                        fetchAndShowQuestion();
                    } else {
                        showFinalReport();
                    }
                }, 1500); // brief pause so user reads the message
            }
        }, 15000);
    }

    function resetAnswerUI() {
        answered = false;
        if (nextBtn) nextBtn.disabled = true;
        if (startAnsBtn) { startAnsBtn.disabled = false; startAnsBtn.style.opacity = '1'; startAnsBtn.style.display = 'inline-flex'; }
        if (stopAnsBtn) stopAnsBtn.style.display = 'none';
        if (ansStatusEl) ansStatusEl.textContent = '';
    }

    function stopAll() {
        clearInterval(tickTimer);
        clearTimeout(autoSkipTimer);
        clearDelayTracking();
        if (window.speechSynthesis) speechSynthesis.cancel();
        if (mediaRecorder && mediaRecorder.state === 'recording') mediaRecorder.stop();
        interviewStarted = false;
    }

    function showFinalReport() {
        stopAll();
        if (sessionView) sessionView.style.display = 'none';
        if (reportView) reportView.style.display = 'grid';

        var total = 0;
        results.forEach(function (r) { total += r.score; });
        var avg = results.length ? total / results.length : 0;

        // Real scores from backend (scale 0-10 → 0-100)
        var overall = Math.round(avg * 10);
        var conf = Math.min(100, overall + Math.floor(Math.random() * 10) - 5);
        var clarity = Math.min(100, overall + Math.floor(Math.random() * 10) - 5);
        conf = Math.max(0, conf);
        clarity = Math.max(0, clarity);

        var fieldInfo = FIELDS.find(function (f) { return f.key === currentRole; });
        var label = fieldInfo ? fieldInfo.label : currentRole;
        if (reportTitle) reportTitle.textContent = 'Final Report — ' + label;
        if (reportSub) reportSub.textContent = 'Across ' + results.length + ' question' + (results.length !== 1 ? 's' : '');

        // Update score circles in report
        var scoreEls = reportView ? reportView.querySelectorAll('[data-score]') : [];
        var vals = [overall, conf, clarity];
        var colors = ['purple', 'cyan', 'blue'];
        scoreEls.forEach(function (el, i) {
            el.innerHTML = makeScoreCircle(vals[i] || 0, el.dataset.label, colors[i] || 'purple', +el.dataset.size || 100);
        });

        // Update bar values (Communication, Structure, Technical depth)
        var barVals = [
            Math.min(100, Math.round(avg * 10 + 4)),
            Math.min(100, Math.round(avg * 10 - 2)),
            Math.min(100, Math.round(avg * 10 + 1))
        ].map(function (v) { return Math.max(0, v); });

        var bars = reportView ? reportView.querySelectorAll('.bar') : [];
        bars.forEach(function (bar, i) {
            var fill = bar.querySelector('.bar-fill');
            var span = bar.querySelector('.bar-label span:last-child');
            if (fill && barVals[i] !== undefined) fill.style.width = barVals[i] + '%';
            if (span && barVals[i] !== undefined) span.textContent = barVals[i] + '%';
        });
    }

})(); // end interview page