import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { ResultSetHeader } from "mysql2";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const [offers] = await pool.execute(`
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
      ORDER BY o.id DESC
    `);

    return NextResponse.json(offers);

  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    if (user.role !== "COMPANY") {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { title, description, location, deadline } = body ?? {};

    if (
      typeof title !== "string" ||
      typeof description !== "string" ||
      typeof location !== "string" ||
      typeof deadline !== "string" ||
      !title.trim() ||
      !description.trim() ||
      !location.trim() ||
      title.trim().length > 150 ||
      location.trim().length > 100 ||
      Buffer.byteLength(description, "utf8") > 65535
    ) {
      return NextResponse.json(
        { error: "Invalid offer data" },
        { status: 400 }
      );
    }

    const date = new Date(deadline);

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(deadline) ||
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== deadline ||
      deadline < new Date().toISOString().slice(0, 10)
    ) {
      return NextResponse.json(
        { error: "Invalid deadline" },
        { status: 400 }
      );
    }

    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO offers
       (title, description, location, deadline, company_id)
       VALUES (?, ?, ?, ?, ?)`,
      [
        title.trim(),
        description.trim(),
        location.trim(),
        deadline,
        user.id
      ]
    );

    return NextResponse.json(
      {
        message: "Offer created successfully",
        id: result.insertId
      },
      { status: 201 }
    );

  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Invalid JSON" },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
