
import { NextResponse } from "next/server";
import pool from "@/lib/db";

export async function GET() {
  try {
    const result = await pool.query(
      "SELECT nidn, id_user, nama, email FROM dosen ORDER BY nidn ASC"
    );

    return NextResponse.json({
      success: true,
      message: "Data dosen berhasil diambil",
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
    const { nidn, id_user, nama, email } = await request.json();

    if (!nidn || !id_user || !nama || !email) {
      return NextResponse.json(
        { success: false, message: "Semua data dosen wajib diisi" },
        { status: 400 }
      );
    }

    await pool.query(
      "INSERT INTO dosen (nidn, id_user, nama, email) VALUES ($1, $2, $3, $4)",
      [nidn, id_user, nama, email]
    );

    return NextResponse.json({
      success: true,
      message: "Data dosen berhasil ditambahkan",
    }, { status: 201 });

  } catch (error) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}
