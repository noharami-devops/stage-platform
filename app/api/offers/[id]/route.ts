import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getAuthUser } from "@/lib/auth";
import { RowDataPacket, ResultSetHeader } from "mysql2";

type Context = {
  params: Promise<{ id: string }>;
};

interface OfferRow extends RowDataPacket {
  id: number;
  company_id: number;
}

async function checkOwnership(request: Request, id: number) {
  const user = await getAuthUser(request);

  if (!user) {
    return { error: "Unauthorized", status: 401 };
  }

  if (user.role !== "COMPANY") {
    return { error: "Forbidden", status: 403 };
  }

  if (!Number.isSafeInteger(id) || id <= 0) {
    return { error: "Invalid offer ID", status: 400 };
  }

  const [rows] = await pool.execute<OfferRow[]>(
    "SELECT id, company_id FROM offers WHERE id = ?",
    [id]
  );

  if (rows.length === 0) {
    return { error: "Offer not found", status: 404 };
  }

  if (rows[0].company_id !== user.id) {
    return { error: "Forbidden", status: 403 };
  }

  return { user };
}

export async function PUT(
  request: Request,
  context: Context
) {
  try {
    const { id } = await context.params;
    const offerId = Number(id);

    const access = await checkOwnership(request, offerId);

    if (!access.user) {
      return NextResponse.json(
        { error: access.error },
        { status: access.status }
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
      `UPDATE offers
       SET title = ?, description = ?,
           location = ?, deadline = ?
       WHERE id = ? AND company_id = ?`,
      [
        title.trim(),
        description.trim(),
        location.trim(),
        deadline,
        offerId,
        access.user.id
      ]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: "Offer not found or unchanged" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: "Offer updated successfully",
      id: offerId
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

export async function DELETE(
  request: Request,
  context: Context
) {
  try {
    const { id } = await context.params;
    const offerId = Number(id);

    const access = await checkOwnership(request, offerId);

    if (!access.user) {
      return NextResponse.json(
        { error: access.error },
        { status: access.status }
      );
    }

    const [result] = await pool.execute<ResultSetHeader>(
      "DELETE FROM offers WHERE id = ? AND company_id = ?",
      [offerId, access.user.id]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: "Offer not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: "Offer deleted successfully"
    });

  } catch (error) {
    if (
      (error as { code?: string }).code ===
      "ER_ROW_IS_REFERENCED_2"
    ) {
      return NextResponse.json(
        { error: "Cannot delete an offer with applications" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
