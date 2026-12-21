import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { RowDataPacket, ResultSetHeader } from "mysql2";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const user = await getAuthUser(request);

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    if (user.role !== "STUDENT") {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { offerId } = body ?? {};

    if (
      typeof offerId !== "number" ||
      !Number.isSafeInteger(offerId) ||
      offerId <= 0
    ) {
      return NextResponse.json(
        { error: "Invalid offer ID" },
        { status: 400 }
      );
    }

    const [offers] = await pool.execute<RowDataPacket[]>(
      `SELECT id,
              deadline >= UTC_DATE() AS is_open
       FROM offers WHERE id = ?`,
      [offerId]
    );

    if (offers.length === 0) {
      return NextResponse.json(
        { error: "Offer not found" },
        { status: 404 }
      );
    }

    if (!offers[0].is_open) {
      return NextResponse.json(
        { error: "Application deadline exceeded" },
        { status: 400 }
      );
    }

    const [result] = await pool.execute<ResultSetHeader>(
      `INSERT INTO applications
       (student_id, offer_id, status)
       VALUES (?, ?, 'PENDING')`,
      [user.id, offerId]
    );

    return NextResponse.json(
      {
        message: "Application submitted successfully",
        id: result.insertId,
        status: "PENDING"
      },
      { status: 201 }
    );

  } catch (error) {
    if ((error as { code?: string }).code === "ER_DUP_ENTRY") {
      return NextResponse.json(
        { error: "You have already applied to this offer" },
        { status: 409 }
      );
    }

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

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    let query = `
      SELECT
        a.id,
        a.student_id,
        a.offer_id,
        a.status,
        s.name AS student_name,
        s.email AS student_email,
        o.title AS offer_title,
        o.location,
        o.company_id,
        c.name AS company_name
      FROM applications a
      JOIN users s ON a.student_id = s.id
      JOIN offers o ON a.offer_id = o.id
      JOIN users c ON o.company_id = c.id
    `;

    const params: number[] = [];

    if (user.role === "STUDENT") {
      query += " WHERE a.student_id = ?";
      params.push(user.id);
    } else if (user.role === "COMPANY") {
      query += " WHERE o.company_id = ?";
      params.push(user.id);
    } else if (user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 }
      );
    }

    query += " ORDER BY a.id DESC";

    const [applications] = await pool.execute(
      query,
      params
    );

    return NextResponse.json(applications);

  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
