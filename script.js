//===========================================
// AI INTERVIEW QUESTION GENERATOR - MAIN SCRIPT (CLIENT-SIDE)
//===========================================

// State Management
let currentQuestions = [];
let currentJobRole = '';
let currentTopic = '';
let currentDifficulty = 'Intermediate';

// Database Questions Ported
const QUESTIONS = {
    "Python Developer": {
        "Machine Learning": {
            "Beginner": [
                "What is supervised vs unsupervised learning?",
                "What is a confusion matrix?",
                "What is feature scaling?",
                "What is cross-validation?",
                "What is overfitting and how do you prevent it?",
                "Explain the difference between classification and regression.",
                "What is a decision tree?",
                "What is the k-nearest neighbors algorithm?",
                "What are hyperparameters?",
                "What is the purpose of a train-test split?"
            ],
            "Intermediate": [
                "Explain the Random Forest algorithm in detail.",
                "What is gradient descent and how does it work?",
                "Explain the role of activation functions in neural networks.",
                "What is L1 and L2 regularization?",
                "Explain ensemble learning and give examples.",
                "How does Support Vector Machine (SVM) work?",
                "What is Principal Component Analysis (PCA)?",
                "Explain the bias-variance tradeoff.",
                "How do you handle imbalanced datasets?",
                "What are the differences between bagging and boosting?"
            ],
            "Advanced": [
                "Explain the math behind backpropagation.",
                "What are transformers and why are they revolutionary?",
                "Explain the self-attention mechanism in detail.",
                "How does BERT differ from traditional NLP models?",
                "Explain the architecture and training of GANs.",
                "How vanishing gradient problem occurs and how to solve it?",
                "Detail the architecture of LSTMs/GRUs.",
                "How do you deploy machine learning models at scale?",
                "Explain reinforcement learning concepts (Q-learning, policy gradients).",
                "How do you optimize deep learning model inference?"
            ]
        }
    }
};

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
    console.log('Frontend initialized in Client-Side Only Mode');
});

// UI Helpers
function setJobRole(role) { document.getElementById('jobRole').value = role; }
function setTopic(topic) { document.getElementById('topic').value = topic; }

function setDifficulty(level) {
    currentDifficulty = level;
    document.querySelectorAll('.difficulty-btn').forEach(btn => btn.classList.remove('active'));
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

// Stats using localStorage
function loadStats() {
    const history = JSON.parse(localStorage.getItem('aiQuestionsHistory') || '[]');
    document.getElementById('statGenerated').textContent = history.length;
}

// Generate Questions Native Logic
async function generateQuestions() {
    const jobRole = document.getElementById('jobRole').value.trim();
    const topic = document.getElementById('topic').value.trim();
    const count = parseInt(document.getElementById('questionCount').value);
    
    if (!jobRole || !topic) {
        showNotification('Please enter both job role and topic', 'error');
        return;
    }
    
    document.getElementById('loadingOverlay').style.display = 'flex';
    document.getElementById('generateBtn').disabled = true;
    
    setTimeout(() => {
        let questions = [];
        if (QUESTIONS[jobRole] && QUESTIONS[jobRole][topic] && QUESTIONS[jobRole][topic][currentDifficulty]) {
            questions = [...QUESTIONS[jobRole][topic][currentDifficulty]];
        } else {
            questions = [
                `What is ${topic}?`,
                `Explain the core concepts of ${topic}.`,
                `How would you implement ${topic} in a real-world scenario?`,
                `What are the best practices for ${topic}?`,
                `What are common challenges in ${topic}?`,
                `How does ${topic} compare to alternative approaches?`,
                `Describe a time you solved a complex problem using ${topic}.`,
                `How do you ensure quality and performance when working with ${topic}?`,
                `What tools or libraries do you prefer for ${topic}?`,
                `How do you stay updated with changes in ${topic}?`,
                `Explain a recent trend in ${topic}.`,
                `How do you optimize performance in ${topic}?`
            ];
        }
        
        // Shuffle & Pick
        questions.sort(() => 0.5 - Math.random());
        const selected = questions.slice(0, Math.min(count, questions.length));
        
        currentQuestions = selected;
        currentJobRole = jobRole;
        currentTopic = topic;
        
        // Save to History (LocalStorage)
        const history = JSON.parse(localStorage.getItem('aiQuestionsHistory') || '[]');
        history.unshift({
            id: Date.now(),
            job_role: jobRole,
            topic: topic,
            difficulty: currentDifficulty,
            questions: selected,
            created_at: new Date().toISOString()
        });
        localStorage.setItem('aiQuestionsHistory', JSON.stringify(history.slice(0, 50)));

        displayQuestions(selected);
        enableActionButtons(true);
        showNotification(`Generated ${selected.length} questions!`, 'success');
        loadStats();
        
        document.getElementById('loadingOverlay').style.display = 'none';
        document.getElementById('generateBtn').disabled = false;
    }, 800); // simulate API delay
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

function downloadPDF() {
    if (currentQuestions.length === 0) return;
    
    try {
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF();
        
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(16);
        pdf.text(`${currentJobRole} - ${currentTopic} (${currentDifficulty})`, 105, 20, null, null, "center");
        
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(12);
        
        let yInfo = 40;
        currentQuestions.forEach((q, i) => {
            const splitText = pdf.splitTextToSize(`${i + 1}. ${q}`, 180);
            
            // Check if page limit reached
            if (yInfo + (splitText.length * 7) > 280) {
                pdf.addPage();
                yInfo = 20;
            }
            
            pdf.text(splitText, 15, yInfo);
            yInfo += (splitText.length * 7) + 5;
        });
        
        pdf.save(`interview-questions-${Date.now()}.pdf`);
        showNotification('PDF downloaded!', 'success');
    } catch (error) {
        showNotification('Error creating PDF. Please ensure jsPDF loaded correctly.', 'error');
    }
}

function getExplanation(question) {
    document.getElementById('explanationContent').innerHTML = `
        <p><strong>Question:</strong> ${escapeHtml(question)}</p>
        <p><em>Note: Connecting to an external AI API requires backend integration. As a static site, explanations are limited.</em></p>
        <p>Typically, a good answer for this would explain the core concepts clearly with an example, highlight pros and cons, and discuss real-world applications or edge cases.</p>
    `;
    document.getElementById('explanationModal').style.display = 'block';
}

function closeExplanation() {
    document.getElementById('explanationModal').style.display = 'none';
}

function viewHistory() {
    const historyData = JSON.parse(localStorage.getItem('aiQuestionsHistory') || '[]');
    displayHistory(historyData);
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

function clearHistory() {
    if (!confirm('Are you sure you want to clear all history?')) return;
    localStorage.removeItem('aiQuestionsHistory');
    showNotification('History cleared', 'success');
    document.getElementById('historyContainer').innerHTML = '<p class="empty-state">No history available</p>';
    loadStats();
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
    
    if (transcript.includes('machine learning') || transcript.includes('ml')) setTopic('Machine Learning');
    else if (transcript.includes('oop') || transcript.includes('object')) setTopic('OOP');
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
