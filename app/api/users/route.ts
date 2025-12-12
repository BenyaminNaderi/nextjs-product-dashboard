import { NextResponse } from "next/server";
import { addUser, users } from "./data";

export async function GET() {
  return NextResponse.json(users);
}

export async function POST(req: Request) {
  const body = await req.json();
  addUser(body);
  return NextResponse.json({ message: "User created" }, { status: 201 });
}
