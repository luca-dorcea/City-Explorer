-- Structura și datele inițiale ale bazei city_explorer: 5 tabele legate între ele
-- și tabela orase, din exemplele laboratorului 5.
-- Containerul îl rulează singur, la prima pornire.
-- Se poate rula oricând din DataGrip: șterge tabelele și le creează la loc.
--
--   utilizatori 1 --- n sesiuni      (un cont poate fi deschis în mai multe browsere)
--   utilizatori 1 --- n destinatii   (cine a adăugat destinația)
--   utilizatori 1 --- n jurnal       (cine a făcut cererea)
--   tari        1 --- n destinatii   (numele țării este scris o singură dată)

SET NAMES utf8mb4;

-- întâi tabelele care au chei străine, apoi cele spre care arată ele
DROP TABLE IF EXISTS jurnal;
DROP TABLE IF EXISTS sesiuni;
DROP TABLE IF EXISTS destinatii;
DROP TABLE IF EXISTS tari;
DROP TABLE IF EXISTS utilizatori;
DROP TABLE IF EXISTS orase;

CREATE TABLE orase (
  id INT AUTO_INCREMENT PRIMARY KEY,
  oras VARCHAR(100) NOT NULL,
  tara VARCHAR(100) NOT NULL,
  pret INT NOT NULL
);

INSERT INTO orase (oras, tara, pret) VALUES
  ('Madrid',    'Spania',  520),
  ('Barcelona', 'Spania',  480),
  ('Praga',     'Cehia',   310),
  ('Viena',     'Austria', 390);

CREATE TABLE utilizatori (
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
  utilizator_id INT NULL,
  FOREIGN KEY (tara_id) REFERENCES tari (id),
  FOREIGN KEY (utilizator_id) REFERENCES utilizatori (id) ON DELETE SET NULL
);

-- sesiunile deschise: la ieșirea din cont rândul se șterge, iar tokenul nu mai este acceptat
CREATE TABLE sesiuni (
  id CHAR(36) PRIMARY KEY,
  utilizator_id INT NOT NULL,
  creat_la DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expira_la DATETIME NOT NULL,
  FOREIGN KEY (utilizator_id) REFERENCES utilizatori (id) ON DELETE CASCADE
);

CREATE TABLE jurnal (
  id INT AUTO_INCREMENT PRIMARY KEY,
  metoda VARCHAR(10) NOT NULL,
  cale VARCHAR(255) NOT NULL,
  status INT NOT NULL,
  durata_ms INT NOT NULL,
  -- NULL: vizitator sau cerere fără token
  utilizator_id INT NULL,
  creat_la DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (utilizator_id) REFERENCES utilizatori (id) ON DELETE SET NULL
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
