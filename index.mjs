import express from "express";
import mysql from "mysql2/promise";
import session from "express-session";
import bcrypt from "bcrypt";
import "dotenv/config";

const app = express();

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || "0.0.0.0";

app.set("view engine", "ejs");
app.use(express.static("public"));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false
}));

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
});

// IGDB API
const clientId = process.env.IGDB_CLIENT_ID;
const clientSecret = process.env.IGDB_CLIENT_SECRET;

let accessToken = null;
let tokenExpiration = 0;

// ========================================
// User Sessions Stuff
// ========================================

// requireAuth : let's request pass if someone is logged
// 401 status if not logged in
function requireAuth(req, res, next) {
    if (req.session.authenticated) {
        return next();
    }
    if (req.path.startsWith("/api/")) {
        return res.status(401).json({ error: "Login required" });
    }
    res.redirect("/login");
}

/* GET login: shows the login page */
app.get("/login", async (req, res) => {
    res.render("login", { loginError: "" });
});

/*
 * POST login: checks the username and password.
 * If they match, saves the user in the session and goes to "/".
 * If not, shows "Wrong username or password".
 */
app.post("/login", async (req, res) => {
    let username = (req.body?.username || "").trim();
    let password = (req.body?.password || "");
    let passwordHash = "";

    try {
        let sql = `SELECT id, username, password_hash
                   FROM users
                   WHERE username = ?`;
        const [rows] = await pool.query(sql, [username]);
        if (rows.length > 0) {
            passwordHash = rows[0].password_hash;
        }

        const match = await bcrypt.compare(password, passwordHash);

        if (match) {
            // New session ID on login
            req.session.regenerate((err) => {
                if (err) {
                    console.error("Session failed:", err.message);
                    return res.status(500).render("login", { loginError: "Something went wrong, try again" });
                }
                req.session.authenticated = true;
                req.session.userId = rows[0].id;
                req.session.username = rows[0].username;
                res.redirect("/");
            });
        } else {
            res.status(401).render("login", { loginError: "Wrong username or password" });
        }

    } catch (error) {
        console.error("Login failed:", error.message);
        res.status(500).render("login", { loginError: "Something went wrong, try again" });
    }
});

/* GET register: shows the register page */
app.get("/register", (req, res) => {
    res.render("register", { registerError: "" });
});

/*
 * POST register: creates a new account.
 * Checks the input, hashes the password, and saves the user.
 * Goes to /login on success, or shows an error.
 */
app.post("/register", async (req, res) => {

    const username = (req.body?.username || "").trim();
    const password = req.body?.password || "";


    if (username.length < 3 || username.length > 50) {
        return res.status(400).render("register", { registerError: "Username must be 3 to 50 characters" });
    }
    if (password.length < 8) {
        return res.status(400).render("register", { registerError: "Password must be at least 8 characters" });
    }

    try {

        const passwordHash = await bcrypt.hash(password, 10);
        const sql = `INSERT INTO users (username, password_hash) VALUES (?, ?)`;
        await pool.query(sql, [username, passwordHash]);
        res.redirect("/login");
    } catch (error) {

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).render("register", { registerError: "Username already taken" });
        }

        console.error("Register failed:", error.message);
        res.status(500).render("register", { registerError: "Something went wrong, try again" });
    }
});

// Logout route, clears the session and sends to login page
app.post("/logout", (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error("Logout failed:", err.message);
        }
        res.clearCookie("connect.sid");
        res.redirect("/login");
    });
});

// ========================================
// IGDB Functions
// ========================================

async function getAccessToken() {

    if (accessToken && Date.now() < tokenExpiration) {
        return accessToken;
    }

    const url = new URL("https://id.twitch.tv/oauth2/token");

    url.searchParams.set("client_id", clientId);
    url.searchParams.set("client_secret", clientSecret);
    url.searchParams.set("grant_type", "client_credentials");

    const response = await fetch(url, {
        method: "POST"
    });

    if (!response.ok) {
        throw new Error(`IGDB authentication failed: ${response.status}`);
    }

    const data = await response.json();

    accessToken = data.access_token;
    tokenExpiration = Date.now() + (data.expires_in * 1000);

    return accessToken;
}

