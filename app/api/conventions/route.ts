import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { RowDataPacket, ResultSetHeader } from "mysql2";

export const dynamic = "force-dynamic";

interface ApplicationRow extends RowDataPacket {
  id: number;
  student_id: number;
  status: string;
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

    if (user.role !== "STUDENT") {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { applicationId } = body ?? {};

    if (
      typeof applicationId !== "number" ||
      !Number.isSafeInteger(applicationId) ||
      applicationId <= 0
    ) {
      return NextResponse.json(
        { error: "Invalid application ID" },
        { status: 400 }
      );
    }

    const [applications] =
      await pool.execute<ApplicationRow[]>(
        `SELECT id, student_id, status
         FROM applications
         WHERE id = ?`,
        [applicationId]
      );

    if (applications.length === 0) {
      return NextResponse.json(
        { error: "Application not found" },
        { status: 404 }
      );
    }

    const application = applications[0];

    if (application.student_id !== user.id) {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 }
      );
    }

    if (application.status !== "ACCEPTED") {
      return NextResponse.json(
        { error: "Application must be accepted first" },
        { status: 409 }
      );
    }

    const [result] =
      await pool.execute<ResultSetHeader>(
        `INSERT INTO conventions
         (application_id, status)
         VALUES (?, 'PENDING')`,
        [applicationId]
      );

    return NextResponse.json(
      {
        message: "Convention requested successfully",
        id: result.insertId,
        status: "PENDING"
      },
      { status: 201 }
    );

  } catch (error) {
    if ((error as { code?: string }).code === "ER_DUP_ENTRY") {
      return NextResponse.json(
        { error: "Convention already exists" },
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
        cv.id,
        cv.application_id,
        cv.status,
        a.student_id,
        a.offer_id,
        s.name AS student_name,
        s.email AS student_email,
        o.title AS offer_title,
        o.location,
        o.company_id,
        c.name AS company_name
      FROM conventions cv
      JOIN applications a
        ON cv.application_id = a.id
      JOIN users s
        ON a.student_id = s.id
      JOIN offers o
        ON a.offer_id = o.id
      JOIN users c
        ON o.company_id = c.id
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

    query += " ORDER BY cv.id DESC";

    const [conventions] = await pool.execute(
      query,
      params
    );

    return NextResponse.json(conventions);

  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
