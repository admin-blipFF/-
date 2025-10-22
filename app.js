// Configuration - Replace with your Google Apps Script Web App URL
const API_URL = 'https://script.google.com/macros/s/AKfycbxjG216z7mdTRD3d3eWqaVRgXRyHwdf8wrTQtpdNRf-zp8PPOKkwjuTKRB2VQOQ7c6X/exec';

// State management
let currentUser = null;
let currentCompetition = null;
let competitions = [];

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    // Check if user is already logged in
    const savedUser = localStorage.getItem('hosterId');
    if (savedUser) {
        currentUser = savedUser;
        showDashboard();
    }
});

// Show/Hide loading overlay
function showLoading(show = true) {
    document.getElementById('loadingOverlay').classList.toggle('hidden', !show);
}

// Show toast notification
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// API call wrapper
async function apiCall(action, data = {}) {
    try {
        showLoading(true);
        
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                action: action,
                data: data
            })
        });
        
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        
        const result = await response.json();
        showLoading(false);
        
        if (result.error) {
            throw new Error(result.error);
        }
        
        return result;
    } catch (error) {
        showLoading(false);
        showToast('操作失敗: ' + error.message, 'error');
        throw error;
    }
}

// Login
async function login() {
    const hosterId = document.getElementById('hosterId').value.trim();
    
    if (!hosterId) {
        showToast('請輸入主辦方 ID', 'error');
        return;
    }
    
    currentUser = hosterId;
    localStorage.setItem('hosterId', hosterId);
    
    showToast('登入成功！', 'success');
    showDashboard();
}

// Show dashboard
async function showDashboard() {
    hideAllSections();
    document.getElementById('dashboardSection').classList.remove('hidden');
    
    // Load competitions
    await loadCompetitions();
}

// Load competitions
async function loadCompetitions() {
    try {
        const result = await apiCall('getCompetitions', { hosterId: currentUser });
        competitions = result.competitions || [];
        renderCompetitions();
    } catch (error) {
        console.error('Failed to load competitions:', error);
        // Show empty state
        renderCompetitions();
    }
}

// Render competitions list
function renderCompetitions() {
    const listElement = document.getElementById('competitionList');
    
    if (competitions.length === 0) {
        listElement.innerHTML = `
            <div class="card" style="text-align: center; padding: 60px 20px;">
                <h3 style="color: var(--text-secondary); margin-bottom: 16px;">尚未建立任何比賽</h3>
                <p style="color: var(--text-secondary); margin-bottom: 24px;">點擊上方按鈕開始建立您的第一個比賽</p>
            </div>
        `;
        return;
    }
    
    listElement.innerHTML = competitions.map(comp => {
        const typeLabels = {
            'group': '小組賽',
            'knockout': '淘汰賽',
            'group-knockout': '小組晉級賽',
            'custom': '自定義'
        };
        
        return `
            <div class="competition-card" onclick="viewCompetition('${comp.id}')">
                <h3>${comp.name}</h3>
                <span class="type-badge">${typeLabels[comp.type] || comp.type}</span>
                <div class="meta">
                    <span>📅 ${comp.created || '2024-10-22'}</span>
                    <span>👥 ${comp.participants ? comp.participants.length : 0} 隊</span>
                </div>
            </div>
        `;
    }).join('');
}

// Show create competition form
function showCreateCompetition() {
    hideAllSections();
    document.getElementById('createSection').classList.remove('hidden');
    
    // Reset form
    document.getElementById('compName').value = '';
    document.getElementById('compType').value = '';
    document.getElementById('participants').value = '';
    document.getElementById('numGroups').value = '';
    document.getElementById('customRules').value = '';
    handleCompTypeChange();
}

// Handle competition type change
function handleCompTypeChange() {
    const type = document.getElementById('compType').value;
    
    // Hide all config sections
    document.getElementById('groupConfig').classList.add('hidden');
    document.getElementById('knockoutConfig').classList.add('hidden');
    document.getElementById('customConfig').classList.add('hidden');
    
    // Show relevant config
    if (type === 'group' || type === 'group-knockout') {
        document.getElementById('groupConfig').classList.remove('hidden');
    }
    if (type === 'knockout' || type === 'group-knockout') {
        document.getElementById('knockoutConfig').classList.remove('hidden');
    }
    if (type === 'custom') {
        document.getElementById('customConfig').classList.remove('hidden');
    }
}

