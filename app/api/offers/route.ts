import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { validateOffer } from "@/lib/validation";
import { getAuthUser } from "@/lib/auth";
import { ResultSetHeader } from "mysql2";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const filters = new URL(request.url).searchParams;
    const q = (filters.get("q") || "").trim();
    const location = (filters.get("location") || "").trim();
    const status = filters.get("status");
    const mine = filters.get("mine");
    if (
      q.length > 150 ||
      location.length > 100 ||
      (status && !["open", "expired"].includes(status)) ||
      (mine && mine !== "true")
    ) {
      return NextResponse.json({ error: "Invalid filters" }, { status: 400 });
    }
    if (mine === "true" && user.role !== "COMPANY") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const where: string[] = [];
    const params: (string | number)[] = [];
    if (q) {
      where.push(
        "(LOCATE(?, o.title) > 0 OR LOCATE(?, o.description) > 0 OR LOCATE(?, u.name) > 0)",
      );
      params.push(q, q, q);
    }
    if (location) {
      where.push("LOCATE(?, o.location) > 0");
      params.push(location);
    }
    if (status === "open") where.push("o.deadline >= UTC_DATE()");
    if (status === "expired") where.push("o.deadline < UTC_DATE()");
    if (mine === "true") {
      where.push("o.company_id = ?");
      params.push(user.id);
    }
    const [offers] = await pool.execute(
      `
      SELECT
        o.id,
        o.title,
        o.description,
        o.location,
        DATE_FORMAT(o.deadline, '%Y-%m-%d') AS deadline,
        o.company_id,
        u.name AS company_name
      FROM offers o
      JOIN users u ON o.company_id = u.id
      ${where.length ? "WHERE " + where.join(" AND ") : ""}
      ORDER BY o.id DESC
    `,
      params,
    );

    return NextResponse.json(offers);
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (user.role !== "COMPANY") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const validated = validateOffer(await request.json());
    if (!validated.value) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }
    const { title, description, location, deadline } = validated.value;

    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO offers
       (title, description, location, deadline, company_id)
       VALUES (?, ?, ?, ?, ?)`,
      [title.trim(), description.trim(), location.trim(), deadline, user.id],
    );

    return NextResponse.json(
      {
        message: "Offer created successfully",
        id: result.insertId,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
