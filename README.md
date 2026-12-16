# GameVault

**Live site:** [gamevault.paisatecni.co](https://gamevault.paisatecni.co/)

GameVault is a web app for keeping track of video games. You search for games through the IGDB API and add them to your own library, where each game gets a status (want to play, playing, completed, and so on), a 1 to 5 rating, notes, and a favorite toggle. There's also a reviews page and a home page with your library at a glance.

It was our team final project for CST 336 Internet Programming at CSU Monterey Bay (Fall 2026). This is my copy of the team repo. The full commit history is kept, so everyone's work is still under their own name.

## Team

- **Ariya Briscoe:** MySQL database schema and user authentication (register, login, sessions, `requireAuth`, logout)
- **Anthony Torres:** project setup, IGDB search endpoint, library API routes, deployment, and merging everyone's work together
- **Michael Ansara:** search and library pages, register validation, missing cover art fix
- **Grayson:** EJS views and the login and register UI

## My part

**Database.** I designed the schema in `db/schema.sql`: a `users` table, a `games` table, and a `library` table that links them. It uses foreign keys, a unique constraint so the same game can't be added to a library twice, and a check that keeps ratings between 1 and 5.

**Auth.** I built user accounts in Express:
- Registration hashes passwords with bcrypt before saving them
- Login checks the hash and starts a session with express-session, with a fresh session ID on every login
- A `requireAuth` middleware that keeps logged-out users out of the protected routes
- Logout ends the session

## Tech

Node.js, Express 5, EJS, MySQL (mysql2), bcrypt, express-session, and the IGDB API (through Twitch OAuth).

## Routes

| Method | Path | What it does |
|---|---|---|
| GET/POST | `/register`, `/login` | Create an account, log in |
| POST | `/logout` | Log out |
| GET | `/`, `/library`, `/reviews` | Home, library, and reviews pages (login required) |
| GET | `/search` | Game search page |
| GET | `/api/search` | Search IGDB for games |
| GET/POST | `/api/library` | Get your library, add a game |
| PUT/DELETE | `/api/library/:id` | Update or remove a game in your library |

## Run it locally

1. Install Node.js and MySQL.
2. Create the database and tables:
   ```
   mysql -u root -p -e "CREATE DATABASE gamevault"
   mysql -u root -p gamevault < db/schema.sql
   ```
3. Make a `.env` file in the project folder:
   ```
   PORT=3000
   SESSION_SECRET=any_long_random_string
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=your_mysql_user
   DB_PASSWORD=your_mysql_password
   DB_NAME=gamevault
   IGDB_CLIENT_ID=your_twitch_client_id
   IGDB_CLIENT_SECRET=your_twitch_client_secret
   ```
   IGDB keys come from a free app on the [Twitch developer console](https://dev.twitch.tv/console).
4. `npm install`, then `npm start` and open http://localhost:3000
