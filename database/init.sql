CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100),
    email VARCHAR(150) UNIQUE,
    password VARCHAR(255),
    role ENUM('STUDENT','COMPANY','ADMIN') NOT NULL
);

CREATE TABLE IF NOT EXISTS offers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(150),
    description TEXT,
    location VARCHAR(100),
    deadline DATE,
    company_id INT NOT NULL,
    FOREIGN KEY(company_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS applications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    offer_id INT NOT NULL,
    status ENUM('PENDING','ACCEPTED','REJECTED')
        DEFAULT 'PENDING',
    UNIQUE(student_id,offer_id),
    FOREIGN KEY(student_id) REFERENCES users(id),
    FOREIGN KEY(offer_id) REFERENCES offers(id)
);

CREATE TABLE IF NOT EXISTS conventions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    application_id INT UNIQUE,
    status ENUM('PENDING','VALIDATED','REJECTED')
        DEFAULT 'PENDING',
    FOREIGN KEY(application_id) REFERENCES applications(id)
);
