import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import Papa from "papaparse";

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ studyId: string }> }
) {
  const { studyId } = await ctx.params;

  const body = await req.json();
  const { exposure, outcome, visit } = body;

  if (!exposure || !outcome || !visit) {
    return NextResponse.json(
      { error: "Missing exposure, outcome, or visit" },
      { status: 400 }
    );
  }

  const csvPath = path.join(
    process.cwd(),
    "data",
    "studies",
    studyId,
    "analysis_master.csv"
  );

  if (!fs.existsSync(csvPath)) {
    return NextResponse.json(
      { error: `Study '${studyId}' not found or missing analysis_master.csv` },
      { status: 404 }
    );
  }

  const file = fs.readFileSync(csvPath, "utf8");
  const parsed = Papa.parse(file, {
    header: true,
    dynamicTyping: true,
    skipEmptyLines: true,
  });

  const rows = (parsed.data as any[]).filter(Boolean);

  const filtered = rows.filter((row) => {
    const x = row[exposure];
    const y = row[outcome];
    return (
      row.visit === visit &&
      x !== null &&
      x !== undefined &&
      y !== null &&
      y !== undefined &&
      !Number.isNaN(Number(x)) &&
      !Number.isNaN(Number(y))
    );
  });

  return NextResponse.json({
    studyId,
    exposure,
    outcome,
    visit,
    count: filtered.length,
    data: filtered.map((row) => ({
      x: Number(row[exposure]),
      y: Number(row[outcome]),
    })),
  });
}