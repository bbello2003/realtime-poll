# Realtime Poll

A real-time polling web application that allows users to create polls, share them with others, and view voting results instantly without refreshing the page.

## Live Demo

[Visit Realtime Poll](https://realtime-poll-pi.vercel.app/)

## Features

- **Create Polls** – Create a poll with a question and 2–6 answer options.
- **Share Polls** – Share a unique URL so others can participate.
- **Real-time Voting** – Submit votes and see results update instantly across connected browsers.
- **Live Results** – Display vote counts and percentages for each option.
- **Duplicate Vote Prevention** – Prevent the same browser voter ID from voting more than once in a poll.

## Tech Stack

| Technology | Purpose |
|---|---|
| Next.js | Frontend and Backend API |
| React | User Interface |
| TypeScript | Type Safety |
| Tailwind CSS | Styling |
| Supabase | Backend Services |
| PostgreSQL | Database |
| Supabase Realtime | Live Database Updates |
| Vercel | Deployment |
| GitHub | Version Control |

## Architecture

The application uses Next.js for both frontend and backend, with Supabase providing PostgreSQL database storage and real-time event subscriptions.

```text
User
  |
  v
Frontend (Next.js + React)
  |
  | HTTP Request
  v
Backend (Next.js API Routes)
  |
  | Database Query
  v
Supabase PostgreSQL
  |
  | Database Trigger
  v
Update Vote Count
  |
  | Supabase Realtime
  v
Connected Browsers
  |
  v
Update Results Without Refreshing
```

## Database Design

The application uses three main tables:

### 1. polls
Stores poll questions and creation timestamps.

| Column | Description |
|---|---|
| id | Primary Key (UUID) |
| question | Poll question |
| created_at | Creation timestamp |

### 2. options
Stores the available choices for each poll and their vote counts.

| Column | Description |
|---|---|
| id | Primary Key (UUID) |
| poll_id | Foreign Key referencing polls |
| option_text | Answer option |
| vote_count | Number of votes |

### 3. votes
Stores individual voting records.

| Column | Description |
|---|---|
| id | Primary Key (UUID) |
| poll_id | Foreign Key referencing polls |
| option_id | Foreign Key referencing options |
| voter_id | Anonymous voter identifier |
| created_at | Voting timestamp |

A database trigger automatically increments the corresponding option's vote count whenever a new vote is inserted.

A unique constraint on `(poll_id, voter_id)` prevents duplicate votes from the same voter ID within a poll.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/polls` | Create a new poll |
| GET | `/api/polls/[id]` | Retrieve poll details and options |
| POST | `/api/polls/[id]/vote` | Submit a vote |

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/bbello2003/realtime-poll.git

cd realtime-poll
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url

NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key

SUPABASE_SECRET_KEY=your_supabase_secret_key
```

Get these values from your Supabase project settings.

**Important:** Keep the Supabase Secret Key on the server side. Never expose it in client-side code or commit it to GitHub.

### 4. Set up Supabase

Configure the Supabase PostgreSQL database with the required tables, relationships, constraints, and vote-count trigger.

Enable Row Level Security (RLS) and configure the required database permissions and read policies.

Enable the `options` table in the `supabase_realtime` publication to receive database change events.

### 5. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 6. Build for production

```bash
npm run build
```

## How Real-time Updates Work

1. A user submits a vote through the frontend.
2. The frontend sends a POST request to the voting API.
3. The backend validates the request and inserts a voting record into PostgreSQL.
4. A database trigger automatically increments the selected option's vote count.
5. Supabase Realtime broadcasts the database update to subscribed clients.
6. React updates the voting results without requiring a page refresh.

## Security Considerations

- Supabase Secret Key is used only in server-side API routes.
- Row Level Security (RLS) controls database access.
- Database constraints help prevent duplicate votes using the same voter ID.
- Anonymous voting uses browser cookies and is intended for a lightweight MVP. It is not a strong identity verification or fraud-prevention mechanism.

## Deployment

The application is deployed on **Vercel**, with Supabase providing the database and real-time services.
