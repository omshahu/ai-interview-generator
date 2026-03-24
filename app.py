from flask import Flask, jsonify, request, send_file, render_template
from flask_cors import CORS
from io import BytesIO
from fpdf import FPDF
from datetime import datetime
import json
import sqlite3
import random

app = Flask(__name__)
CORS(app)

PORT = 5001

def init_db():
    conn = sqlite3.connect('questions.db')
    c = conn.cursor()
    c.execute('''
        CREATE TABLE IF NOT EXISTS history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            job_role TEXT,
            topic TEXT,
            difficulty TEXT,
            questions TEXT,
            created_at TEXT
        )
    ''')
    conn.commit()
    conn.close()

init_db()

# Question templates
QUESTIONS = {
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
}

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/health')
def health():
    return jsonify({"status": "healthy", "port": PORT})

@app.route('/test')
def test():
    return """
    <!DOCTYPE html>
    <html>
    <head>
        <title>Server Running</title>
        <style>
            body { font-family: Arial; background: linear-gradient(135deg, #667eea, #764ba2); color: white; text-align: center; padding: 50px; }
            .container { background: rgba(255,255,255,0.1); padding: 40px; border-radius: 20px; max-width: 600px; margin: 0 auto; }
            h1 { color: #4ade80; }
        </style>
    </head>
    <body>
        <div class="container">
            <h1>✅ SERVER IS RUNNING!</h1>
            <p>Port: 5001</p>
            <p>Status: Online</p>
            <hr>
            <p>Use the frontend HTML file to generate questions</p>
        </div>
    </body>
    </html>
    """

@app.route('/generate-questions', methods=['POST'])
def generate():
    try:
        data = request.get_json() or {}
        job_role = data.get('job_role', 'Python Developer')
        topic = data.get('topic', 'Machine Learning')
        difficulty = data.get('difficulty', 'Intermediate')
        count = int(data.get('count', 10))
        
        if job_role in QUESTIONS and topic in QUESTIONS[job_role]:
            if difficulty in QUESTIONS[job_role][topic]:
                questions = QUESTIONS[job_role][topic][difficulty].copy()
            else:
                questions = QUESTIONS[job_role][topic]['Intermediate'].copy()
        else:
            questions = [
                f"What is {topic}?",
                f"Explain the core concepts of {topic}.",
                f"How would you implement {topic} in a real-world scenario?",
                f"What are the best practices for {topic}?",
                f"What are common challenges in {topic}?",
                f"How does {topic} compare to alternative approaches?",
                f"Describe a time you solved a complex problem using {topic}.",
                f"How do you ensure quality and performance when working with {topic}?",
                f"What tools or libraries do you prefer for {topic}?",
                f"How do you stay updated with changes in {topic}?",
                f"Explain a recent trend in {topic}.",
                f"How do you optimize performance in {topic}?"
            ]
        
        random.shuffle(questions)
        selected = questions[:min(count, len(questions))]
        
        # Save to DB
        try:
            conn = sqlite3.connect('questions.db')
            c = conn.cursor()
            c.execute('''
                INSERT INTO history (job_role, topic, difficulty, questions, created_at)
                VALUES (?, ?, ?, ?, ?)
            ''', (job_role, topic, difficulty, json.dumps(selected), datetime.now().isoformat()))
            conn.commit()
            conn.close()
        except Exception as e:
            print("DB Save Error:", e)
        
        return jsonify({
            "success": True,
            "questions": selected,
            "count": len(selected),
            "job_role": job_role,
            "topic": topic,
            "difficulty": difficulty
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/history', methods=['GET'])
def get_history():
    try:
        conn = sqlite3.connect('questions.db')
        c = conn.cursor()
        c.execute('SELECT id, job_role, topic, difficulty, questions, created_at FROM history ORDER BY id DESC LIMIT 50')
        rows = c.fetchall()
        conn.close()
        
        history = []
        for r in rows:
            history.append({
                "id": r[0],
                "job_role": r[1],
                "topic": r[2],
                "difficulty": r[3],
                "questions": json.loads(r[4]),
                "created_at": r[5]
            })
        return jsonify({"success": True, "history": history})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/clear-history', methods=['POST'])
def clear_history():
    try:
        conn = sqlite3.connect('questions.db')
        c = conn.cursor()
        c.execute('DELETE FROM history')
        conn.commit()
        conn.close()
        return jsonify({"success": True})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/download-pdf', methods=['POST'])
def download_pdf():
    try:
        data = request.get_json() or {}
        questions = data.get('questions', [])
        job_role = data.get('job_role', 'Unknown Role')
        topic = data.get('topic', 'Unknown Topic')
        difficulty = data.get('difficulty', 'Unknown Difficulty')
        
        pdf = FPDF()
        pdf.add_page()
        pdf.set_font("Arial", size=16, style='B')
        pdf.cell(200, 10, txt=f"{job_role} - {topic} ({difficulty})", ln=True, align='C')
        pdf.ln(10)
        
        pdf.set_font("Arial", size=12)
        for i, q in enumerate(questions, 1):
            pdf.multi_cell(0, 10, txt=f"{i}. {q}")
            pdf.ln(5)
            
        pdf_bytes = pdf.output(dest='S').encode('latin-1')
        
        return send_file(
            BytesIO(pdf_bytes),
            mimetype='application/pdf',
            as_attachment=True,
            download_name='interview-questions.pdf'
        )
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    print("\n" + "="*60)
    print("🚀 AI INTERVIEW QUESTION GENERATOR API")
    print("="*60)
    print(f"📡 Server URL: http://localhost:{PORT}")
    print(f"📚 Health: http://localhost:{PORT}/health")
    print(f"🎯 Test: http://localhost:{PORT}/test")
    print("="*60 + "\n")
    app.run(debug=True, host='0.0.0.0', port=PORT)
