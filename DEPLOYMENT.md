# 🚀 AI Interview Generator - Deployment Guide

This project has been restructured perfectly into a Python Flask application that serves everything (HTML, CSS, JS) from a single server. This makes deploying it to GitHub and hosting platforms incredibly easy!

## Part 1: Push to GitHub

1. Open a new Command Prompt (or VS Code Terminal) inside your project directory.
2. Go to [GitHub.com](https://github.com) and create a **New Repository** (give it a name like `ai-interview-generator`). Do *not* initialize it with a README.
3. Once created, GitHub will give you a URL (e.g., `https://github.com/your-username/ai-interview-generator.git`).
4. In your terminal, run the following commands (replace the URL with yours):
   ```bash
   git remote add origin https://github.com/your-username/ai-interview-generator.git
   git branch -M main
   git push -u origin main
   ```
5. Refresh your GitHub page, and your code will be there!

## Part 2: Deploy to Render (Free Hosting)

Now that your code is on GitHub, let's put it on the internet for free!

1. Go to [Render.com](https://render.com) and Sign In (use your GitHub account).
2. Click **New** -> **Web Service**.
3. Connect your GitHub account and select your `ai-interview-generator` repository.
4. Fill out the configuration exactly like this:
   - **Name**: `ai-interview` (or whatever you like)
   - **Environment**: `Python 3`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `gunicorn app:app`
5. Since we added `gunicorn`, I will have added it to your `requirements.txt` automatically.
6. Scroll down, select the **Free** tier, and click **Create Web Service**.

Wait a few minutes while Render builds your application. Once it says "Live", click the URL at the top to see your breathtaking AI Interview generator running completely live on the internet!
