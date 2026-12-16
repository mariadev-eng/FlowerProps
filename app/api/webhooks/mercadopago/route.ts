import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // O Mercado Pago envia eventos de pagamento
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

    // Consulta os detalhes do pagamento na API do Mercado Pago
    const paymentResponse = await fetch(
      `https://api.mercadopago.com/v1/payments/${paymentId}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.MERCADO_PAGO_ACCESS_TOKEN}`,
        },
      }
    );

    const payment = await paymentResponse.json();

    // O external_reference é o ID do pedido que você enviou ao criar o pagamento
    const orderId = payment.external_reference;

    if (!orderId) {
      return NextResponse.json({ received: true });
    }

    // Se o pagamento foi aprovado, atualiza o status do pedido no Supabase
    if (payment.status === "approved") {
      const { error } = await supabase
        .from("christmas_quotes")
        .update({ payment_status: "paid" })
        .eq("id", orderId);

      if (error) {
        console.error("Erro ao atualizar pedido:", error);
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook error:", error);
    // Sempre retorna 200 para o Mercado Pago não ficar reenviando
    return NextResponse.json({ received: true });
  }
}