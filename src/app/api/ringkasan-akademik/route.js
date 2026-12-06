
import { NextResponse } from "next/server";
import pool from "@/lib/db";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const nim = searchParams.get("nim");

    let result;

    if (nim) {
      result = await pool.query(
        "SELECT * FROM v_ringkasan_akademik WHERE nim = $1 ORDER BY semester",
        [nim]
      );
    } else {
      result = await pool.query(
        "SELECT * FROM v_ringkasan_akademik ORDER BY nim, semester"
      );
    }

    return NextResponse.json({
      success: true,
      message: "Ringkasan akademik berhasil diambil",
      data: result.rows,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}
