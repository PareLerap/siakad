
import { NextResponse } from "next/server";
import pool from "@/lib/db";

export async function GET() {
  try {
    const result = await pool.query(
      "SELECT * FROM v_krs_lengkap ORDER BY tanggal_pengisian DESC"
    );

    return NextResponse.json({
      success: true,
      message: "Data KRS berhasil diambil",
      data: result.rows,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const { nim, kode_mk, semester } = await request.json();

    if (!nim || !kode_mk || !semester) {
      return NextResponse.json(
        { success: false, message: "NIM, kode mata kuliah, dan semester wajib diisi" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      "INSERT INTO krs (nim, kode_mk, semester) VALUES ($1, $2, $3) RETURNING *",
      [nim, kode_mk, semester]
    );

    return NextResponse.json({
      success: true,
      message: "KRS berhasil ditambahkan",
      data: result.rows[0],
    }, { status: 201 });

  } catch (error) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}
