import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureDefaultData } from "@/lib/seed-helper";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await ensureDefaultData();
    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") || "").trim();
    const universityFilter = searchParams.get("university") || "all";
    const dateFilter = searchParams.get("date") || "";
    const sort = searchParams.get("sort") || "newest";

    const whereClause: Record<string, unknown> = {};

    if (search) {
      whereClause.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { nim: { contains: search, mode: "insensitive" } },
        { university: { contains: search, mode: "insensitive" } },
      ];
    }

    if (universityFilter === "unpad") {
      whereClause.isUnpad = true;
    } else if (universityFilter === "other") {
      whereClause.isUnpad = false;
    }

    if (dateFilter) {
      const startOfDay = new Date(`${dateFilter}T00:00:00.000`);
      const endOfDay = new Date(`${dateFilter}T23:59:59.999`);
      if (!isNaN(startOfDay.getTime()) && !isNaN(endOfDay.getTime())) {
        whereClause.loginAt = {
          gte: startOfDay,
          lte: endOfDay,
        };
      }
    }

    let orderBy: Record<string, "asc" | "desc"> = { loginAt: "desc" };
    if (sort === "oldest") orderBy = { loginAt: "asc" };
    else if (sort === "name_asc") orderBy = { name: "asc" };
    else if (sort === "name_desc") orderBy = { name: "desc" };

    const logs = await prisma.loginLog.findMany({
      where: whereClause,
      orderBy,
    });

    const totalAll = await prisma.loginLog.count();
    const totalUnpad = await prisma.loginLog.count({ where: { isUnpad: true } });
    const totalOther = await prisma.loginLog.count({ where: { isUnpad: false } });

    return NextResponse.json({
      logs,
      stats: {
        totalAll,
        totalUnpad,
        totalOther,
      },
    });
  } catch (error) {
    console.error("GET /api/logs error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data log masuk pengguna." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    await ensureDefaultData();
    const body = await request.json();
    const name = String(body.name || "").trim();
    const universityType = String(body.universityType || "");
    const customUniversity = String(body.customUniversity || "").trim();
    const nim = String(body.nim || "").trim();

    if (!name) {
      return NextResponse.json(
        { error: "Nama lengkap wajib diisi." },
        { status: 400 }
      );
    }

    if (universityType !== "unpad" && universityType !== "other") {
      return NextResponse.json(
        { error: "Pilih universitas terlebih dahulu." },
        { status: 400 }
      );
    }

    const isUnpad = universityType === "unpad";

    if (isUnpad && !nim) {
      return NextResponse.json(
        { error: "NIM wajib diisi untuk mahasiswa Unpad." },
        { status: 400 }
      );
    }

    if (!isUnpad && !customUniversity) {
      return NextResponse.json(
        { error: "Nama universitas wajib diisi." },
        { status: 400 }
      );
    }

    const createdLog = await prisma.loginLog.create({
      data: {
        name,
        university: isUnpad ? "Unpad" : customUniversity,
        isUnpad,
        nim: isUnpad ? nim : null,
      },
    });

    return NextResponse.json(
      {
        message: "Berhasil masuk.",
        user: createdLog,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/logs error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan log masuk pengguna." },
      { status: 500 }
    );
  }
}
