import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const isPaymentEvent =
      body.type === "payment" ||
      body.action === "payment.created" ||
      body.action === "payment.updated";

    if (!isPaymentEvent) {
      return NextResponse.json({ received: true });
    }

    const paymentId = body.data?.id;
    if (!paymentId) {
      return NextResponse.json({ received: true });
    }

    const paymentResponse = await fetch(
      `https://api.mercadopago.com/v1/payments/${paymentId}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.MERCADO_PAGO_ACCESS_TOKEN}`,
        },
      }
    );

    const payment = await paymentResponse.json();

    if (payment.status !== "approved") {
      return NextResponse.json({ received: true });
    }

    const externalRef = payment.external_reference || "";
    const [prefix, orderId] = externalRef.split("-");

    if (!orderId) {
      return NextResponse.json({ received: true });
    }

    if (prefix === "NATAL") {
      await supabase
        .from("christmas_quotes")
        .update({
          payment_status: "paid",
          order_status: "confirmed",
        })
        .eq("id", orderId);
    } else {
      await supabase
        .from("orders")
        .update({
          payment_status: "paid",
          order_status: "confirmed",
        })
        .eq("id", orderId);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook error:", error);
    return NextResponse.json({ received: true });
  }
}