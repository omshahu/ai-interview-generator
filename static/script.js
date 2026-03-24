//===========================================
// AI INTERVIEW QUESTION GENERATOR - MAIN SCRIPT
//===========================================

// 🔴 CONNECT TO BACKEND (Relative path for unified app)
const API_BASE_URL = '';

// State Management
let currentQuestions = [];
let currentJobRole = '';
let currentTopic = '';
let currentDifficulty = 'Intermediate';

// Voice Recognition
let recognition = null;
if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';
}

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    setDifficulty('Intermediate');
    loadStats();
    console.log('Frontend initialized, connecting to:', API_BASE_URL);
});

// UI Helpers
function setJobRole(role) {
    document.getElementById('jobRole').value = role;
}

function setTopic(topic) {
    document.getElementById('topic').value = topic;
}

function setDifficulty(level) {
    currentDifficulty = level;
    
    document.querySelectorAll('.difficulty-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.getElementById(`difficulty${level}`).classList.add('active');
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 25px;
        background: ${type === 'success' ? '#4cc9f0' : type === 'error' ? '#f94144' : '#4361ee'};
        color: white;
        border-radius: 12px;
        font-weight: 500;
        z-index: 10000;
        animation: slideIn 0.3s ease;
        box-shadow: 0 10px 30px rgba(0,0,0,0.2);
        cursor: pointer;
    `;
    notification.innerHTML = `<i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'}"></i> ${message}`;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Stats
async function loadStats() {
    try {
        const response = await fetch(`${API_BASE_URL}/history`);
        const data = await response.json();
        if (data.success) {
            document.getElementById('statGenerated').textContent = data.history.length;
        }
    } catch (error) {
        console.log('Stats loading deferred');
    }
}

// Generate Questions
async function generateQuestions() {
    const jobRole = document.getElementById('jobRole').value.trim();
    const topic = document.getElementById('topic').value.trim();
    const count = parseInt(document.getElementById('questionCount').value);
    
    if (!jobRole || !topic) {
        showNotification('Please enter both job role and topic', 'error');
        return;
    }
    
    console.log('Generating questions for:', { jobRole, topic, currentDifficulty, count });
    
    document.getElementById('loadingOverlay').style.display = 'flex';
    document.getElementById('generateBtn').disabled = true;
    
    try {
        const response = await fetch(`${API_BASE_URL}/generate-questions`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({
                job_role: jobRole,
                topic: topic,
                difficulty: currentDifficulty,
                count: count
            })
        });
        
        console.log('Response status:', response.status);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        console.log('Response data:', data);
        
        if (data.success) {
            currentQuestions = data.questions;
            currentJobRole = jobRole;
            currentTopic = topic;
            
            displayQuestions(data.questions);
            enableActionButtons(true);
            showNotification(`Generated ${data.questions.length} questions!`, 'success');
            await loadStats();
        } else {
            showNotification(data.error || 'Failed to generate questions', 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showNotification(`Error: ${error.message}`, 'error');
    } finally {
        document.getElementById('loadingOverlay').style.display = 'none';
        document.getElementById('generateBtn').disabled = false;
    }
}

// Display Questions
function displayQuestions(questions) {
    const container = document.getElementById('questionsContainer');
    container.innerHTML = '';
    
    questions.forEach((question, index) => {
        const card = document.createElement('div');
        card.className = 'question-card';
        card.innerHTML = `
            <div style="display: flex; align-items: flex-start;">
                <span class="question-number">${index + 1}</span>
                <span class="question-text">${escapeHtml(question)}</span>
            </div>
            <div class="question-meta">
                <span class="difficulty-badge ${currentDifficulty.toLowerCase()}">${currentDifficulty}</span>
                <span><i class="fas fa-briefcase"></i> ${escapeHtml(currentJobRole)}</span>
                <span><i class="fas fa-code"></i> ${escapeHtml(currentTopic)}</span>
                <div style="margin-left: auto; display: flex; gap: 8px;">
                    <button class="action-icon" onclick="copyQuestion('${escapeHtml(question).replace(/'/g, "\\'")}')" title="Copy">
                        <i class="fas fa-copy"></i>
                    </button>
                    <button class="action-icon" onclick="getExplanation('${escapeHtml(question).replace(/'/g, "\\'")}')" title="Explain">
                        <i class="fas fa-robot"></i>
                    </button>
                </div>
            </div>
        `;
        container.appendChild(card);
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function enableActionButtons(enabled) {
    document.getElementById('copyAllBtn').disabled = !enabled;
    document.getElementById('downloadBtn').disabled = !enabled;
    const clearBtn = document.getElementById('clearBtn');
    if (clearBtn) clearBtn.disabled = !enabled;
}

function clearCurrentQuestions() {
    currentQuestions = [];
    document.getElementById('questionsContainer').innerHTML = `
        <div class="empty-state">
            <i class="fas fa-robot"></i>
            <h3>No Questions Generated</h3>
            <p>Click generate to start</p>
        </div>
    `;
    enableActionButtons(false);
    showNotification('Questions cleared', 'info');
}

function copyQuestion(question) {
    navigator.clipboard.writeText(question).then(() => {
        showNotification('Question copied!', 'success');
    }).catch(() => {
        showNotification('Failed to copy', 'error');
    });
}

function copyAllQuestions() {
    const text = currentQuestions.map((q, i) => `${i + 1}. ${q}`).join('\n\n');
    navigator.clipboard.writeText(text).then(() => {
        showNotification('All questions copied!', 'success');
    }).catch(() => {
        showNotification('Failed to copy', 'error');
    });
}

async function downloadPDF() {
    if (currentQuestions.length === 0) return;
    
    try {
        const response = await fetch(`${API_BASE_URL}/download-pdf`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                questions: currentQuestions,
                job_role: currentJobRole,
                topic: currentTopic,
                difficulty: currentDifficulty
            })
        });
        
        if (response.ok) {
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `interview-questions-${Date.now()}.pdf`;
            a.click();
            window.URL.revokeObjectURL(url);
            showNotification('PDF downloaded!', 'success');
        } else {
            showNotification('Failed to download PDF', 'error');
        }
    } catch (error) {
        showNotification('Error downloading PDF', 'error');
    }
}

async function getExplanation(question) {
    try {
        const response = await fetch(`${API_BASE_URL}/explain`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ question: question })
        });
        
        const data = await response.json();
        
        if (data.success) {
            document.getElementById('explanationContent').innerHTML = data.explanation;
            document.getElementById('explanationModal').style.display = 'block';
        } else {
            showNotification('Explanation not available', 'info');
        }
    } catch (error) {
        showNotification('Error getting explanation', 'error');
    }
}

