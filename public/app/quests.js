/* ═══════════════════════════════════════════════════════════════
   quests.js — Apex Daily Missions & Rewards System
   v1.0 Sovereign Engagement Engine
═══════════════════════════════════════════════════════════════ */
'use strict';

const QUESTS_STORAGE_KEY = 'rgb_daily_quests';
const STREAK_STORAGE_KEY = 'rgb_login_streak';

let DAILY_MISSIONS = [
    { id: 'analyze_lab', title: 'Deep Analysis', desc: 'Analizează 3 meciuri în LAB', goal: 3, reward: 250, type: 'count', key: 'lab_analyses' },
    { id: 'place_bet', title: 'Risk Taker', desc: 'Înregistrează 2 bilete noi', goal: 2, reward: 150, type: 'count', key: 'bets_placed' },
    { id: 'social_post', title: 'Influencer', desc: 'Postează un bilet în Social', goal: 1, reward: 100, type: 'count', key: 'social_posts' },
    { id: 'high_odds', title: 'Sniper Shot', desc: 'Câștigă un bilet cu cotă > 2.0', goal: 1, reward: 500, type: 'bool', key: 'win_high_odds' }
];

window.initQuests = function() {
    checkLoginStreak();
    checkDailyReset();
    renderQuestsUI();
};

function checkDailyReset() {
    const lastReset = localStorage.getItem('rgb_last_quest_reset');
    const today = new Date().toDateString();

    if (lastReset !== today) {
        const initialProgress = {};
        DAILY_MISSIONS.forEach(m => initialProgress[m.id] = 0);
        localStorage.setItem(QUESTS_STORAGE_KEY, JSON.stringify(initialProgress));
        localStorage.setItem('rgb_last_quest_reset', today);
        log("Daily Quests Reset for:", today);
    }
}

window.updateQuestProgress = function(questId, amount = 1) {
    let progress = JSON.parse(localStorage.getItem(QUESTS_STORAGE_KEY) || '{}');
    const mission = DAILY_MISSIONS.find(m => m.id === questId);

    if (!mission || progress[questId] >= mission.goal) return;

    progress[questId] = (progress[questId] || 0) + amount;
    localStorage.setItem(QUESTS_STORAGE_KEY, JSON.stringify(progress));

    if (progress[questId] >= mission.goal) {
        completeQuest(mission);
    }
    renderQuestsUI();
};

function completeQuest(mission) {
    if (typeof addXP === 'function') addXP(mission.reward);
    if (typeof showMsgToast === 'function') {
        showMsgToast(`MISSION COMPLETE: ${mission.title} (+${mission.reward} XP)`, 'success');
    }
}

function checkLoginStreak() {
    let streakData = JSON.parse(localStorage.getItem(STREAK_STORAGE_KEY) || '{"count": 0, "lastDate": ""}');
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();

    if (streakData.lastDate === today) return;

    if (streakData.lastDate === yesterday) {
        streakData.count++;
    } else {
        streakData.count = 1;
    }

    streakData.lastDate = today;
    localStorage.setItem(STREAK_STORAGE_KEY, JSON.stringify(streakData));

    // Reward for login
    if (typeof addXP === 'function') addXP(50 * streakData.count);
}

window.renderQuestsUI = function() {
    const container = document.getElementById('daily-quests-container');
    if (!container) return;

    const progress = JSON.parse(localStorage.getItem(QUESTS_STORAGE_KEY) || '{}');
    const streakData = JSON.parse(localStorage.getItem(STREAK_STORAGE_KEY) || '{"count": 0}');
    const ICONS = { analyze_lab: 'fa-flask', place_bet: 'fa-ticket', social_post: 'fa-share-nodes', high_odds: 'fa-bullseye' };
    const done = DAILY_MISSIONS.filter(m => (progress[m.id] || 0) >= m.goal).length;

    let html = `
        <div class="sec-title">🎯 DAILY MISSIONS <span class="mq-count">${done}/${DAILY_MISSIONS.length}</span></div>
        <div class="quests-list">
    `;

    DAILY_MISSIONS.forEach(m => {
        const p = Math.min(progress[m.id] || 0, m.goal);
        const frac = p / m.goal;
        const isDone = p >= m.goal;

        html += `
            <div class="quest-card ${isDone ? 'completed' : ''}">
                <div class="mq-hex"><i class="fa-solid ${ICONS[m.id] || 'fa-star'}"></i></div>
                <div class="quest-header">
                    <span class="quest-title">${m.title}</span>
                    <span class="quest-reward">+${m.reward} XP</span>
                </div>
                <div class="mq-desc">${m.desc}</div>
                <div class="mq-bar">
                    <div class="quest-progress-track">
                        <div class="quest-progress-fill" style="--p:${frac.toFixed(3)}"></div>
                    </div>
                    <span class="mq-num">${p}/${m.goal}</span>
                </div>
            </div>
        `;
    });

    html += `</div>`; // end quests-list

    // Login Streak: 7 orbe legate printr-o linie care se umple până la ziua curentă
    const cnt = Math.max(0, Math.min(7, streakData.count || 0));
    html += `
        <div class="sec-title mq-streak-title" style="margin-top:20px;">🔥 LOGIN STREAK: ${streakData.count} DAYS</div>
        <div class="streak-calendar" style="--s:${cnt > 1 ? ((cnt - 1) / 6).toFixed(3) : 0}">
    `;

    for (let i = 1; i <= 7; i++) {
        const isDayDone = i <= streakData.count;
        const isToday = i === streakData.count;
        html += `<div class="streak-day ${isDayDone ? 'active' : ''} ${isToday ? 'today' : ''}">${i}</div>`;
    }

    html += `</div>`;

    container.innerHTML = html;
    if (!window._mqShown) {
        window._mqShown = true;
        container.classList.add('mq-first');
        setTimeout(() => container.classList.remove('mq-first'), 1200);   // animația de intrare doar la prima afișare
    }
};

// RPG Level Up Screen
window.showRPGLevelUp = function(level) {
    const overlay = document.createElement('div');
    overlay.className = 'level-up-screen active';
    overlay.innerHTML = `
        <div class="lu-crown-wrap">
            <i class="fa-solid fa-crown lu-crown"></i>
        </div>
        <div class="lu-text-glitch" data-text="LEVEL UP!">LEVEL UP!</div>
        <div class="lu-new-rank">RANK REACHED: LEVEL ${level}</div>

        <button class="main-btn" onclick="this.parentElement.remove()" style="width:200px;">CONTINUE JOURNEY</button>
    `;
    document.body.appendChild(overlay);

    if (typeof confetti === 'function') {
        confetti({
            particleCount: 200,
            spread: 90,
            origin: { y: 0.6 },
            colors: ['#00c8ff', '#00ff88', '#ffcc00']
        });
    }

    if (window.Android && typeof Android.vibrate === 'function') Android.vibrate(500);
};
