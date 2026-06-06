import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { generateVerificationToken } from "@/actions/generateVerificationToken";
import { sendVerificationEmail } from "@/actions/sendVerificationEmail";

export async function POST(req: Request) {
  try {
    const { email, password, name } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    // Check if the user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      return NextResponse.json({ error: "User already exists" }, { status: 409 });
    }


    // Hash the password with bcrypt
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create the user in the database with a default 'FREE' plan
    const user = await prisma.user.create({
      data: {
        email,
        name,
        password: hashedPassword,
        plan: "FREE"
      }
    });

    // Generate verification token
    const token = generateVerificationToken(user.id);
    console.log("The token is ", token);

    // Send verification email
    console.log("Sending verification email");

    await sendVerificationEmail(
      user.email,
      token
    );

    return NextResponse.json({
      message: "User registered successfully",
      user: {
        id: user.id,
        email: user.email,
        name: user.name
      }
    });
  } catch (error) {
    console.error("Registration error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
