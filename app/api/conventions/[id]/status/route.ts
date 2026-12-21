import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { RowDataPacket, ResultSetHeader } from "mysql2";

type Context = {
  params: Promise<{ id: string }>;
};

interface ConventionRow extends RowDataPacket {
  id: number;
  status: string;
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

    if (user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const conventionId = Number(id);

    if (
      !Number.isSafeInteger(conventionId) ||
      conventionId <= 0
    ) {
      return NextResponse.json(
        { error: "Invalid convention ID" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { status } = body ?? {};

    if (
      status !== "VALIDATED" &&
      status !== "REJECTED"
    ) {
      return NextResponse.json(
        { error: "Invalid status" },
        { status: 400 }
      );
    }

    const [rows] =
      await pool.execute<ConventionRow[]>(
        "SELECT id, status FROM conventions WHERE id = ?",
        [conventionId]
      );

    if (rows.length === 0) {
      return NextResponse.json(
        { error: "Convention not found" },
        { status: 404 }
      );
    }

    if (rows[0].status !== "PENDING") {
      return NextResponse.json(
        { error: "Convention already processed" },
        { status: 409 }
      );
    }

    const [result] =
      await pool.execute<ResultSetHeader>(
        `UPDATE conventions
         SET status = ?
         WHERE id = ?
         AND status = 'PENDING'`,
        [status, conventionId]
      );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: "Convention cannot be updated" },
        { status: 409 }
      );
    }

    return NextResponse.json({
      message: "Convention status updated successfully",
      id: conventionId,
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
