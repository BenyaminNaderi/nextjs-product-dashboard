import { dbConnect } from "@/lib/db";
import Product from "@/models/Product";
import { NextResponse } from "next/server";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await dbConnect();
  const body = await req.json();
  const { id } = await params;

  const updated = await Product.findByIdAndUpdate(id, body, {
    new: true,
  });

  if (!updated)
    return NextResponse.json({ message: "Not found" }, { status: 404 });

  return NextResponse.json(updated);
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await dbConnect();

  const deleted = await Product.findByIdAndDelete(id);

  if (!deleted)
    return NextResponse.json({ message: "Not found" }, { status: 404 });

  return NextResponse.json({ message: "Deleted" });
}
