## Student Task & Deadline Tracker

A task management web app for students built with Next.js 16, Tailwind CSS v4, Prisma ORM, and SQLite. Create assignments, set reminder offsets, and mark items complete from a single dashboard.

## Prerequisites

- Node.js 20.x
- Yarn 1.x

## Setup

1. Install dependencies:

   ```bash
   yarn install
   ```

2. Copy the sample environment file and adjust as needed:

   ```bash
   cp env.sample .env
   ```

   `DATABASE_URL` defaults to a local SQLite file at `prisma/dev.db`.

3. Apply the Prisma schema and generate the client:

   ```bash
   yarn prisma migrate dev --name init
   yarn prisma generate
   ```

## Development

Run the dev server on [http://localhost:3000](http://localhost:3000):

```bash
yarn dev
```

## Available Scripts

- `yarn dev` – start Next.js in development mode
- `yarn build` – create a production build
- `yarn start` – run the compiled app
- `yarn lint` – run ESLint
- `yarn prisma migrate dev --name <name>` – create/apply a migration
- `yarn prisma studio` – launch Prisma Studio

## Project Highlights

- **Task CRUD API** using the Next.js App Router (`/api/tasks`)
- **Prisma ORM** data layer with SQLite for lightweight storage
- **Priority planning** mark work as high/medium/low priority and see it reflected throughout the UI
- **Reminder insights** surface the next three reminders in the dashboard hero
- **Responsive UI** styled with Tailwind CSS v4 utilities
