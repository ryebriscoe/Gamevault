// Game Vault - My Library page
// shows the saved games, filters them, and edits or removes them through /api/library

let library = [];

document.addEventListener("DOMContentLoaded", loadLibrary);
document.querySelector("#genreFilter").addEventListener("change", showLibrary);
document.querySelector("#favoritesOnly").addEventListener("change", showLibrary);
document.querySelector("#editForm").addEventListener("submit", saveChanges);
document.querySelector("#cancelEdit").addEventListener("click", closeEditForm);

async function loadLibrary() {
  let message = document.querySelector("#libraryMessage");

  try {
    let response = await fetch("/api/library");
    if (response.status == 401) {
      message.textContent = "Pick a username first to see your library";
      return;
    }
    if (!response.ok) {
      throw new Error("load failed");
    }
    library = await response.json();
  } catch (err) {
    message.textContent = "Couldn't load your library right now, try refreshing";
    message.style.color = "red";
    return;
  }

  fillGenreMenu();

  // put the filters back the way they were last time
  let savedGenre = localStorage.getItem("genreFilter");
  if (savedGenre && library.some(game => game.genre == savedGenre)) {
    document.querySelector("#genreFilter").value = savedGenre;
  }
  document.querySelector("#favoritesOnly").checked = localStorage.getItem("favoritesOnly") == "true";

  showLibrary();
}

// the genre dropdown only lists genres that are actually in the library
function fillGenreMenu() {
  let menu = document.querySelector("#genreFilter");
  let current = menu.value;
  menu.textContent = "";

  let allOption = document.createElement("option");
  allOption.value = "";
  allOption.textContent = "All genres";
  menu.appendChild(allOption);

  let genres = [];
  for (let game of library) {
    if (game.genre && !genres.includes(game.genre)) {
      genres.push(game.genre);
    }
  }
  genres.sort();

  for (let genre of genres) {
    let option = document.createElement("option");
    option.value = genre;
    option.textContent = genre;
    menu.appendChild(option);
  }

  if (genres.includes(current)) {
    menu.value = current;
  }
}

function showLibrary() {
  let genre = document.querySelector("#genreFilter").value;
  let favoritesOnly = document.querySelector("#favoritesOnly").checked;
  let list = document.querySelector("#libraryList");
  let message = document.querySelector("#libraryMessage");

  localStorage.setItem("genreFilter", genre);
  localStorage.setItem("favoritesOnly", favoritesOnly);

  let shown = library.filter(game => (genre == "" || game.genre == genre) && (!favoritesOnly || game.is_favorite));

  list.textContent = "";
  if (library.length == 0) {
    message.textContent = "Your library is empty, go search for some games to save";
  } else {
    message.textContent = `Showing ${shown.length} of ${library.length} games`;
  }
  message.style.color = "";

  for (let game of shown) {
    list.appendChild(makeLibraryCard(game));
  }
}

function makeLibraryCard(game) {
  let card = document.createElement("div");
  card.className = "game-card";

  let cover = document.createElement("img");
  cover.src = game.cover_url || "/img/no-cover.png";
  cover.alt = game.title;

  let name = document.createElement("h3");
  name.textContent = game.is_favorite ? `★ ${game.title}` : game.title;

  let details = document.createElement("p");
  details.textContent = `${game.genre || "Unknown genre"} | Rating: ${game.rating ? game.rating + "/5" : "not rated yet"}`;

  let notes = document.createElement("p");
  notes.className = "notes";
  notes.textContent = game.notes || "";

  let editBtn = document.createElement("button");
  editBtn.className = "btn btn-secondary";
  editBtn.textContent = "Edit";
  editBtn.addEventListener("click", function () {
    openEditForm(game);
  });

  let removeBtn = document.createElement("button");
  removeBtn.className = "btn btn-danger";
  removeBtn.textContent = "Remove";
  removeBtn.addEventListener("click", function () {
    removeGame(game);
  });

  card.appendChild(cover);
  card.appendChild(name);
  card.appendChild(details);
  card.appendChild(notes);
  card.appendChild(editBtn);
  card.appendChild(removeBtn);
  return card;
}

// fills the edit form with what's already saved so the user just changes what they want
function openEditForm(game) {
  document.querySelector("#editTitle").textContent = `Editing ${game.title}`;
  document.querySelector("#editId").value = game.id;
  document.querySelector("#editRating").value = game.rating || "";
  document.querySelector("#editNotes").value = game.notes || "";
  document.querySelector("#editFavorite").checked = game.is_favorite;
  document.querySelector("#editError").textContent = "";
  document.querySelector("#editSection").style.display = "block";
}

function closeEditForm() {
  document.querySelector("#editSection").style.display = "none";
}

async function saveChanges(event) {
  event.preventDefault();

  let error = document.querySelector("#editError");
  let id = document.querySelector("#editId").value;
  let rating = Number(document.querySelector("#editRating").value);
  let notes = document.querySelector("#editNotes").value.trim();
  let isFavorite = document.querySelector("#editFavorite").checked;
  error.textContent = "";
  error.style.color = "red";

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    error.textContent = "Pick a rating from 1 to 5";
    return;
  }
  if (notes.length > 300) {
    error.textContent = `Notes can be up to 300 characters (you have ${notes.length})`;
    return;
  }

  try {
    let response = await fetch(`/api/library/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rating: rating, notes: notes, is_favorite: isFavorite })
    });
    if (!response.ok) {
      throw new Error("update failed");
    }
  } catch (err) {
    error.textContent = "Couldn't save your changes, try again";
    return;
  }

  // update the copy on the page so we don't have to reload everything
  let game = library.find(entry => entry.id == id);
  game.rating = rating;
  game.notes = notes;
  game.is_favorite = isFavorite;

  closeEditForm();
  showLibrary();
}

async function removeGame(game) {
  if (!confirm(`Remove ${game.title} from your library?`)) {
    return;
  }

  try {
    let response = await fetch(`/api/library/${game.id}`, { method: "DELETE" });
    if (!response.ok) {
      throw new Error("delete failed");
    }
  } catch (err) {
    let message = document.querySelector("#libraryMessage");
    message.textContent = `Couldn't remove ${game.title}, try again`;
    message.style.color = "red";
    return;
  }

  library = library.filter(entry => entry.id != game.id);
  fillGenreMenu();
  showLibrary();
}
