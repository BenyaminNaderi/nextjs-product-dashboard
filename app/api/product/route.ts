import { dbConnect } from "@/lib/db";
import { productSchema } from "@/lib/validations/productSchema";
import Product from "@/models/Product";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  await dbConnect();
  const products = await Product.find({});
  return NextResponse.json(products);
}

export async function POST(req: NextRequest) {
  await dbConnect();

  const body = await req.json();

  // ⭐ Run validation
  const parsed = productSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        message: "Validation failed",
        errors: parsed.error.flatten().fieldErrors, // ⭐ تمام ارورها
      },
      { status: 400 }
    );
  }

  try {
    // ⭐ Use parsed.data so we know it's valid
    const product = await Product.create(parsed.data);
    return NextResponse.json(product, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
