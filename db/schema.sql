CREATE TABLE projects (
  sort_order  INTEGER NOT NULL UNIQUE,
  title       TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  built_with  TEXT,
  image       TEXT NOT NULL, -- file name inside site/images
  url         TEXT CHECK (url LIKE 'https://%'),
  repo_url    TEXT CHECK (repo_url LIKE 'https://%')
);

CREATE TABLE about_lines (
  sort_order INTEGER NOT NULL UNIQUE,
  body       TEXT NOT NULL
);

-- Games with a booth in the arcade (site/arcade).
CREATE TABLE games (
  project_title TEXT PRIMARY KEY REFERENCES projects (title),
  slug          TEXT NOT NULL UNIQUE,
  booth         INTEGER NOT NULL UNIQUE CHECK (booth BETWEEN 1 AND 6), -- clockwise from the back wall
  play_url      TEXT CHECK (play_url LIKE 'https://%'), -- the browser build; NULL plays demos/<slug>.js
  offer         TEXT NOT NULL, -- what pressing Play gives you
  controls      TEXT NOT NULL,
  store_label   TEXT NOT NULL,
  store_url     TEXT NOT NULL CHECK (store_url LIKE 'https://%')
);
