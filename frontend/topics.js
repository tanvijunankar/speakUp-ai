export const topics = {
    "Technology": [
        "Impact of AI on jobs",
        "Will AI replace programmers?",
        "Future of automation",
        "Is coding still relevant?",
        "Ethics of artificial intelligence",
        "Can technology make humans lazy?",
        "Role of social media in modern life"
    ],

    "Education": [
        "Should attendance be mandatory?",
        "Online vs offline learning",
        "Is the current education system outdated?",
        "Role of exams in student life",
        "Should coding be taught in schools?",
        "Importance of practical learning",
        "Do grades define intelligence?"
    ],

    "Career & Work": [
        "Work from home vs office work",
        "Importance of internships",
        "Is job security more important than salary?",
        "Startup vs corporate job",
        "Role of networking in career growth",
        "Should passion be prioritized over money?",
        "Future of remote work"
    ],

    "Personal Development": [
        "Importance of communication skills",
        "How to overcome fear of public speaking",
        "Time management for students",
        "Role of discipline in success",
        "Is failure necessary for growth?",
        "Building confidence in daily life",
        "Habits of successful people"
    ],

    "Social Issues": [
        "Is social media harmful?",
        "Impact of technology on relationships",
        "Gender equality in modern society",
        "Role of youth in nation building",
        "Is privacy dead in digital age?",
        "Effects of peer pressure",
        "Mental health awareness"
    ],

    "Fun & Creative": [
        "If you could time travel, where would you go?",
        "Life without internet",
        "Would you rather be famous or rich?",
        "Describe your dream life",
        "One skill everyone should learn",
        "If you could change one thing in the world",
        "A world run by AI"
    ]
};

export function spinTheme(topics, themeEl, topicEl) {
    const themes = Object.keys(topics);
    let count = 0;

    let interval = setInterval(() => {
        const randomTheme = themes[Math.floor(Math.random() * themes.length)];
        themeEl.innerText = randomTheme;

        count++;
        if (count > 10) {
            clearInterval(interval);
            spinTopic(topics, randomTheme, topicEl);
        }
    }, 100);
}

export function spinTopic(topics, theme, topicEl) {
    let list = topics[theme];
    let count = 0;

    let interval = setInterval(() => {
        const randomTopic = list[Math.floor(Math.random() * list.length)];
        topicEl.innerText = randomTopic;

        count++;
        if (count > 10) {
            clearInterval(interval);
        }
    }, 100);
}