function closeExplanation() {
    document.getElementById('explanationModal').style.display = 'none';
}

async function viewHistory() {
    try {
        const response = await fetch(`${API_BASE_URL}/history`);
        const data = await response.json();
        
        if (data.success) {
            displayHistory(data.history);
        } else {
            showNotification('Failed to load history', 'error');
        }
    } catch (error) {
        showNotification('Failed to load history', 'error');
    }
}

function displayHistory(historyData) {
    const container = document.getElementById('historyContainer');
    const section = document.getElementById('historySection');
    
    if (!historyData || historyData.length === 0) {
        container.innerHTML = '<p class="empty-state">No history available</p>';
    } else {
        container.innerHTML = historyData.map(item => {
            const questions = item.questions;
            return `
                <div class="history-item">
                    <div class="history-item-header">
                        <span class="history-item-title">${escapeHtml(item.job_role)} - ${escapeHtml(item.topic)}</span>
                        <span class="history-item-date">${new Date(item.created_at).toLocaleString()}</span>
                    </div>
                    <div class="history-item-details">
                        <span><i class="fas fa-signal"></i> ${item.difficulty}</span>
                        <span><i class="fas fa-question-circle"></i> ${questions ? questions.length : 0} questions</span>
                    </div>
                </div>
            `;
        }).join('');
    }
    
    section.style.display = 'block';
}

function hideHistory() {
    document.getElementById('historySection').style.display = 'none';
}

async function clearHistory() {
    if (!confirm('Are you sure you want to clear all history?')) return;
    try {
        const response = await fetch(`${API_BASE_URL}/clear-history`, { method: 'POST' });
        const data = await response.json();
        if (data.success) {
            showNotification('History cleared', 'success');
            document.getElementById('historyContainer').innerHTML = '<p class="empty-state">No history available</p>';
            loadStats();
        } else {
            showNotification('Failed to clear history', 'error');
        }
    } catch (error) {
        showNotification('Failed to clear history', 'error');
    }
}

function startVoiceInput() {
    if (!recognition) {
        alert('Voice recognition not supported in this browser. Try Chrome or Edge.');
        return;
    }
    
    const voiceBtn = document.getElementById('voiceBtn');
    const voiceStatus = document.getElementById('voiceStatus');
    
    voiceBtn.classList.add('listening');
    voiceStatus.textContent = 'Listening... Speak now!';
    
    recognition.start();
    
    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript.toLowerCase();
        voiceStatus.textContent = `You said: "${transcript}"`;
        parseVoiceInput(transcript);
    };
    
    recognition.onerror = () => {
        voiceStatus.textContent = 'Error listening. Please try again.';
        voiceBtn.classList.remove('listening');
    };
    
    recognition.onend = () => {
        voiceBtn.classList.remove('listening');
        setTimeout(() => voiceStatus.textContent = '', 3000);
    };
}

function parseVoiceInput(transcript) {
    if (transcript.includes('python')) setJobRole('Python Developer');
    else if (transcript.includes('data')) setJobRole('Data Scientist');
    else if (transcript.includes('full stack')) setJobRole('Full Stack Developer');
    
    if (transcript.includes('machine learning') || transcript.includes('ml'))
        setTopic('Machine Learning');
    else if (transcript.includes('oop') || transcript.includes('object'))
        setTopic('OOP');
    else if (transcript.includes('sql')) setTopic('SQL');
    else if (transcript.includes('system design')) setTopic('System Design');
    
    if (transcript.includes('beginner')) setDifficulty('Beginner');
    else if (transcript.includes('intermediate')) setDifficulty('Intermediate');
    else if (transcript.includes('advanced')) setDifficulty('Advanced');
    
    const jobRole = document.getElementById('jobRole').value;
    const topic = document.getElementById('topic').value;
    if (jobRole && topic) {
        setTimeout(generateQuestions, 1000);
    }
}

document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key === 'Enter') generateQuestions();
});

window.onclick = function(event) {
    const modal = document.getElementById('explanationModal');
    if (event.target == modal) {
        modal.style.display = 'none';
    }
}

const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(style);
