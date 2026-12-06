
import { NextResponse } from "next/server";
import pool from "@/lib/db";

export async function GET(request, { params }) {
  try {
    const { nidn } = await params;

    const result = await pool.query(
      "SELECT nidn, id_user, nama, email FROM dosen WHERE nidn = $1",
      [nidn]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Data dosen tidak ditemukan" },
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
    const { nidn } = await params;
    const { nama, email } = await request.json();

    if (!nama || !email) {
      return NextResponse.json(
        { success: false, message: "Nama dan email wajib diisi" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      "UPDATE dosen SET nama = $1, email = $2 WHERE nidn = $3 RETURNING *",
      [nama, email, nidn]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Data dosen tidak ditemukan" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Data dosen berhasil diperbarui",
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
    const { nidn } = await params;

    const result = await pool.query(
      "DELETE FROM dosen WHERE nidn = $1 RETURNING *",
      [nidn]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Data dosen tidak ditemukan" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Data dosen berhasil dihapus",
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}
