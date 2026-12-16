import { NextResponse } from "next/server";
import { Preference } from "mercadopago";
import { getMercadoPagoClient } from "@/lib/mercado-pago";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { orderId, amount, description, customerName, customerEmail } = body;

    if (!orderId || !amount) {
      return NextResponse.json(
        { error: "orderId e amount são obrigatórios." },
        { status: 400 }
      );
    }

    const client = getMercadoPagoClient();
    const preference = new Preference(client);

    const result = await preference.create({
      body: {
        items: [
          {
            id: String(orderId),
            title: description || `Arranjo de Natal #${orderId}`,
            quantity: 1,
            unit_price: Number(amount),
            currency_id: "BRL",
          },
        ],
        payer: {
          name: customerName || "Cliente",
          email: customerEmail || "cliente@email.com",
        },
        external_reference: String(orderId), // 👈 ID do pedido de Natal
        back_urls: {
          success: `${process.env.NEXT_PUBLIC_APP_URL}/acompanhar/${orderId}`,
          failure: `${process.env.NEXT_PUBLIC_APP_URL}/encomendas-natal/pagamento`,
          pending: `${process.env.NEXT_PUBLIC_APP_URL}/acompanhar/${orderId}`,
        },
        auto_return: "approved",
        notification_url: `${process.env.NEXT_PUBLIC_APP_URL}/api/webhooks/mercadopago`,
      },
    });

    return NextResponse.json({
      init_point: result.init_point,
      sandbox_init_point: result.sandbox_init_point,
      preference_id: result.id,
    });
  } catch (error: any) {
    console.error("Erro ao criar link de pagamento:", error);
    return NextResponse.json(
      { error: error?.message || "Erro ao criar link de pagamento." },
      { status: 500 }
    );
  }
}