// Create competition
async function createCompetition() {
    const name = document.getElementById('compName').value.trim();
    const type = document.getElementById('compType').value;
    const participantsText = document.getElementById('participants').value.trim();
    
    if (!name || !type || !participantsText) {
        showToast('請填寫所有必填欄位', 'error');
        return;
    }
    
    const participants = participantsText.split('\n').map(p => p.trim()).filter(p => p);
    
    if (participants.length < 2) {
        showToast('至少需要 2 個參賽隊伍', 'error');
        return;
    }
    
    const competitionData = {
        id: 'comp_' + Date.now(),
        hosterId: currentUser,
        name: name,
        type: type,
        participants: participants,
        created: new Date().toISOString().split('T')[0],
        matches: [],
        standings: []
    };
    
    // Add type-specific config
    if (type === 'group' || type === 'group-knockout') {
        const numGroups = parseInt(document.getElementById('numGroups').value);
        if (!numGroups || numGroups < 1) {
            showToast('請輸入有效的小組數量', 'error');
            return;
        }
        competitionData.numGroups = numGroups;
        competitionData.groups = createGroups(participants, numGroups);
    }
    
    if (type === 'knockout' || type === 'group-knockout') {
        competitionData.knockoutRounds = document.getElementById('knockoutRounds').value;
    }
    
    if (type === 'custom') {
        const customRules = document.getElementById('customRules').value.trim();
        if (!customRules) {
            showToast('請描述自定義規則', 'error');
            return;
        }
        competitionData.customRules = customRules;
    }
    
    // Generate matches based on type
    competitionData.matches = generateMatches(competitionData);
    
    try {
        await apiCall('createCompetition', competitionData);
        showToast('比賽建立成功！', 'success');
        showDashboard();
    } catch (error) {
        console.error('Failed to create competition:', error);
    }
}

// Create groups for group stage
function createGroups(participants, numGroups) {
    const groups = Array.from({ length: numGroups }, () => []);
    const shuffled = [...participants].sort(() => Math.random() - 0.5);
    
    shuffled.forEach((participant, index) => {
        groups[index % numGroups].push(participant);
    });
    
    return groups.map((group, index) => ({
        name: String.fromCharCode(65 + index), // A, B, C, etc.
        teams: group
    }));
}

// Generate matches based on competition type
function generateMatches(competition) {
    const matches = [];
    
    if (competition.type === 'group' || competition.type === 'group-knockout') {
        // Generate round-robin matches for each group
        competition.groups.forEach(group => {
            const teams = group.teams;
            for (let i = 0; i < teams.length; i++) {
                for (let j = i + 1; j < teams.length; j++) {
                    matches.push({
                        id: 'match_' + Date.now() + '_' + matches.length,
                        group: group.name,
                        team1: teams[i],
                        team2: teams[j],
                        score1: null,
                        score2: null,
                        status: 'pending'
                    });
                }
            }
        });
    }
    
    if (competition.type === 'knockout') {
        // Generate knockout bracket
        const teams = [...competition.participants];
        let round = 1;
        for (let i = 0; i < teams.length; i += 2) {
            if (i + 1 < teams.length) {
                matches.push({
                    id: 'match_' + Date.now() + '_' + matches.length,
                    round: round,
                    team1: teams[i],
                    team2: teams[i + 1],
                    score1: null,
                    score2: null,
                    status: 'pending'
                });
            }
        }
    }
    
    return matches;
}

// View competition details
async function viewCompetition(compId) {
    try {
        const result = await apiCall('getCompetition', { competitionId: compId });
        currentCompetition = result.competition;
        
        hideAllSections();
        document.getElementById('detailSection').classList.remove('hidden');
        document.getElementById('detailTitle').textContent = currentCompetition.name;
        
        // Show matches tab by default
        showTab('matches');
    } catch (error) {
        console.error('Failed to load competition:', error);
    }
}

// Show tab
function showTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    
    // Hide all tab contents
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.add('hidden');
    });
    
    // Show selected tab
    document.getElementById(tabName + 'Tab').classList.remove('hidden');
    
    // Load tab content
    if (tabName === 'matches') {
        renderMatches();
    } else if (tabName === 'standings') {
        renderStandings();
    } else if (tabName === 'bracket') {
        renderBracket();
    }
}

