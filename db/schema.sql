-- Game Vault database

DROP TABLE IF EXISTS library;
DROP TABLE IF EXISTS games;
DROP TABLE IF EXISTS users;

-- users
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL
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
  status ENUM('Want to Play', 'Playing', 'Played', 'Completed', 'Dropped') NOT NULL DEFAULT 'Want to Play',
  rating TINYINT NULL,
  notes TEXT NULL,
  is_favorite TINYINT(1) NOT NULL DEFAULT 0,
  CONSTRAINT chk_rating CHECK (rating BETWEEN 1 AND 5),
  CONSTRAINT uq_user_game UNIQUE (user_id, game_id),
  CONSTRAINT fk_library_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_library_game FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
);

-- test data (every test user's password is: password123)
INSERT INTO users (username, password_hash) VALUES
  ('ariya',   '$2b$10$vTkanZQ06fgEQrbtRY.67OdqWzbIigoTsZDrSq9h6vjRf3ugqmo8C'),
  ('michael', '$2b$10$vTkanZQ06fgEQrbtRY.67OdqWzbIigoTsZDrSq9h6vjRf3ugqmo8C'),
  ('anthony', '$2b$10$vTkanZQ06fgEQrbtRY.67OdqWzbIigoTsZDrSq9h6vjRf3ugqmo8C'),
  ('grayson', '$2b$10$vTkanZQ06fgEQrbtRY.67OdqWzbIigoTsZDrSq9h6vjRf3ugqmo8C');

INSERT INTO games (igdb_id, title, cover_url, genre) VALUES
  (119133, 'Elden Ring', 'https://images.igdb.com/igdb/image/upload/t_thumb/co4jni.jpg', 'Role-playing (RPG)'),
  (119171, 'Baldur''s Gate 3', 'https://images.igdb.com/igdb/image/upload/t_thumb/co670h.jpg', 'Role-playing (RPG)'),
  (119388, 'The Legend of Zelda: Tears of the Kingdom', 'https://images.igdb.com/igdb/image/upload/t_thumb/co5vmg.jpg', 'Adventure'),
  (25076, 'Red Dead Redemption 2', 'https://images.igdb.com/igdb/image/upload/t_thumb/co1q1f.jpg', 'Shooter'),
  (112875, 'God of War Ragnarok', 'https://images.igdb.com/igdb/image/upload/t_thumb/coba3d.jpg', 'Adventure');

INSERT INTO library (user_id, game_id, status, rating, notes, is_favorite) VALUES
  (1, 1, 'Playing', 5, 'Best open world I have played.', 1),
  (1, 4, 'Completed', 4, 'Story is amazing, slow start.', 0),
  (1, 5, 'Want to Play', NULL, NULL, 0),
  (2, 2, 'Playing', 5, 'So many choices.', 1),
  (3, 3, 'Dropped', 4, NULL, 0); 