# Deployment & Security Guide

This document guides you through securing, untracking, and deploying the application.

---

## 1. Securing Sensitive Files

Sensitive files containing private API keys or database queries (such as `.env` and the `scratch/` folder) should **never** be committed to public or private Git repositories. 

We have updated the [`.gitignore`](file:///d:/cse/SAS/.gitignore) file to ignore:
- All `.env` environment files (e.g., `.env`, `.env.local`, `.env.production`)
- The `scratch/` folder containing SQL migrations and test scripts

> [!IMPORTANT]
> If these files were already tracked or committed in your Git repository, simply updating `.gitignore` will not remove them. You must explicitly untrack them from Git.

### Commands to Run in Your Terminal:

Run the following commands in your project root (`d:\cse\SAS`) to ensure these files are completely untracked:

```bash
# 1. Untrack the .env file from Git (does NOT delete it from your local disk)
git rm --cached .env

# 2. Untrack the scratch folder from Git (does NOT delete it from your local disk)
git rm -r --cached scratch/

# 3. Commit the changes
git commit -m "chore: stop tracking sensitive env and scratch files"
```

---

## 2. Environment Variables Checklist

During development, your environment variables are loaded from the local `.env` file. When you deploy, you must register these environment variables on your hosting provider.

Here are the variables to set up:

| Variable Name | Required / Optional | Description |
| :--- | :--- | :--- |
| `VITE_SUPABASE_URL` | **Required** | Your Supabase project URL. |
| `VITE_SUPABASE_ANON_KEY` | **Required** | Your Supabase public anonymous API key. |
| `VITE_CHATBOT_API_KEY` | **Required** | Your OpenRouter API key for the AI assistant chatbot (Ilmi). |

> [!WARNING]
> **Do not deploy the `SUPABASE_SERVICE_KEY` to the frontend.**
> The Supabase service key bypasses Row-Level Security (RLS) policies and must remain strictly secret. It should not be prefixed with `VITE_` or added to frontend deployment settings.

---

## 3. Step-by-Step Deployment Guides

### Option A: Deploying to Vercel (Recommended)

Vercel provides seamless deployment for Vite + React applications.

1. **Install Vercel CLI (optional)** or connect your GitHub repository to [Vercel](https://vercel.com).
2. If connecting via GitHub:
   - Import your repository.
   - Set the **Framework Preset** to `Vite`.
   - Under **Environment Variables**, add the keys and values from your local `.env`:
     - `VITE_SUPABASE_URL`
     - `VITE_SUPABASE_ANON_KEY`
     - `VITE_CHATBOT_API_KEY`
   - Click **Deploy**.
3. If using Vercel CLI, run in your terminal:
   ```bash
   npm install -g vercel
   vercel
   ```
   Follow the prompts and add the environment variables when asked or configure them in the Vercel dashboard project settings.

### Option B: Deploying to Netlify

Netlify is another excellent option for static sites.

1. Log in to [Netlify](https://www.netlify.com) and click **Add new site** > **Import an existing project**.
2. Select your repository.
3. Configure build settings:
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
4. Expand **Advanced build settings** and click **Environment variables**:
   - Add your three `VITE_` environment variables.
5. Click **Deploy site**.

---

## 4. Local Testing before Deployment

To verify the production build works correctly on your machine before pushing it online:

```bash
# 1. Build the production package
npm run build

# 2. Preview the built package locally
npm run preview
```

If everything builds successfully without errors, your app is ready for deployment!
