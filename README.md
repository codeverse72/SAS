# Imamia Public School Management System (SAS)

A modern, role-based school management portal designed for **Imamia Public School, Watergam** (under the Educational Trust Kashmir). 

This project was built entirely using **Vibe Coding** 🎵—leveraging generative AI to rapidly prototype, iterate, and build features.

---

## 🚀 Features

- **Ilmi AI Assistant**: A friendly, role-aware academic and administrative assistant powered by NVIDIA Nemotron via OpenRouter.
- **Role-Based Dashboards**: Tailored views and controls for Students, Teachers, and Administrators.
- **Academic Tools**:
  - **Timetable Management**: View schedules and edit them dynamically (for teachers/admins).
  - **Exam & Marks Portal**: Exam builder, online test taker, results viewer, and teacher marks entry.
  - **Attendance Tracker**: Class-wise attendance marking and history visualization.
  - **Homework & Resources**: Distribution of homework assignments and upload portal for a resource library.
- **Communication & Announcements**:
  - Direct messaging interface (e.g., Parent-Teacher messages).
  - Notice board and announcements system.
- **Administrative Control**: User directory, settings panel, and admission registration request approval.

---

## 🛠️ Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS, Lucide Icons, React Router DOM
- **Backend & Database**: Supabase (PostgreSQL, Row-Level Security, Storage Buckets)
- **AI Integrations**: OpenRouter API (NVIDIA Nemotron 3 Nano Omni)

---

## ⚙️ Setup & Installation

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn

### Steps

1. **Clone the repository**:
   ```bash
   git clone https://github.com/codeverse72/SAS.git
   cd SAS
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:
   Create a `.env` file in the root directory and configure the following variables (do not commit this file to Git):
   ```env
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   VITE_CHATBOT_API_KEY=your_openrouter_api_key
   ```

4. **Run the development server**:
   ```bash
   npm run dev
   ```

5. **Build for production**:
   ```bash
   npm run build
   npm run preview
   ```

---

## 🔒 Security & Deployment

- Local secret keys and environment configurations are excluded from version control via `.gitignore`.
- Production deployment steps and security measures are outlined in the [Deployment & Security Guide](file:///d:/cse/SAS/deployment_guide.md).

---

Made with ❤️ by Shahid Nazir


