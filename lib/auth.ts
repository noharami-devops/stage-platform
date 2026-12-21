import { SignJWT, jwtVerify } from "jose";

export type Role = "STUDENT" | "COMPANY" | "ADMIN";

export type AuthUser = {
  id: number;
  email: string;
  role: Role;
};

function getSecret() {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("Invalid JWT_SECRET");
  }

  return new TextEncoder().encode(secret);
}

export async function generateToken(user: AuthUser) {
  return new SignJWT({
    id: user.id,
    email: user.email,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(getSecret());
}

export async function verifyToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, getSecret(), {
      algorithms: ["HS256"],
      requiredClaims: ["exp", "iat", "id", "email", "role"],
    });

    const { id, email, role } = payload;
    if (
      typeof id !== "number" ||
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      typeof email !== "string" ||
      !email.trim() ||
      (role !== "STUDENT" && role !== "COMPANY" && role !== "ADMIN")
    )
      return null;
    return { id, email, role } satisfies AuthUser;
  } catch {
    return null;
  }
}

export async function getAuthUser(request: Request) {
  const authorization = request.headers.get("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return null;
  }

  const token = authorization.substring(7);

  return verifyToken(token);
}
