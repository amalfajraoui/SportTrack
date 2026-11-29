-- =====================================
-- SPORTTRACK DATABASE
-- =====================================

-- 1. USERS
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. ACTIVITY TYPES
CREATE TABLE IF NOT EXISTS activity_types (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL
);

-- 3. ACTIVITIES
CREATE TABLE IF NOT EXISTS activities (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    activity_type_id INTEGER NOT NULL,
    activity_date TIMESTAMP NOT NULL,
    duration INTEGER NOT NULL,
    distance DECIMAL(8,2),
    calories INTEGER,
    comment TEXT,
    photo_url TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_activity_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_activity_type
        FOREIGN KEY (activity_type_id)
        REFERENCES activity_types(id)
);

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_activities_user
ON activities(user_id);

CREATE INDEX IF NOT EXISTS idx_activities_date
ON activities(activity_date);

-- INITIAL ACTIVITY TYPES
INSERT INTO activity_types (name)
VALUES
    ('Course'),
    ('Marche'),
    ('Vélo'),
    ('Natation'),
    ('Fitness')
ON CONFLICT (name) DO NOTHING;