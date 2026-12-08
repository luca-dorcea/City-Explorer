-- Structura și datele inițiale ale bazei: 5 tabele legate între ele.
-- Containerul îl rulează singur, la prima pornire.
-- Se poate rula oricând din DataGrip: șterge tabelele și le creează la loc.
--
--   users 1 --- n sesiuni      (un cont poate fi deschis în mai multe browsere)
--   users 1 --- n destinatii   (cine a adăugat destinația)
--   users 1 --- n jurnal       (cine a făcut cererea)
--   tari  1 --- n destinatii   (numele țării este scris o singură dată)

SET NAMES utf8mb4;

-- întâi tabelele care au chei străine, apoi cele spre care arată ele
DROP TABLE IF EXISTS jurnal;
DROP TABLE IF EXISTS sesiuni;
DROP TABLE IF EXISTS destinatii;
DROP TABLE IF EXISTS tari;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(150) NOT NULL UNIQUE,
  parola_hash VARCHAR(255) NOT NULL,
  -- autentificarea în doi pași: secretul împărțit cu aplicația de pe telefon
  secret_2fa VARCHAR(64) NULL,
  activ_2fa BOOLEAN NOT NULL DEFAULT FALSE,
  -- intervalul de 30 s al ultimului cod acceptat: un cod nu se folosește de două ori
  ultim_interval_2fa INT UNSIGNED NULL,
  creat_la DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE tari (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nume VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE destinatii (
  id INT AUTO_INCREMENT PRIMARY KEY,
  oras VARCHAR(100) NOT NULL,
  tara_id INT NOT NULL,
  zile INT NOT NULL,
  vizitat BOOLEAN NOT NULL DEFAULT FALSE,
  -- NULL: destinațiile inițiale, care nu au fost adăugate de nimeni
  user_id INT NULL,
  FOREIGN KEY (tara_id) REFERENCES tari (id),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
);

-- sesiunile deschise: la ieșirea din cont rândul se șterge, iar tokenul nu mai este acceptat
CREATE TABLE sesiuni (
  id CHAR(36) PRIMARY KEY,
  user_id INT NOT NULL,
  creat_la DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expira_la DATETIME NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE jurnal (
  id INT AUTO_INCREMENT PRIMARY KEY,
  metoda VARCHAR(10) NOT NULL,
  cale VARCHAR(255) NOT NULL,
  status INT NOT NULL,
  durata_ms INT NOT NULL,
  -- NULL: vizitator sau cerere fără token
  user_id INT NULL,
  creat_la DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
);

INSERT INTO tari (id, nume) VALUES
  (1, 'Portugalia'),
  (2, 'România'),
  (3, 'Japonia');

INSERT INTO destinatii (oras, tara_id, zile, vizitat) VALUES
  ('Lisabona',    1, 4, FALSE),
  ('Cluj-Napoca', 2, 2, TRUE),
  ('Porto',       1, 3, FALSE),
  ('Brașov',      2, 2, TRUE),
  ('Kyoto',       3, 6, FALSE),
  ('Tokyo',       3, 5, FALSE);