// Search IGDB API for games
async function searchGames(title) {
    const token = await getAccessToken();

    const query = `
        search ${JSON.stringify(title)}; 
        fields name, cover.url, genres.name, rating_count; 
        limit 50;`;

    const response = await fetch("https://api.igdb.com/v4/games", {
        method: "POST",
        headers: {
            "Client-ID": clientId,
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
            "Content-Type": "text/plain"
        },
        body: query
    });

    if (!response.ok) {
        throw new Error(`IGDB search failed: ${response.status}`);
    }

    // get up to 50 results from IGDB based on name similarity
    // rank results based on popularity using the number of IGDB user ratings.
    // return top 10
    // SIDENOTE: Was thinking of using PopScore primitives but can be implemented later if needed
    const matches = await response.json();

    const games = matches.sort((a, b) => (b.rating_count ?? 0) - (a.rating_count ?? 0)).slice(0, 10);

    return games.map(game => {
        const coverUrl = game.cover?.url;

        return {
            igdb_id: game.id,
            title: game.name,
            cover_url: coverUrl?.startsWith("//") ? `https:${coverUrl}` : coverUrl ?? null,
            genre: game.genres?.[0]?.name ?? null
        };
    });
}

// Search IGDB and return JSON results
app.get("/api/search", async (req, res) => {
    const title = typeof req.query.title === "string"
        ? req.query.title.trim()
        : "";

    if (title.length < 2 || title.length > 150 || /[\u0000-\u001f\u007f]/.test(title)) {
        return res.status(400).json({
            error: "Enter a game title between 2 and 150 characters."
        });
    }

    try {
        const games = await searchGames(title);
        res.json(games);
    } catch (error) {
        console.error("Game search failed:", error.message);
        res.status(502).json({ error: "Game search is unavailable right now." });
    }
});

// ========================================
// CRUD Ops - Local API
// ========================================

// READ: Retrieve user's saved games
app.get("/api/library", requireAuth, async (req, res) => {

    const userId = req.session.userId;

    try {
        const sql = `SELECT library.id,
        				games.igdb_id,
	                 	games.title,
	                   	games.cover_url,
	                   	games.genre,
	                   	library.status,
	                   	library.rating,
	                   	library.notes,
	                   	library.is_favorite
	            	FROM library
	            	JOIN games ON library.game_id = games.id
	            	WHERE library.user_id = ?
	            	ORDER BY games.title`;

        const [rows] = await pool.query(sql, [userId]);

        res.json(rows);

    } catch (error) {
        // console.error("Failed to retrieve library:", error.message);
        res.status(500).json({
            error: "Failed to retrieve library."
        });
    }
});

// CREATE: Add game to user's library
app.post("/api/library", requireAuth, async (req, res) => {

    const userId = req.session.userId;
    const { igdb_id, title, cover_url, genre } = req.body;

    // check if game already in library before adding
    try {
        let sql = `INSERT INTO games (igdb_id, title, cover_url, genre)
                   VALUES (?, ?, ?, ?)
                   ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id),
                       cover_url = COALESCE(cover_url, VALUES(cover_url)),
                       genre = COALESCE(genre, VALUES(genre))`;

        const [gameResult] = await pool.query(sql, [
            igdb_id,
            title,
            cover_url ?? null,
            genre ?? null
        ]);

        const gameId = gameResult.insertId;
        sql = `INSERT INTO library (user_id, game_id)
               VALUES (?, ?)`;

        const [result] = await pool.query(sql, [userId, gameId]);

        res.status(201).json({
            message: "Game added to library.",
            id: result.insertId
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                error: "Game already exists in your library."
            });
        }
        // console.error("Failed to add game:", error.message);
        res.status(500).json({ error: "Failed to add game." });
    }
});

// UPDATE: Modify rating, notes, favorite status
app.put("/api/library/:id", requireAuth, async (req, res) => {

    const userId = req.session.userId;
    const libraryId = req.params.id;

    const { status, rating, notes, is_favorite } = req.body;

    try {
        const sql = `UPDATE library
                     SET status = ?,
                         rating = ?,
                         notes = ?,
                         is_favorite = ?
                     WHERE id = ? AND user_id = ?`;

        await pool.query(sql, [
            status,
            rating,
            notes,
            is_favorite,
            libraryId,
            userId
        ]);

        res.json({ message: "Library entry updated." });

    } catch (error) {

        // console.error("Failed to update game:", error.message);
        res.status(500).json({ error: "Failed to update game." });
    }
});

