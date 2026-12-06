
import { NextResponse } from "next/server";
import pool from "@/lib/db";

export async function GET() {
  try {
    const result = await pool.query(
      "SELECT * FROM nilai ORDER BY id_nilai ASC"
    );

    return NextResponse.json({
      success: true,
      message: "Data nilai berhasil diambil",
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
    const { id_krs, nilai_angka, nilai_huruf } = await request.json();

    if (!id_krs || nilai_angka === undefined || !nilai_huruf) {
      return NextResponse.json(
        { success: false, message: "Semua data nilai wajib diisi" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      "INSERT INTO nilai (id_krs, nilai_angka, nilai_huruf) VALUES ($1, $2, $3) RETURNING *",
      [id_krs, nilai_angka, nilai_huruf]
    );

    return NextResponse.json({
      success: true,
      message: "Nilai berhasil ditambahkan",
      data: result.rows[0],
    }, { status: 201 });

  } catch (error) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}
