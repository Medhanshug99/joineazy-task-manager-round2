-- Migration: 002_courses_and_individual_assignments
-- Description: Add courses, enrollments, individual assignments, and group leaders

CREATE TABLE courses (
    id SERIAL PRIMARY KEY,
    name VARCHAR NOT NULL,
    description TEXT,
    professor_id INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE enrollments (
    id SERIAL PRIMARY KEY,
    course_id INTEGER REFERENCES courses(id) ON DELETE CASCADE,
    student_id INTEGER REFERENCES users(id),
    enrolled_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(course_id, student_id)
);

ALTER TABLE assignments
    ADD COLUMN course_id INTEGER REFERENCES courses(id),
    ADD COLUMN submission_type VARCHAR CHECK (submission_type IN ('individual','group')) DEFAULT 'group';

-- Update assignments.target_type CHECK to also allow NULL (for individual assignments)
ALTER TABLE assignments DROP CONSTRAINT IF EXISTS assignments_target_type_check;
ALTER TABLE assignments ADD CONSTRAINT assignments_target_type_check
    CHECK (target_type IN ('all','specific') OR target_type IS NULL);

ALTER TABLE group_members
    ADD COLUMN is_leader BOOLEAN DEFAULT FALSE;

ALTER TABLE submissions
    ADD COLUMN student_id INTEGER REFERENCES users(id),
    ALTER COLUMN group_id DROP NOT NULL,
    ADD CONSTRAINT check_submission_target CHECK (
        (group_id IS NOT NULL AND student_id IS NULL) OR
        (group_id IS NULL AND student_id IS NOT NULL)
    );

-- Drop old UNIQUE constraint; replace with two partial unique indexes
ALTER TABLE submissions DROP CONSTRAINT submissions_assignment_id_group_id_key;

CREATE UNIQUE INDEX idx_submissions_group ON submissions(assignment_id, group_id) WHERE group_id IS NOT NULL;
CREATE UNIQUE INDEX idx_submissions_student ON submissions(assignment_id, student_id) WHERE student_id IS NOT NULL;

-- Seed 2 sample courses — wrapped so it silently skips if no admin exists yet
DO $seed$
DECLARE
    admin_id INTEGER;
BEGIN
    SELECT id INTO admin_id FROM users WHERE role = 'admin' ORDER BY id LIMIT 1;
    IF admin_id IS NOT NULL THEN
        INSERT INTO courses (name, description, professor_id) VALUES
            ('Data Structures & Algorithms', 'Core computer science concepts: sorting, trees, graphs, and complexity analysis.', admin_id),
            ('Web Development Fundamentals', 'Introduction to full-stack web development with HTML, CSS, JavaScript, and REST APIs.', admin_id);
    END IF;
END $seed$;
