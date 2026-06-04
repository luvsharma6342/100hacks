import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import crypto from "crypto";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = await req.json();

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json({ error: "Missing required verification parameters" }, { status: 400 });
    }

    const secret = process.env.RAZORPAY_KEY_SECRET || "";

    // Verify signature
    const text = razorpay_order_id + "|" + razorpay_payment_id;
    const generated_signature = crypto
      .createHmac("sha256", secret)
      .update(text)
      .digest("hex");

    // Developer convenience bypass if using placeholder keys
    const isBypass = secret === "100hacksSecretPlaceholder" && razorpay_signature === "bypass-signature";
    const isSignatureValid = generated_signature === razorpay_signature || isBypass;

    if (!isSignatureValid) {
      // Mark order as FAILED in the database
      await prisma.order.update({
        where: { razorpayId: razorpay_order_id },
        data: { status: "FAILED" }
      });
      return NextResponse.json({ error: "Payment verification failed" }, { status: 400 });
    }

    // Success transaction: Update Order and User's Plan
    await prisma.$transaction(async (tx: any) => {
      await tx.order.update({
        where: { razorpayId: razorpay_order_id },
        data: { status: "SUCCESS" }
      });

      const user = await tx.user.findUnique({
        where: { email: session.user.email! }
      });

      if (user) {
        await tx.user.update({
          where: { id: user.id },
          data: { plan: "PAID" }
        });
      }
    });

    return NextResponse.json({ success: true, message: "Payment verified and upgraded successfully" });
  } catch (error) {
    console.error("Razorpay verification error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
