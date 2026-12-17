import { NextResponse } from "next/server";
import pool from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await pool.query("SELECT 1");

    return NextResponse.json({
      status: "UP",
      application: "stage-platform",
      database: "CONNECTED",
    });
  } catch {
    return NextResponse.json(
      {
        status: "DOWN",
        application: "stage-platform",
        database: "DISCONNECTED",
      },
      { status: 503 }
    );
  }
}
