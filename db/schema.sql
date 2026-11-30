-- Game Vault database

DROP TABLE IF EXISTS library;
DROP TABLE IF EXISTS games;
DROP TABLE IF EXISTS users;

-- users
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE
);

-- games
CREATE TABLE games (
  id INT AUTO_INCREMENT PRIMARY KEY,
  igdb_id INT NOT NULL UNIQUE,
  title VARCHAR(150) NOT NULL,
  cover_url VARCHAR(255) NULL,
  genre VARCHAR(50) NULL
);

-- library
CREATE TABLE library (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  game_id INT NOT NULL,
  rating TINYINT NULL,
  notes TEXT NULL,
  is_favorite TINYINT(1) NOT NULL DEFAULT 0,
  CONSTRAINT chk_rating CHECK (rating BETWEEN 1 AND 5),
  CONSTRAINT uq_user_game UNIQUE (user_id, game_id),
  CONSTRAINT fk_library_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_library_game FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
);

-- test data
INSERT INTO users (username) VALUES
  ('ariya'), ('michael'), ('anthony'), ('grayson');

INSERT INTO games (igdb_id, title, cover_url, genre) VALUES
  (119133, 'Elden Ring', NULL, 'Role-playing (RPG)'),
  (119171, 'Baldur''s Gate 3', NULL, 'Role-playing (RPG)'),
  (119388, 'The Legend of Zelda: Tears of the Kingdom', NULL, 'Adventure'),
  (25076, 'Red Dead Redemption 2', NULL, 'Shooter'),
  (112875, 'God of War Ragnarok', NULL, 'Adventure');

INSERT INTO library (user_id, game_id, rating, notes, is_favorite) VALUES
  (1, 1, 5, 'Best open world I have played.', 1),
  (1, 4, 4, 'Story is amazing, slow start.', 0),
  (1, 5, NULL, NULL, 0),
  (2, 2, 5, 'So many choices.', 1),
  (3, 3, 4, NULL, 0);
  