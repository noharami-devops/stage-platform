import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import pool from "@/lib/db";
import { getAuthUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await getAuthUser(request);
    if (!user)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const ownOffer = user.role === "COMPANY" ? " WHERE o.company_id = ?" : "";
    const ownActivity =
      user.role === "COMPANY"
        ? " WHERE o.company_id = ?"
        : user.role === "STUDENT"
          ? " WHERE a.student_id = ?"
          : "";
    const offerParams = ownOffer ? [user.id] : [];
    const activityParams = ownActivity ? [user.id] : [];
    const [[offers], [applications], [conventions]] = await Promise.all([
      pool.execute<RowDataPacket[]>(
        `SELECT COUNT(*) total,
        COALESCE(SUM(o.deadline >= UTC_DATE()),0) AS \`open\`,
        COALESCE(SUM(o.deadline < UTC_DATE()),0) AS expired FROM offers o${ownOffer}`,
        offerParams,
      ),
      pool.execute<RowDataPacket[]>(
        `SELECT COUNT(*) total,
        COALESCE(SUM(a.status='PENDING'),0) pending,
        COALESCE(SUM(a.status='ACCEPTED'),0) accepted,
        COALESCE(SUM(a.status='REJECTED'),0) rejected
        FROM applications a JOIN offers o ON o.id=a.offer_id${ownActivity}`,
        activityParams,
      ),
      pool.execute<RowDataPacket[]>(
        `SELECT COUNT(*) total,
        COALESCE(SUM(cv.status='PENDING'),0) pending,
        COALESCE(SUM(cv.status='VALIDATED'),0) validated,
        COALESCE(SUM(cv.status='REJECTED'),0) rejected FROM conventions cv
        JOIN applications a ON a.id=cv.application_id JOIN offers o ON o.id=a.offer_id${ownActivity}`,
        activityParams,
      ),
    ]);
    const numbers = (row: RowDataPacket) =>
      Object.fromEntries(
        Object.entries(row).map(([key, value]) => [key, Number(value)]),
      );
    let users;
    if (user.role === "ADMIN") {
      const [rows] = await pool.execute<RowDataPacket[]>(`SELECT COUNT(*) total,
        COALESCE(SUM(role='STUDENT'),0) students,
        COALESCE(SUM(role='COMPANY'),0) companies,
        COALESCE(SUM(role='ADMIN'),0) administrators FROM users`);
      users = numbers(rows[0]);
    }
    return NextResponse.json(
      {
        role: user.role,
        offers: numbers(offers[0]),
        applications: numbers(applications[0]),
        conventions: numbers(conventions[0]),
        ...(users ? { users } : {}),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
