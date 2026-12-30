CREATE TABLE projects (
  sort_order  INTEGER NOT NULL UNIQUE,
  title       TEXT NOT NULL,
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
