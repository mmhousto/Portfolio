CREATE TABLE IF NOT EXISTS projects (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  sort_order  INT NOT NULL DEFAULT 0,
  title       VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  built_with  VARCHAR(255) NOT NULL,
  image       VARCHAR(120) NOT NULL COMMENT 'File name inside public/images',
  url         VARCHAR(255) NULL COMMENT 'Live site; NULL hides the Visit button',
  repo_url    VARCHAR(255) NULL COMMENT 'Source code; NULL hides the Code button'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS about_lines (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  sort_order INT NOT NULL DEFAULT 0,
  body       VARCHAR(500) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
