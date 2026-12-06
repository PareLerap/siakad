
import { NextResponse } from "next/server";
import pool from "@/lib/db";

export async function GET(request, { params }) {
  try {
    const { kode_mk } = await params;

    const result = await pool.query(
      "SELECT * FROM mata_kuliah WHERE kode_mk = $1",
      [kode_mk]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Mata kuliah tidak ditemukan" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
  try {
    const { kode_mk } = await params;
    const { nama_mk, sks, nidn } = await request.json();

    if (!nama_mk || !sks || !nidn) {
      return NextResponse.json(
        { success: false, message: "Semua data wajib diisi" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      "UPDATE mata_kuliah SET nama_mk = $1, sks = $2, nidn = $3 WHERE kode_mk = $4 RETURNING *",
      [nama_mk, sks, nidn, kode_mk]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Mata kuliah tidak ditemukan" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Mata kuliah berhasil diperbarui",
      data: result.rows[0],
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const { kode_mk } = await params;

    const result = await pool.query(
      "DELETE FROM mata_kuliah WHERE kode_mk = $1 RETURNING *",
      [kode_mk]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Mata kuliah tidak ditemukan" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Mata kuliah berhasil dihapus",
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}
