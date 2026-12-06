
import { NextResponse } from "next/server";
import pool from "@/lib/db";

export async function GET() {
  try {
    const result = await pool.query(
      "SELECT kode_mk, nama_mk, sks, nidn FROM mata_kuliah ORDER BY kode_mk ASC"
    );

    return NextResponse.json({
      success: true,
      message: "Data mata kuliah berhasil diambil",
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
    const { kode_mk, nama_mk, sks, nidn } = await request.json();

    if (!kode_mk || !nama_mk || !sks || !nidn) {
      return NextResponse.json(
        { success: false, message: "Semua data wajib diisi" },
        { status: 400 }
      );
    }

    await pool.query(
      "INSERT INTO mata_kuliah (kode_mk, nama_mk, sks, nidn) VALUES ($1, $2, $3, $4)",
      [kode_mk, nama_mk, sks, nidn]
    );

    return NextResponse.json({
      success: true,
      message: "Mata kuliah berhasil ditambahkan",
    }, { status: 201 });

  } catch (error) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}
