import { NextResponse } from "next/server";
import { users, updateUser, deleteUser } from "../data";

export async function GET(_: Request, { params }: any) {
  const user = users.find((u) => u.id == params.id);
  return NextResponse.json(user || null);
}

export async function PUT(req: Request, { params }: any) {
  const data = await req.json();
  updateUser(Number(params.id), data);

  return NextResponse.json({ message: "User updated" });
}

export async function DELETE(_: Request, { params }: any) {
  deleteUser(Number(params.id));
  return NextResponse.json({ message: "User deleted" });
}
