import { NextResponse } from "next/server";
import { Preference } from "mercadopago";
import { getMercadoPagoClient } from "@/lib/mercado-pago";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { orderId, amount, description, customerName, customerEmail, orderType } = body;

    if (!orderId || !amount) {
      return NextResponse.json(
        { error: "orderId e amount são obrigatórios." },
        { status: 400 }
      );
    }

    const client = getMercadoPagoClient();
    const preference = new Preference(client);

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL || "https://www.flowerprops.com.br";

    const result = await preference.create({
      body: {
        items: [
          {
            id: String(orderId),
            title: description || `Pedido FLOWER PROPS #${orderId}`,
            quantity: 1,
            unit_price: Number(amount),
            currency_id: "BRL",
          },
        ],
        payer: {
          name: customerName || "Cliente",
          email: customerEmail || "cliente@email.com",
        },
        external_reference: `${orderType || "ORDER"}-${orderId}`,
        back_urls: {
          success: `${baseUrl}/acompanhar/${orderId}`,
          pending: `${baseUrl}/acompanhar/${orderId}`,
          failure: `${baseUrl}/pagamento`,
        },
        auto_return: "approved",
        notification_url: `${baseUrl}/api/webhooks/mercadopago`,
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