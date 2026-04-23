-- =========================================
-- StoryShelf Database
-- =========================================

CREATE DATABASE IF NOT EXISTS storyshelf_db 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

USE storyshelf_db;

-- =========================================
-- USERS TABLE
-- =========================================

CREATE TABLE IF NOT EXISTS users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    fullName VARCHAR(100) NOT NULL,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    avatar VARCHAR(255) DEFAULT '../assets/images/default-avatar.png',
    cover VARCHAR(255) DEFAULT '../assets/images/default-cover.jpg',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- =========================================
-- ADMINS TABLE
-- =========================================

CREATE TABLE IF NOT EXISTS admins (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- =========================================
-- STORIES TABLE
-- =========================================

CREATE TABLE IF NOT EXISTS stories (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255),
    genre VARCHAR(100),
    description TEXT,
    status VARCHAR(50),
    chapters TEXT,
    image VARCHAR(255)
) ENGINE=InnoDB;

-- =========================================
-- CHAPTERS TABLE
-- =========================================

CREATE TABLE IF NOT EXISTS chapters (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    story_id INT UNSIGNED NOT NULL,
    chapter_number INT UNSIGNED NOT NULL,
    content LONGTEXT NOT NULL,
    CONSTRAINT fk_story_chapter
        FOREIGN KEY (story_id) 
        REFERENCES stories(id)
        ON DELETE CASCADE
) ENGINE=InnoDB;

-- =========================================
-- USER LIBRARY TABLE
-- =========================================

CREATE TABLE IF NOT EXISTS library (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    story_id INT UNSIGNED NOT NULL,
    CONSTRAINT fk_library_user
        FOREIGN KEY (user_id) 
        REFERENCES users(id)
        ON DELETE CASCADE,
    CONSTRAINT fk_library_story
        FOREIGN KEY (story_id)
        REFERENCES stories(id)
        ON DELETE CASCADE,
    UNIQUE KEY user_story (user_id, story_id)
) ENGINE=InnoDB;

-- =========================================
-- DEFAULT ADMIN ACCOUNT
-- username: admin
-- password: admin123
-- =========================================

INSERT IGNORE INTO admins (username,password,email)
VALUES ('admin','admin123','admin@storyshelf.com');

