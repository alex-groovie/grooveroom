# 🚀 GrooveRoom Deployment Guide

This guide will walk you through deploying GrooveRoom to Vercel, step by step. No prior deployment experience needed!

---

## 📋 Prerequisites

Before you begin, you'll need:
- A **Vercel account** (free tier works great!)
- A **GitHub account** (to host your code)
- A **Google Gemini API key** (free tier available)

---

## 🔑 Step 1: Get Your Google Gemini API Key

The app uses Google's Gemini AI for music theory analysis. Here's how to get your free API key:

1. **Go to Google AI Studio**
   - Visit: [https://aistudio.google.com/apikey](https://aistudio.google.com/apikey)
   - Sign in with your Google account

2. **Create an API Key**
   - Click **"Create API Key"**
   - Choose **"Create API key in new project"** (or select an existing project)
   - Click **"Create API key"**

3. **Copy Your Key**
   - Your API key will be displayed (looks like: `AIzaSy...`)
   - Click the **copy icon** 📋 to copy it
   - ⚠️ **Keep this key secret!** Don't share it publicly

4. **Save It Somewhere Safe**
   - Paste it in a secure note - you'll need it in Step 3

---

## 📦 Step 2: Push Your Code to GitHub

If your code isn't already on GitHub:

1. **Create a New Repository**
   - Go to [github.com/new](https://github.com/new)
   - Name it `grooveroom` (or any name you like)
   - Keep it **Public** or **Private** (your choice)
   - Click **"Create repository"**

2. **Upload Your Code**
   - If using GitHub web interface: Click **"uploading an existing file"**
   - Upload all the project files
   - Click **"Commit changes"**

   **Or using Git command line:**
   ```bash
   git remote add origin https://github.com/YOUR_USERNAME/grooveroom.git
   git branch -M main
   git push -u origin main
   ```

---

## 🌐 Step 3: Deploy to Vercel

1. **Go to Vercel**
   - Visit: [vercel.com](https://vercel.com)
   - Click **"Sign Up"** or **"Log In"**
   - Sign in with your **GitHub account** (recommended for easy deployment)

2. **Import Your Project**
   - Click **"Add New..."** → **"Project"**
   - Find your `grooveroom` repository in the list
   - Click **"Import"**

3. **Configure Build Settings**
   - Vercel should auto-detect it's a Vite project ✨
   - If not, set these manually:
     - **Framework Preset:** Vite
     - **Build Command:** `npm run build`
     - **Output Directory:** `dist`

4. **Add Environment Variables** ⚠️ IMPORTANT!
   - Expand **"Environment Variables"** section
   - Add your Gemini API key:
     - **Key:** `VITE_GEMINI_API_KEY`
     - **Value:** `your_api_key_here` (paste your actual key)
   - Click **"Add"**
   
   ![env-vars](https://i.imgur.com/placeholder.png)

5. **Deploy!**
   - Click **"Deploy"**
   - Wait 1-2 minutes for the build to complete ☕
   - You'll see a success screen with your live URL! 🎉

---

## ✅ Step 4: Verify Your Deployment

1. **Visit Your Site**
   - Click the URL Vercel gives you (e.g., `grooveroom-abc123.vercel.app`)
   - The app should load and display the GrooveRoom interface

2. **Test the AI Feature**
   - Enter a chord progression (e.g., `Dm7 | G7 | Cmaj7`)
   - Click **"Analyze"**
   - If you see scale recommendations, it's working! 🎵

3. **Test Audio**
   - Click the **Play** button to hear the chords
   - Try different instruments

---

## 🔧 Troubleshooting

### ❌ "API key is not configured" Error
- **Cause:** Environment variable not set correctly
- **Fix:**
  1. Go to Vercel Dashboard → Your Project → Settings → Environment Variables
  2. Make sure the key is exactly: `VITE_GEMINI_API_KEY`
  3. Make sure the value is your actual API key (no quotes)
  4. Click **"Redeploy"** (Production) from the Deployments tab

### ❌ Build Failed
- **Check the build logs** in Vercel for specific errors
- Common fixes:
  - Make sure all files are uploaded to GitHub
  - Check that `package.json` is in the root folder

### ❌ Page Shows "Not Found" or Blank
- Check browser console (F12) for errors
- Make sure `vercel.json` is in your repository root

### ❌ AI Analysis Returns Error
- Verify your Gemini API key is valid at [aistudio.google.com](https://aistudio.google.com)
- Check if you've exceeded free tier limits (unlikely for personal use)
- Try creating a new API key

### ❌ Audio Not Playing
- Make sure you've clicked somewhere on the page first (browser autoplay policy)
- Try a different browser
- Check if your device volume is up

---

## 🔄 Updating Your Deployment

To update your live site after making changes:

1. **Push Changes to GitHub**
   ```bash
   git add .
   git commit -m "Update description"
   git push
   ```

2. **Vercel Auto-Deploys!**
   - Vercel automatically rebuilds and deploys when you push to GitHub
   - Check the Deployments tab to see the progress

---

## 🔒 Security Notes

- ⚠️ **Never commit your API key to GitHub!**
  - The `.gitignore` file already excludes `.env.local`
  - Use `.env.example` as a template (it has placeholder values)

- ✅ **Environment variables in Vercel are secure**
  - They're encrypted and only accessible during build time
  - They're injected into your app at build time, not visible in source

---

## 📊 Optional: Custom Domain

Want a custom domain like `grooveroom.com`?

1. Go to **Project Settings** → **Domains**
2. Add your domain
3. Follow Vercel's DNS configuration instructions

---

## 🆘 Need Help?

- **Vercel Docs:** [vercel.com/docs](https://vercel.com/docs)
- **Gemini API Docs:** [ai.google.dev/docs](https://ai.google.dev/docs)
- **Vite Docs:** [vitejs.dev](https://vitejs.dev)

---

Happy deploying! 🎶🚀
