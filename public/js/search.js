// Game Vault - search page
// looks up games through our /api/search route and saves them to the library

document.addEventListener("DOMContentLoaded", loadLastSearch);
document.querySelector("#searchForm").addEventListener("submit", searchGames);

// fills the search box with whatever was searched last time
function loadLastSearch() {
  let lastSearch = localStorage.getItem("lastSearch");
  if (lastSearch) {
    document.querySelector("#gameTitle").value = lastSearch;
  }
}

async function searchGames(event) {
  event.preventDefault();

  let title = document.querySelector("#gameTitle").value.trim();
  let error = document.querySelector("#searchError");
  let results = document.querySelector("#results");
  error.textContent = "";

  if (title.length < 2) {
    error.textContent = "Type at least 2 letters to search";
    error.style.color = "red";
    return;
  }

  localStorage.setItem("lastSearch", title);
  results.textContent = "Searching...";

  try {
    let response = await fetch(`/api/search?title=${encodeURIComponent(title)}`);
    if (!response.ok) {
      throw new Error("search failed");
    }
    let games = await response.json();

    results.textContent = "";
    if (games.length == 0) {
      results.textContent = "No games found, try a different title";
      return;
    }

    for (let game of games) {
      results.appendChild(makeResultCard(game));
    }
  } catch (err) {
    results.textContent = "";
    error.textContent = "Couldn't reach the game search right now, try again in a bit";
    error.style.color = "red";
  }
}

// builds one search result with a Save button
function makeResultCard(game) {
  let card = document.createElement("div");
  card.className = "game-card";

  let cover = document.createElement("img");
  cover.src = bigCover(game.cover_url);
  cover.alt = game.title;

  let name = document.createElement("h3");
  name.textContent = game.title;

  let genre = document.createElement("p");
  genre.textContent = game.genre || "Unknown genre";

  let saveBtn = document.createElement("button");
  saveBtn.className = "btn btn-primary";
  saveBtn.textContent = "Save to Library";
  saveBtn.addEventListener("click", function () {
    saveGame(game, saveBtn);
  });

  card.appendChild(cover);
  card.appendChild(name);
  card.appendChild(genre);
  card.appendChild(saveBtn);
  return card;
}

async function saveGame(game, saveBtn) {
  saveBtn.disabled = true;
  saveBtn.textContent = "Saving...";

  try {
    let response = await fetch("/api/library", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(game)
    });

    if (response.ok) {
      saveBtn.textContent = "Saved!";
    } else if (response.status == 409) {
      saveBtn.textContent = "Already in your library";
    } else if (response.status == 401) {
      saveBtn.disabled = false;
      saveBtn.textContent = "Log in first to save games";
    } else {
      throw new Error("save failed");
    }
  } catch (err) {
    saveBtn.disabled = false;
    saveBtn.textContent = "Didn't save, try again";
  }
}

// igdb gives us the tiny 90px thumbnail, swapping the size in the url gets the bigger cover
function bigCover(url) {
  if (!url) {
    return "/img/no-cover.png";
  }
  return url.replace("t_thumb", "t_cover_big");
}
