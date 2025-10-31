# GitLab Timesheet Generator 📊

An AI-powered Next.js web application that automatically generates professional timesheets from your GitLab activity.

## ✨ Features

- **GitLab Integration**: Fetches commits and activity from GitLab API
- **AI-Powered Summaries**: Uses DeepSeek AI to generate professional task descriptions
- **Smart Filtering**: Automatically excludes weekends and handles days with no activity
- **CSV Export**: Download your timesheet as a CSV file
- **Beautiful UI**: Modern, responsive design with dark mode support
- **Real-time Preview**: See your timesheet before downloading
- **Error Handling**: Graceful handling of API errors and rate limits

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ installed
- A GitLab account with a Personal Access Token
- (Optional) DeepSeek API key for AI-powered summaries

### Installation

1. **Clone the repository**
   ```bash
   cd /home/rafik/timesheet-bot
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   
   Create a `.env.local` file in the root directory:
   ```bash
   cp .env.example .env.local
   ```
   
   Edit `.env.local` and add your DeepSeek API key:
   ```env
   DEEPSEEK_API_KEY=your_deepseek_api_key_here
   DEEPSEEK_API_URL=https://api.deepseek.com/v1/chat/completions
   ```
   
   > **Note**: The app will work without a DeepSeek API key, but summaries will be basic commit message concatenations instead of AI-generated descriptions.

4. **Run the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   
   Navigate to [http://localhost:3000](http://localhost:3000)

## 📖 Usage

### 1. Get Your GitLab Personal Access Token

1. Go to GitLab → Settings → Access Tokens
2. Create a new token with `read_api` scope
3. Copy the token (it starts with `glpat-`)

### 2. Generate Your Timesheet

1. Enter your GitLab Personal Access Token
2. Enter your GitLab username
3. Select the month you want to generate a timesheet for
4. (Optional) Customize the fallback tasks text for days with no activity
5. Click "Generate Timesheet"

### 3. Download Your Timesheet

Once generated, you can:
- Preview the timesheet in the table
- Download it as a CSV file
- See total days and commits summary

## 🛠️ Tech Stack

- **Framework**: Next.js 14 (App Router with Server Actions)
- **Language**: TypeScript
- **Styling**: TailwindCSS
- **Icons**: Lucide React
- **HTTP Client**: Axios
- **Date Handling**: date-fns
- **CSV Generation**: PapaParse
- **AI**: DeepSeek API

## 🏗️ Architecture

This application uses **Next.js Server Actions** for data fetching and processing:

- **Server Actions**: All GitLab API calls and AI processing happen server-side for better security and performance
- **Client Components**: Form and preview components handle user interaction
- **Type Safety**: Full TypeScript support with proper type definitions
- **Secure**: GitLab tokens and API keys never exposed to the client

## 📁 Project Structure

```
timesheet-bot/
├── app/
│   ├── actions/
│   │   └── generateTimesheet.ts  # Server action for timesheet generation
│   ├── layout.tsx                # Root layout
│   ├── page.tsx                  # Main page
│   └── globals.css               # Global styles
├── components/
│   ├── TimesheetForm.tsx         # Input form component
│   └── TimesheetPreview.tsx      # Preview and download component
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── README.md
```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DEEPSEEK_API_KEY` | Your DeepSeek API key | No (fallback available) |
| `DEEPSEEK_API_URL` | DeepSeek API endpoint | No (has default) |

### GitLab API

The app uses the following GitLab API endpoints:
- `/api/v4/user` - Validate token
- `/api/v4/users?username={username}` - Get user ID
- `/api/v4/users/{id}/events` - Fetch user events
- `/api/v4/projects/{id}` - Get project details

## 🎨 Features in Detail

### Smart Activity Aggregation

- Fetches all GitLab events for the selected month
- Filters for push events (commits)
- Excludes weekends automatically
- Groups commits by day
- Tracks unique projects per day

### AI-Powered Summaries

When a DeepSeek API key is provided:
- Analyzes commit messages
- Generates professional task descriptions
- Maintains context across related commits
- Falls back to basic summaries if AI fails

### Error Handling

- Validates GitLab token before processing
- Handles rate limits gracefully
- Provides clear error messages
- Continues with fallback data if AI fails

## 🚧 Limitations

- GitLab API rate limits apply (check GitLab documentation)
- Maximum 10 pages of events fetched (1000 events)
- Requires internet connection for GitLab and AI APIs
- AI summaries require DeepSeek API key

## 🤝 Contributing

Contributions are welcome! Feel free to:
- Report bugs
- Suggest features
- Submit pull requests

## 📝 License

This project is open source and available under the MIT License.

## 🙏 Acknowledgments

- Built with [Next.js](https://nextjs.org/)
- Styled with [TailwindCSS](https://tailwindcss.com/)
- Icons by [Lucide](https://lucide.dev/)
- AI powered by [DeepSeek](https://www.deepseek.com/)

---

Made with ❤️ for developers who need quick timesheets
