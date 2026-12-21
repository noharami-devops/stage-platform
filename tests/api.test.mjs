import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const BASE_URL = process.env.BASE_URL;
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

if (!BASE_URL || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
  throw new Error("Missing test environment variables");
}

const suffix = randomUUID();
const password = `Test-${suffix}!`;

const student = {
  name: "Test Student",
  email: `student-${suffix}@example.com`,
  password,
  role: "STUDENT",
};

const company = {
  name: "Test Company",
  email: `company-${suffix}@example.com`,
  password,
  role: "COMPANY",
};

async function request(method, path, expectedStatus, body, token) {
  const headers = {};

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });

  assert.equal(
    response.status,
    expectedStatus,
    `${method} ${path}: expected ${expectedStatus}, got ${response.status}`,
  );

  return response.json();
}

test("StageConnect API integration tests", async (t) => {
  let studentToken;
  let companyToken;
  let adminToken;
  let offerId;
  let applicationId;
  let conventionId;

  const deadline = new Date(Date.now() + 30 * 86400000)
    .toISOString()
    .slice(0, 10);

  const offer = {
    title: `DevOps Internship ${suffix}`,
    description: "Automated integration test",
    location: "Casablanca",
    deadline,
  };

  async function step(name, fn) {
    const result = await t.test(name, fn);
    if (result === false) {
      throw new Error(`Failed step: ${name}`);
    }
  }

  await step("01 - Health check", async () => {
    const data = await request("GET", "/api/health", 200);
    assert.equal(data.status, "UP");
    assert.equal(data.database, "CONNECTED");
  });

  await step("02 - Unauthorized access", async () => {
    await request("GET", "/api/offers", 401);
  });

  await step("02b - Dashboard unauthorized", async () => {
    await request("GET", "/api/dashboard", 401);
    await request("GET", "/api/offers", 401, undefined, "invalid-token");
  });

  await step("03 - Student registration", async () => {
    const data = await request("POST", "/api/auth/register", 201, student);
    assert.equal(data.role, "STUDENT");
  });

  await step("04 - Company registration", async () => {
    const data = await request("POST", "/api/auth/register", 201, company);
    assert.equal(data.role, "COMPANY");
  });

  await step("05 - Admin registration forbidden", async () => {
    await request("POST", "/api/auth/register", 400, {
      ...student,
      email: `admin-${suffix}@example.com`,
      role: "ADMIN",
    });
  });

  await step("06 - Duplicate registration", async () => {
    await request("POST", "/api/auth/register", 409, student);
  });

  await step("07 - Invalid password", async () => {
    await request("POST", "/api/auth/login", 401, {
      email: student.email,
      password: "WrongPassword123!",
    });
  });

  await step("08 - Student login", async () => {
    const data = await request("POST", "/api/auth/login", 200, {
      email: student.email,
      password,
    });
    assert.equal(data.role, "STUDENT");
    assert.ok(data.token);
    studentToken = data.token;
  });

  await step("09 - Company login", async () => {
    const data = await request("POST", "/api/auth/login", 200, {
      email: company.email,
      password,
    });
    assert.equal(data.role, "COMPANY");
    assert.ok(data.token);
    companyToken = data.token;
  });

  await step("10 - Admin login", async () => {
    const data = await request("POST", "/api/auth/login", 200, {
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
    });
    assert.equal(data.role, "ADMIN");
    assert.ok(data.token);
    adminToken = data.token;
  });

  await step("11 - Student cannot publish offer", async () => {
    await request("POST", "/api/offers", 403, offer, studentToken);
  });

  await step("12 - Company publishes offer", async () => {
    const data = await request("POST", "/api/offers", 201, offer, companyToken);
    assert.ok(Number.isSafeInteger(data.id));
    offerId = data.id;
  });

  await step("13 - Company updates offer", async () => {
    await request(
      "PUT",
      `/api/offers/${offerId}`,
      200,
      { ...offer, title: "Updated DevOps Internship" },
      companyToken,
    );
  });

  await step("14 - Student lists offers", async () => {
    const data = await request(
      "GET",
      "/api/offers",
      200,
      undefined,
      studentToken,
    );
    assert.ok(Array.isArray(data));
    assert.ok(
      data.some(
        (o) => o.id === offerId && o.title === "Updated DevOps Internship",
      ),
    );
  });

  await step("14b - Offer filters preserve array contract", async () => {
    const rows = await request(
      "GET",
      "/api/offers?q=Updated%20DevOps%20Internship&location=Casablanca&status=open",
      200,
      undefined,
      studentToken,
    );
    assert.ok(Array.isArray(rows));
    assert.ok(rows.some((o) => o.id === offerId));
    assert.ok(
      rows.every(
        (o) =>
          o.location === "Casablanca" ||
          o.location.toLowerCase().includes("casablanca"),
      ),
    );
    await request(
      "GET",
      "/api/offers?status=invalid",
      400,
      undefined,
      studentToken,
    );
    await request("GET", "/api/offers?mine=true", 403, undefined, studentToken);
    const own = await request(
      "GET",
      "/api/offers?mine=true",
      200,
      undefined,
      companyToken,
    );
    assert.ok(own.some((o) => o.id === offerId));
    assert.ok(
      own.every(
        (o) => o.company_id === own.find((x) => x.id === offerId).company_id,
      ),
    );
  });

  await step("15 - Student submits application", async () => {
    const data = await request(
      "POST",
      "/api/applications",
      201,
      { offerId },
      studentToken,
    );
    assert.equal(data.status, "PENDING");
    applicationId = data.id;
  });

  await step("16 - Duplicate application rejected", async () => {
    await request("POST", "/api/applications", 409, { offerId }, studentToken);
  });

  await step("17 - Convention before acceptance rejected", async () => {
    await request(
      "POST",
      "/api/conventions",
      409,
      { applicationId },
      studentToken,
    );
  });

  await step("18 - Company lists applications", async () => {
    const data = await request(
      "GET",
      "/api/applications",
      200,
      undefined,
      companyToken,
    );
    assert.ok(
      data.some((a) => a.id === applicationId && a.status === "PENDING"),
    );
  });

  await step("19 - Company accepts application", async () => {
    const data = await request(
      "PATCH",
      `/api/applications/${applicationId}/status`,
      200,
      { status: "ACCEPTED" },
      companyToken,
    );
    assert.equal(data.status, "ACCEPTED");
  });

  await step("20 - Student requests convention", async () => {
    const data = await request(
      "POST",
      "/api/conventions",
      201,
      { applicationId },
      studentToken,
    );
    assert.equal(data.status, "PENDING");
    conventionId = data.id;
  });

  await step("21 - Duplicate convention rejected", async () => {
    await request(
      "POST",
      "/api/conventions",
      409,
      { applicationId },
      studentToken,
    );
  });

  await step("22 - Student cannot validate convention", async () => {
    await request(
      "PATCH",
      `/api/conventions/${conventionId}/status`,
      403,
      { status: "VALIDATED" },
      studentToken,
    );
  });

  await step("23 - Admin validates convention", async () => {
    const data = await request(
      "PATCH",
      `/api/conventions/${conventionId}/status`,
      200,
      { status: "VALIDATED" },
      adminToken,
    );
    assert.equal(data.status, "VALIDATED");
  });

  await step("24 - Student checks validated convention", async () => {
    const data = await request(
      "GET",
      "/api/conventions",
      200,
      undefined,
      studentToken,
    );
    assert.ok(
      data.some((c) => c.id === conventionId && c.status === "VALIDATED"),
    );
  });

  await step("24b - Dashboard permissions and counts", async () => {
    const studentStats = await request(
      "GET",
      "/api/dashboard",
      200,
      undefined,
      studentToken,
    );
    assert.equal(studentStats.role, "STUDENT");
    assert.equal(studentStats.applications.total, 1);
    assert.equal(studentStats.applications.accepted, 1);
    assert.equal(studentStats.conventions.validated, 1);
    assert.equal(studentStats.users, undefined);
    const companyStats = await request(
      "GET",
      "/api/dashboard",
      200,
      undefined,
      companyToken,
    );
    assert.equal(companyStats.offers.total, 1);
    assert.equal(companyStats.applications.accepted, 1);
    assert.equal(companyStats.conventions.validated, 1);
    assert.equal(companyStats.users, undefined);
    const adminStats = await request(
      "GET",
      "/api/dashboard",
      200,
      undefined,
      adminToken,
    );
    assert.ok(adminStats.users.total >= 3);
    assert.equal(
      adminStats.users.total,
      adminStats.users.students +
        adminStats.users.companies +
        adminStats.users.administrators,
    );
    assert.ok(adminStats.conventions.validated >= 1);
  });

  await step("24c - Terminal statuses cannot be changed", async () => {
    await request(
      "PATCH",
      `/api/applications/${applicationId}/status`,
      409,
      { status: "REJECTED" },
      companyToken,
    );
    await request(
      "PATCH",
      `/api/conventions/${conventionId}/status`,
      409,
      { status: "REJECTED" },
      adminToken,
    );
  });

  await step("25 - Offer with applications cannot be deleted", async () => {
    await request(
      "DELETE",
      `/api/offers/${offerId}`,
      409,
      undefined,
      companyToken,
    );
  });

  await step("26 - Delete unused offer", async () => {
    const data = await request(
      "POST",
      "/api/offers",
      201,
      { ...offer, title: "Temporary offer" },
      companyToken,
    );

    await request(
      "DELETE",
      `/api/offers/${data.id}`,
      200,
      undefined,
      companyToken,
    );
  });
});