// Render matches
function renderMatches() {
    const container = document.getElementById('matchesList');
    
    if (!currentCompetition.matches || currentCompetition.matches.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">尚未生成比賽場次</p>';
        return;
    }
    
    container.innerHTML = currentCompetition.matches.map(match => `
        <div class="match-item">
            <div class="match-teams">
                ${match.group ? `<span style="color: var(--text-secondary);">組 ${match.group}</span>` : ''}
                <span class="team-name">${match.team1}</span>
                <span class="match-vs">VS</span>
                <span class="team-name">${match.team2}</span>
            </div>
            <div class="match-score">
                <input type="number" class="score-input" id="score1_${match.id}" 
                       value="${match.score1 !== null ? match.score1 : ''}" 
                       placeholder="-" min="0">
                <span>:</span>
                <input type="number" class="score-input" id="score2_${match.id}" 
                       value="${match.score2 !== null ? match.score2 : ''}" 
                       placeholder="-" min="0">
                <button class="btn btn-success" onclick="updateMatchScore('${match.id}')">保存</button>
            </div>
        </div>
    `).join('');
}

// Update match score
async function updateMatchScore(matchId) {
    const score1 = document.getElementById(`score1_${matchId}`).value;
    const score2 = document.getElementById(`score2_${matchId}`).value;
    
    if (score1 === '' || score2 === '') {
        showToast('請輸入兩隊的分數', 'error');
        return;
    }
    
    try {
        await apiCall('updateMatch', {
            competitionId: currentCompetition.id,
            matchId: matchId,
            score1: parseInt(score1),
            score2: parseInt(score2)
        });
        
        showToast('比分已更新', 'success');
        
        // Reload competition data
        await viewCompetition(currentCompetition.id);
    } catch (error) {
        console.error('Failed to update match:', error);
    }
}

// Render standings
function renderStandings() {
    const container = document.getElementById('standingsTable');
    
    if (!currentCompetition) {
        return;
    }
    
    // Calculate standings
    const standings = calculateStandings(currentCompetition);
    
    if (standings.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">尚無積分數據</p>';
        return;
    }
    
    container.innerHTML = `
        <table class="standings-table">
            <thead>
                <tr>
                    <th>排名</th>
                    <th>隊伍</th>
                    <th>場次</th>
                    <th>勝</th>
                    <th>和</th>
                    <th>負</th>
                    <th>積分</th>
                </tr>
            </thead>
            <tbody>
                ${standings.map((team, index) => {
                    let rankClass = '';
                    if (index === 0) rankClass = 'gold';
                    else if (index === 1) rankClass = 'silver';
                    else if (index === 2) rankClass = 'bronze';
                    
                    return `
                        <tr>
                            <td><span class="rank-badge ${rankClass}">${index + 1}</span></td>
                            <td><strong>${team.name}</strong></td>
                            <td>${team.played}</td>
                            <td>${team.won}</td>
                            <td>${team.drawn}</td>
                            <td>${team.lost}</td>
                            <td><strong>${team.points}</strong></td>
                        </tr>
                    `;
                }).join('')}
            </tbody>
        </table>
    `;
}

// Calculate standings from matches
function calculateStandings(competition) {
    const standings = {};
    
    // Initialize standings for all participants
    competition.participants.forEach(participant => {
        standings[participant] = {
            name: participant,
            played: 0,
            won: 0,
            drawn: 0,
            lost: 0,
            points: 0
        };
    });
    
    // Process completed matches
    competition.matches.forEach(match => {
        if (match.score1 !== null && match.score2 !== null) {
            standings[match.team1].played++;
            standings[match.team2].played++;
            
            if (match.score1 > match.score2) {
                standings[match.team1].won++;
                standings[match.team1].points += 3;
                standings[match.team2].lost++;
            } else if (match.score1 < match.score2) {
                standings[match.team2].won++;
                standings[match.team2].points += 3;
                standings[match.team1].lost++;
            } else {
                standings[match.team1].drawn++;
                standings[match.team2].drawn++;
                standings[match.team1].points += 1;
                standings[match.team2].points += 1;
            }
        }
    });
    
    // Sort by points, then by wins
    return Object.values(standings)
        .sort((a, b) => {
            if (b.points !== a.points) return b.points - a.points;
            if (b.won !== a.won) return b.won - a.won;
            return b.played - a.played;
        });
}

// Render bracket
function renderBracket() {
    const container = document.getElementById('bracketView');
    
    if (currentCompetition.type !== 'knockout' && currentCompetition.type !== 'group-knockout') {
        container.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">此比賽類型不適用賽程表</p>';
        return;
    }
    
    container.innerHTML = '<div class="bracket-view"><p style="color: var(--text-secondary);">賽程表功能開發中...</p></div>';
}

// Back to dashboard
function backToDashboard() {
    currentCompetition = null;
    showDashboard();
}

// Hide all sections
function hideAllSections() {
    document.querySelectorAll('.section').forEach(section => {
        section.classList.add('hidden');
    });
}