// DELETE: Remove game from user's library
app.delete("/api/library/:id", requireAuth, async (req, res) => {

    const userId = req.session.userId;
    const libraryId = req.params.id;

    try {
        const sql = `DELETE FROM library
                     WHERE id = ? AND user_id = ?`;

        await pool.query(sql, [libraryId, userId]);

        res.json({ message: "Game removed from library." });

    } catch (error) {
        // console.error(error.message);
        res.status(500).json({ error: "Failed to remove game." });
    }
});

// ========================================
// Page Routes - Grayson
// ========================================

// TODO: Page Routs will be implemented here

// Home page
// app.get("/", (req, res) => {
//     if (!req.session.authenticated) {
//         return res.redirect("/login");
//     }

//     res.render("home", {
//         username: req.session.username
//     });
// });

// Home Page
// Home dashboard
app.get("/", requireAuth, async (req, res) => {

    try {

        const userId = req.session.userId;

        // Get dashboard statistics
        const [stats] = await pool.query(`
            SELECT
                COUNT(*) AS totalGames,
                SUM(status = 'Playing') AS playing,
                SUM(status = 'Completed') AS completed,
                SUM(is_favorite = 1) AS favorites
            FROM library
            WHERE user_id = ?
        `, [userId]);


        // Get currently playing games
        const [currentlyPlaying] = await pool.query(`
            SELECT
                l.id,
                g.title,
                g.cover_url,
                g.genre,
                l.rating
            FROM library l
            JOIN games g ON l.game_id = g.id
            WHERE l.user_id = ?
            AND l.status = 'Playing'
            ORDER BY l.id DESC
            LIMIT 3
        `, [userId]);


        // Get user's games
        const [myGames] = await pool.query(`
            SELECT
                l.id,
                g.title,
                g.cover_url,
                g.genre,
                l.status,
                l.rating,
                l.is_favorite
            FROM library l
            JOIN games g ON l.game_id = g.id
            WHERE l.user_id = ?
            ORDER BY l.id DESC
            LIMIT 5
        `, [userId]);


        // Get latest reviews
        const [latestReviews] = await pool.query(`
            SELECT
                g.title,
                g.cover_url,
                l.rating,
                l.notes
            FROM library l
            JOIN games g ON l.game_id = g.id
            WHERE l.user_id = ?
            AND (l.rating IS NOT NULL OR l.notes IS NOT NULL)
            ORDER BY l.id DESC
            LIMIT 3
        `, [userId]);


        res.render("home", {
            username: req.session.username,
            stats: stats[0],
            currentlyPlaying,
            myGames,
            latestReviews
        });

    } catch (error) {

        console.error("Dashboard error:", error.message);
        res.status(500).send("Unable to load dashboard");

    }

});

// Search page
app.get("/search", (req, res) => {
    res.render("search", { username: req.session.username });
});

// Library page
app.get("/library", requireAuth, (req, res) => {
    res.render("library", { username: req.session.username });
});

// Reviews page
app.get("/reviews", requireAuth, async (req, res) => {

    try {

        const userId = req.session.userId;

        const [reviews] = await pool.query(`
            SELECT
                l.id,
                g.title,
                g.cover_url,
                g.genre,
                l.rating,
                l.notes,
                l.is_favorite,
                l.status
            FROM library l
            JOIN games g ON l.game_id = g.id
            WHERE l.user_id = ?
            AND (l.rating IS NOT NULL OR l.notes IS NOT NULL)
            ORDER BY l.id DESC
        `, [userId]);

        res.render("reviews", {
            username: req.session.username,
            reviews: reviews
        });

    } catch (error) {

        console.error("Reviews page error:", error.message);
        res.status(500).send("Unable to load reviews");

    }

});

// ========================================
// Temp Testing Functions
// ========================================

// Test IGDB Auth
// getAccessToken()
//     .then(() => console.log("IGDB authentication successful"))
//     .catch(error => console.error(error.message));

// Test db
// async function testDatabase() {
//     try {
//         const [rows] = await pool.query("SELECT * FROM games");
//
//         console.log("Database connection successful!");
//         console.table(rows);
//
//     } catch (error) {
//         console.error("Database connection failed:", error.message);
//     }
// }
//
// testDatabase();

app.listen(PORT, HOST, () => {
    console.log(`Server running on ${HOST}:${PORT}`);
});