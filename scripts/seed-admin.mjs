
import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";

const connection = await mysql.createConnection({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,

  allowPublicKeyRetrieval:
    process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === "true",
});

try {
  const name = process.env.ADMIN_NAME;
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!name || !email || !password ||
      password.length < 8 ||
      password === "change_me" ||
      Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("Invalid administrator configuration");
  }

  const [users] = await connection.execute(
    "SELECT id, role FROM users WHERE email = ?",
    [email]
  );

  if (users.length > 0) {
    if (users[0].role !== "ADMIN") {
      throw new Error("Email already used by a non-admin account");
    }

    console.log("Administrator already exists.");
  } else {
    const hashedPassword = await bcrypt.hash(password, 12);

    await connection.execute(
      "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)",
      [name, email, hashedPassword, "ADMIN"]
    );

    console.log("Administrator created successfully.");
    console.log("Email:", email);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await connection.end();
}
