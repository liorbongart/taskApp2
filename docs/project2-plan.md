# Project 2 plan: task app improvements

Due: Tuesday, Nov. 24, 2026. This app (`taskApp2`) uses its own GitHub repo, Supabase
project and Vercel site, so it can't affect the original task app.

## Features

| Assignment part | Feature |
| --- | --- |
| 2. New data in the database | Shared chat room |
| 3. OpenAI used in a new way | AI time estimate for a task |
| 4b. New OAuth login | GitHub login |

## Part 2: shared chat room

Every signed-in user can read and post messages in one room. A message can mention one
of the sender's own tasks by its title.

New table: `messages`

| Column | Type | Holds |
| --- | --- | --- |
| `message_id` | uuid, primary key | The message's ID |
| `user_id` | uuid, references `profiles`, deleted with the profile | Who sent it |
| `author_name` | text | The sender's name, filled in by a trigger |
| `body` | text, 1 to 1000 characters | The message |
| `task_title` | text, at most 200 characters, optional | The title of a task being discussed |
| `created_at` | timestamp | When it was sent |

RLS rules in plain English:

- Signed-in users can read every message. Visitors who aren't signed in can read none.
- You can post only as yourself.
- You can delete only your own messages.
- Nobody can edit a message.
- The rules on `tasks` don't change: other users see only the task title you chose to
  post, never the task.

A trigger sets `author_name` from the sender's profile, so nobody can post under another
name. If the profile has no name, it uses "User" and the start of the user ID, never the
email address. The trigger also sets `created_at`.

Realtime is turned on for `messages`, so new messages appear without a refresh.

## Part 3: AI time estimate

When a task is created, OpenAI estimates it automatically: it reads the title, description
and due date, and replies with a number of minutes and a short reason. The estimate shows
next to the label in the task list (point at it to see the reason). The task page shows the
reason too, with an "Estimate Again" button for after you edit the task.

New columns on `tasks` (both can be empty):

| Column | Type | Holds |
| --- | --- | --- |
| `estimated_minutes` | integer, 1 to 100000 | The estimate |
| `estimate_reason` | text, at most 300 characters | Why |

RLS: the existing rule on `tasks` (only the owner) already covers the new columns.

New Edge Function: `estimate-task-time`. The browser sends only the task's ID. The function
reads the task as the signed-in user, so it can't estimate someone else's task. It checks
OpenAI's reply before saving it.

## Part 4: GitHub login

A "Login with GitHub" button next to the Google one. It needs no database changes. The
GitHub OAuth app's callback URL is the Supabase callback URL.

## Screens that change

- Home page: the GitHub button (`components/LoginForm.tsx`, `hooks/useAuth.ts`,
  `types/auth.ts`).
- Task list: the estimate next to the label (`components/TaskRow.tsx`,
  `components/TaskList.tsx`).
- Task page: the estimate and its button (`app/task/page.tsx`, `hooks/useTaskManager.ts`,
  `types/taskManager.ts`).
- New chat page: `app/chat/page.tsx`, with a new hook, `hooks/useChat.ts`.
- Header: a link to the chat (`components/Header.tsx`).
- `lib/database.types.ts`: the new table and columns. It also lists a `rank` column that
  no migration creates, which is removed.

## Migrations

- `9_chat_and_time_estimate.sql` (one file, because Supabase sorts the names as text and
  would run a `10_` file before `2_`)
