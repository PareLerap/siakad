
import { NextResponse } from "next/server";
import pool from "@/lib/db";

export async function GET() {
  try {
    const result = await pool.query("SELECT NOW() AS waktu");

    return NextResponse.json({
      success: true,
      message: "Database berhasil terhubung!",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Database connection error:", error.message);

    return NextResponse.json(
      {
        success: false,
        message: error.message,
      },
      { status: 500 }
    );
  }
}
