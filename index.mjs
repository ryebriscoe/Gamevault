import express from "express";
import mysql from "mysql2/promise";
import session from "express-session";
import "dotenv/config";

const app = express();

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
// IGDB Functions
// ========================================

// TODO: Retrieve and cache OAuth access token

async function getAccessToken() {

}


// TODO: Search IGDB for games

async function searchGames(title) {

}

// TODO: Search IGDB and return JSON results

app.get("/api/search", async (req, res) => {

});


// Express Sessions

// TODO: Check if user is logged in

function requireAuth(req, res, next) {

}

// TODO: Find or create user and establish session

app.post("/login", async (req, res) => {

});


// TODO: Destroy user session

app.post("/logout", (req, res) => {

});

// ========================================
// CRUD Ops - Local API
// ========================================

// READ: Retrieve user's saved games
app.get("/api/library", async (req, res) => {

});


// CREATE: Add game to user's library
app.post("/api/library", async (req, res) => {

});


// UPDATE: Modify rating, notes, favorite status
app.put("/api/library/:id", async (req, res) => {

});


// DELETE: Remove game from user's library
app.delete("/api/library/:id", async (req, res) => {

});


// ========================================
// Page Routes - Grayson
// ========================================

// TODO: Page Routs will be implemented here

// Temporary home page
app.get("/", (req, res) => {
    res.send("Game Vault is under development.");
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "127.0.0.1", () => {
    console.log(`Server running on port ${PORT}`);
});