import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { RowDataPacket, ResultSetHeader } from "mysql2";

type Context = {
  params: Promise<{ id: string }>;
};

interface ApplicationRow extends RowDataPacket {
  id: number;
  status: string;
  company_id: number;
}

export async function PATCH(
  request: Request,
  context: Context
) {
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

    const { id } = await context.params;
    const applicationId = Number(id);

    if (
      !Number.isSafeInteger(applicationId) ||
      applicationId <= 0
    ) {
      return NextResponse.json(
        { error: "Invalid application ID" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { status } = body ?? {};

    if (
      status !== "ACCEPTED" &&
      status !== "REJECTED"
    ) {
      return NextResponse.json(
        { error: "Invalid status" },
        { status: 400 }
      );
    }

    const [rows] = await pool.execute<ApplicationRow[]>(
      `SELECT a.id, a.status, o.company_id
       FROM applications a
       JOIN offers o ON a.offer_id = o.id
       WHERE a.id = ?`,
      [applicationId]
    );

    if (rows.length === 0) {
      return NextResponse.json(
        { error: "Application not found" },
        { status: 404 }
      );
    }

    if (rows[0].company_id !== user.id) {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 }
      );
    }

    if (rows[0].status !== "PENDING") {
      return NextResponse.json(
        { error: "Application already processed" },
        { status: 409 }
      );
    }

    const [result] = await pool.execute<ResultSetHeader>(
      `UPDATE applications a
       JOIN offers o ON a.offer_id = o.id
       SET a.status = ?
       WHERE a.id = ?
       AND o.company_id = ?
       AND a.status = 'PENDING'`,
      [status, applicationId, user.id]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: "Application cannot be updated" },
        { status: 409 }
      );
    }

    return NextResponse.json({
      message: "Application status updated successfully",
      id: applicationId,
      status
    });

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
