"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  getAvailableDates,
  getAvailableTimes,
  formatDateBR,
  formatDateISO,
  isDateAllowed,
  isTimeAllowed,
} from "@/lib/schedule";

type CartItem = {
  id: number;
  name: string;
  price: number;
  black_friday_price?: number | null;
  image: string;
  quantity: number;
  [key: string]: any;
};

type FormData = {
  name: string;
  phone: string;
  email: string;
  cep: string;
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
  observation: string;
};

type FormErrors = Partial<Record<keyof FormData, string>> & {
  scheduleDate?: string;
  scheduleTime?: string;
};

const DELIVERY_FEE = 15;

export default function CheckoutPage() {
  const router = useRouter();

  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  // Estados do cupom
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);
  const [couponError, setCouponError] = useState("");

  const [deliveryMethod, setDeliveryMethod] = useState<"delivery" | "pickup">(
    "delivery"
  );

  // 👇 NOVOS ESTADOS DE AGENDAMENTO
  const [scheduleDate, setScheduleDate] = useState(""); // "YYYY-MM-DD"
  const [scheduleTime, setScheduleTime] = useState(""); // "HH:MM"

  const [formData, setFormData] = useState<FormData>({
    name: "",
    phone: "",
    email: "",
    cep: "",
    street: "",
    number: "",
    complement: "",
    neighborhood: "",
    city: "",
    state: "",
    observation: "",
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [showErrors, setShowErrors] = useState(false);
  const [isSearchingCep, setIsSearchingCep] = useState(false);

  useEffect(() => {
    const savedCart = localStorage.getItem("flower-cart");
    const savedCheckout = localStorage.getItem("flower-checkout");

    if (savedCart) {
      try {
        setCartItems(JSON.parse(savedCart));
      } catch {
        localStorage.removeItem("flower-cart");
      }
    }

    if (savedCheckout) {
      try {
        const savedData = JSON.parse(savedCheckout);

        setFormData({
          name: savedData.name || "",
          phone: savedData.phone || "",
          email: savedData.email || "",
          cep: savedData.cep || "",
          street: savedData.street || "",
          number: savedData.number || "",
          complement: savedData.complement || "",
          neighborhood: savedData.neighborhood || "",
          city: savedData.city || "",
          state: savedData.state || "",
          observation: savedData.observation || "",
        });

        if (savedData.deliveryMethod === "pickup") {
          setDeliveryMethod("pickup");
        }

        // 👇 CARREGA AGENDAMENTO SALVO
        if (savedData.scheduleDate) setScheduleDate(savedData.scheduleDate);
        if (savedData.scheduleTime) setScheduleTime(savedData.scheduleTime);
      } catch {
        localStorage.removeItem("flower-checkout");
      }
    }
  }, []);

  // 👇 FUNÇÃO QUE RESOLVE O PREÇO CORRETO (BLACK FRIDAY OU NORMAL)
  function getItemPrice(item: CartItem) {
    if (item.black_friday_price && item.black_friday_price > 0) {
      return item.black_friday_price;
    }
    return item.price;
  }

  const subtotal = cartItems.reduce(
    (total, item) => total + getItemPrice(item) * item.quantity,
    0
  );

  // ==========================================
  // CÁLCULO DO DESCONTO
  // ==========================================
  let calculatedDiscount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.discount_type === "percentage") {
      calculatedDiscount = (subtotal * appliedCoupon.discount_value) / 100;
    } else {
      calculatedDiscount = appliedCoupon.discount_value;
    }
  }

  const finalDiscount = Math.min(calculatedDiscount, subtotal);
  const deliveryFee = deliveryMethod === "delivery" ? DELIVERY_FEE : 0;
  const total = subtotal - finalDiscount + deliveryFee;

  const totalItems = cartItems.reduce((total, item) => total + item.quantity, 0);

  function formatPrice(value: number) {
    return value.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  }

  // ==========================================
  // VALIDAÇÃO DO CUPOM
  // ==========================================
  async function handleApplyCoupon() {
    if (!couponCode.trim()) return;

    setIsValidatingCoupon(true);
    setCouponError("");

    const { data, error } = await supabase
      .from("coupons")
      .select("*")
      .eq("code", couponCode.trim().toUpperCase())
      .eq("is_active", true)
      .single();

    if (error || !data) {
      setCouponError("Cupom inválido ou inativo.");
      setAppliedCoupon(null);
      setIsValidatingCoupon(false);
      return;
    }

    if (data.valid_until && new Date(data.valid_until) < new Date()) {
      setCouponError("Este cupom já expirou.");
      setAppliedCoupon(null);
      setIsValidatingCoupon(false);
      return;
    }

    if (subtotal < data.min_order_value) {
      setCouponError(
        `Valor mínimo para este cupom: ${formatPrice(data.min_order_value)}`
      );
      setAppliedCoupon(null);
      setIsValidatingCoupon(false);
      return;
    }

    setAppliedCoupon(data);
    setIsValidatingCoupon(false);
  }

  function formatPhone(value: string) {
    const numbers = value.replace(/\D/g, "").slice(0, 11);

    if (numbers.length <= 2) {
      return numbers.length ? `(${numbers}` : "";
    }

    if (numbers.length <= 6) {
      return `(${numbers.slice(0, 2)}) ${numbers.slice(2)}`;
    }

    if (numbers.length <= 10) {
      return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 6)}-${numbers.slice(6)}`;
    }

    return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7)}`;
  }

  function formatCep(value: string) {
    const numbers = value.replace(/\D/g, "").slice(0, 8);

    if (numbers.length <= 5) {
      return numbers;
    }

    return `${numbers.slice(0, 5)}-${numbers.slice(5)}`;
  }

  async function searchCep(cep: string) {
    const cleanCep = cep.replace(/\D/g, "");

    if (cleanCep.length !== 8) {
      return;
    }

    setIsSearchingCep(true);

    setErrors((current) => ({
      ...current,
      cep: "",
    }));

    try {
      const response = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);

      if (!response.ok) {
        throw new Error("Erro ao consultar CEP.");
      }

      const data = await response.json();

      if (data.erro) {
        setErrors((current) => ({
          ...current,
          cep: "CEP não encontrado.",
        }));

        setFormData((current) => ({
          ...current,
          street: "",
          neighborhood: "",
          city: "",
          state: "",
        }));

        return;
      }

      setFormData((current) => ({
        ...current,
        street: data.logradouro || "",
        neighborhood: data.bairro || "",
        city: data.localidade || "",
        state: data.uf || "",
      }));
    } catch (error) {
      console.error("Erro ao buscar CEP:", error);

      setErrors((current) => ({
        ...current,
        cep: "Não foi possível consultar o CEP. Tente novamente.",
      }));
    } finally {
      setIsSearchingCep(false);
    }
  }

  function handleChange(field: keyof FormData, value: string) {
    setFormData((current) => ({
      ...current,
      [field]: value,
    }));

    if (errors[field]) {
      setErrors((current) => ({
        ...current,
        [field]: "",
      }));
    }
  }

  function handlePhoneChange(value: string) {
    const formatted = formatPhone(value);
    handleChange("phone", formatted);
  }

  function handleCepChange(value: string) {
    const formatted = formatCep(value);
    handleChange("cep", formatted);

    const cleanCep = formatted.replace(/\D/g, "");

    if (cleanCep.length === 8) {
      searchCep(cleanCep);
    } else {
      setFormData((current) => ({
        ...current,
        street: "",
        neighborhood: "",
        city: "",
        state: "",
      }));
    }
  }

  function validateForm() {
    const newErrors: FormErrors = {};

    const phoneNumbers = formData.phone.replace(/\D/g, "");
    const cepNumbers = formData.cep.replace(/\D/g, "");

    if (!formData.name.trim()) {
      newErrors.name = "Informe seu nome.";
    }

    if (!formData.phone.trim()) {
      newErrors.phone = "Informe seu telefone.";
    } else if (phoneNumbers.length < 11) {
      newErrors.phone = "Telefone incompleto. Use (22) 99999-9999.";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Informe seu e-mail.";
    } else if (!formData.email.includes("@")) {
      newErrors.email = "Informe um e-mail válido.";
    }

    if (deliveryMethod === "delivery") {
      if (!formData.cep.trim()) {
        newErrors.cep = "Informe seu CEP.";
      } else if (cepNumbers.length !== 8) {
        newErrors.cep = "Informe um CEP válido.";
      }

      if (!formData.street.trim()) {
        newErrors.street = "Informe sua rua.";
      }

      if (!formData.number.trim()) {
        newErrors.number = "Informe o número.";
      }

      if (!formData.neighborhood.trim()) {
        newErrors.neighborhood = "Informe seu bairro.";
      }

      if (!formData.city.trim()) {
        newErrors.city = "Informe sua cidade.";
      }
    }

    // 👇 VALIDAÇÃO DO AGENDAMENTO
    if (!scheduleDate || !isDateAllowed(scheduleDate)) {
      newErrors.scheduleDate =
        "Escolha uma data entre 20/12/2026 e 30/12/2026.";
    }

    if (!scheduleTime || !isTimeAllowed(scheduleTime)) {
      newErrors.scheduleTime = "Escolha um horário entre 08:00 e 19:00.";
    }

    setErrors(newErrors);
    setShowErrors(true);

    return Object.keys(newErrors).length === 0;
  }

  function handleContinue() {
    const isValid = validateForm();

    if (!isValid) {
      return;
    }

    if (appliedCoupon) {
      localStorage.setItem("flower-applied-coupon", JSON.stringify(appliedCoupon));
      localStorage.setItem("flower-discount-amount", String(finalDiscount));
    } else {
      localStorage.removeItem("flower-applied-coupon");
      localStorage.removeItem("flower-discount-amount");
    }

    const checkoutData = {
      ...formData,
      deliveryMethod,
      // 👇 SALVA AGENDAMENTO
      scheduleDate,
      scheduleTime,
    };

    localStorage.setItem("flower-checkout", JSON.stringify(checkoutData));

    router.push("/revisao");
  }

  const availableDates = getAvailableDates();
  const availableTimes = getAvailableTimes();

  return (
    <main className="checkout-page">
      {/* HEADER COM A LOGO NO TAMANHO CORRETO */}
      <header className="checkout-header">
        <div className="checkout-header-inner">
          <a
            href="/"
            className="checkout-logo"
            style={{ display: "flex", alignItems: "center" }}
          >
            <img
              src="/images/logonova.png"
              alt="FLOWER"
              style={{ height: "100px", width: "auto", objectFit: "contain" }}
            />
          </a>

          <span className="checkout-header-title">Finalização do pedido</span>

          <a href="/" className="checkout-back">
            ← Voltar ao ateliê
          </a>
        </div>
      </header>

      <div className="checkout-container">
        {/* PRINCIPAL */}
        <div className="checkout-main">
          <div className="checkout-title">
            <span className="eyebrow">FLOWER PROPS</span>

            <h1>Como podemos entregar suas flores?</h1>

            <p>Preencha seus dados para continuarmos com seu pedido.</p>
          </div>

          {/* DADOS */}
          <section className="checkout-section">
            <div className="checkout-section-title">
              <span>01</span>

              <div>
                <h2>Seus dados</h2>
                <p>Precisamos dessas informações para o pedido.</p>
              </div>
            </div>

            <div className="checkout-form">
              <label>
                Nome completo
                <input
                  type="text"
                  value={formData.name}
                  onChange={(event) => handleChange("name", event.target.value)}
                  placeholder="Digite seu nome"
                  className={showErrors && errors.name ? "input-error" : ""}
                />
                {showErrors && errors.name && (
                  <small className="field-error">{errors.name}</small>
                )}
              </label>

              <div className="form-row">
                <label>
                  Telefone
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(event) => handlePhoneChange(event.target.value)}
                    placeholder="(22) 99999-9999"
                    inputMode="numeric"
                    maxLength={15}
                    className={showErrors && errors.phone ? "input-error" : ""}
                  />
                  {showErrors && errors.phone && (
                    <small className="field-error">{errors.phone}</small>
                  )}
                </label>

                <label>
                  E-mail
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(event) => handleChange("email", event.target.value)}
                    placeholder="seuemail@email.com"
                    className={showErrors && errors.email ? "input-error" : ""}
                  />
                  {showErrors && errors.email && (
                    <small className="field-error">{errors.email}</small>
                  )}
                </label>
              </div>
            </div>
          </section>

          {/* RECEBIMENTO */}
          <section className="checkout-section">
            <div className="checkout-section-title">
              <span>02</span>

              <div>
                <h2>Forma de recebimento</h2>
                <p>Escolha como deseja receber seu pedido.</p>
              </div>
            </div>

            <div className="delivery-options">
              <button
                type="button"
                className={
                  deliveryMethod === "delivery"
                    ? "delivery-option active"
                    : "delivery-option"
                }
                onClick={() => setDeliveryMethod("delivery")}
              >
                <div>
                  <strong>Receber em casa</strong>
                  <span>Entrega local por R$ 15,00.</span>
                </div>

                <span className="radio" />
              </button>

              <button
                type="button"
                className={
                  deliveryMethod === "pickup"
                    ? "delivery-option active"
                    : "delivery-option"
                }
                onClick={() => setDeliveryMethod("pickup")}
              >
                <div>
                  <strong>Retirar no ateliê</strong>
                  <span>Retirada no ateliê FLOWER.</span>
                </div>

                <span className="radio" />
              </button>
            </div>
          </section>

          {/* 👇 AGENDAMENTO (NOVO) */}
          <section className="checkout-section">
            <div className="checkout-section-title">
              <span>03</span>

              <div>
                <h2>
                  {deliveryMethod === "pickup"
                    ? "Data da retirada"
                    : "Data da entrega"}
                </h2>
                <p>
                  Escolha entre 20/12/2026 e 30/12/2026, das 08h às 19h.
                </p>
              </div>
            </div>

            <div className="schedule-fields">
              <label>
                Data
                <select
                  value={scheduleDate}
                  onChange={(e) => {
                    setScheduleDate(e.target.value);
                    if (errors.scheduleDate) {
                      setErrors((c) => ({ ...c, scheduleDate: "" }));
                    }
                  }}
                  className={
                    showErrors && errors.scheduleDate ? "input-error" : ""
                  }
                >
                  <option value="">Selecione uma data</option>
                  {availableDates.map((d) => {
                    const iso = formatDateISO(d);
                    return (
                      <option key={iso} value={iso}>
                        {formatDateBR(d)}
                      </option>
                    );
                  })}
                </select>
                {showErrors && errors.scheduleDate && (
                  <small className="field-error">{errors.scheduleDate}</small>
                )}
              </label>

              <label>
                Horário
                <select
                  value={scheduleTime}
                  onChange={(e) => {
                    setScheduleTime(e.target.value);
                    if (errors.scheduleTime) {
                      setErrors((c) => ({ ...c, scheduleTime: "" }));
                    }
                  }}
                  disabled={!scheduleDate}
                  className={
                    showErrors && errors.scheduleTime ? "input-error" : ""
                  }
                >
                  <option value="">Selecione um horário</option>
                  {availableTimes.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                {showErrors && errors.scheduleTime && (
                  <small className="field-error">{errors.scheduleTime}</small>
                )}
              </label>
            </div>
          </section>

          {/* ENDEREÇO */}
          {deliveryMethod === "delivery" && (
            <section className="checkout-section">
              <div className="checkout-section-title">
                <span>04</span>

                <div>
                  <h2>Endereço de entrega</h2>
                  <p>Onde devemos entregar suas flores?</p>
                </div>
              </div>

              <div className="checkout-form">
                <div className="form-row">
                  <label>
                    CEP
                    <input
                      type="text"
                      value={formData.cep}
                      onChange={(event) => handleCepChange(event.target.value)}
                      placeholder="00000-000"
                      inputMode="numeric"
                      maxLength={9}
                      className={showErrors && errors.cep ? "input-error" : ""}
                    />
                    {isSearchingCep && (
                      <small className="field-help">Buscando endereço...</small>
                    )}
                    {showErrors && errors.cep && (
                      <small className="field-error">{errors.cep}</small>
                    )}
                  </label>

                  <label>
                    Número
                    <input
                      type="text"
                      value={formData.number}
                      onChange={(event) =>
                        handleChange("number", event.target.value)
                      }
                      placeholder="000"
                      className={showErrors && errors.number ? "input-error" : ""}
                    />
                    {showErrors && errors.number && (
                      <small className="field-error">{errors.number}</small>
                    )}
                  </label>
                </div>

                <label>
                  Rua
                  <input
                    type="text"
                    value={formData.street}
                    onChange={(event) =>
                      handleChange("street", event.target.value)
                    }
                    placeholder="Nome da rua"
                    className={showErrors && errors.street ? "input-error" : ""}
                  />
                  {showErrors && errors.street && (
                    <small className="field-error">{errors.street}</small>
                  )}
                </label>

                <label>
                  Complemento
                  <input
                    type="text"
                    value={formData.complement}
                    onChange={(event) =>
                      handleChange("complement", event.target.value)
                    }
                    placeholder="Apartamento, bloco, referência..."
                  />
                </label>

                <div className="form-row">
                  <label>
                    Bairro
                    <input
                      type="text"
                      value={formData.neighborhood}
                      onChange={(event) =>
                        handleChange("neighborhood", event.target.value)
                      }
                      placeholder="Seu bairro"
                      className={
                        showErrors && errors.neighborhood ? "input-error" : ""
                      }
                    />
                    {showErrors && errors.neighborhood && (
                      <small className="field-error">
                        {errors.neighborhood}
                      </small>
                    )}
                  </label>

                  <label>
                    Cidade
                    <input
                      type="text"
                      value={formData.city}
                      onChange={(event) =>
                        handleChange("city", event.target.value)
                      }
                      placeholder="Sua cidade"
                      className={showErrors && errors.city ? "input-error" : ""}
                    />
                    {showErrors && errors.city && (
                      <small className="field-error">{errors.city}</small>
                    )}
                  </label>
                </div>

                <label>
                  Estado
                  <input
                    type="text"
                    value={formData.state}
                    readOnly
                    placeholder="Estado"
                  />
                </label>
              </div>
            </section>
          )}

          {/* OBSERVAÇÕES */}
          <section className="checkout-section">
            <div className="checkout-section-title">
              <span>{deliveryMethod === "delivery" ? "05" : "04"}</span>

              <div>
                <h2>Observações</h2>
                <p>Alguma informação especial sobre seu pedido?</p>
              </div>
            </div>

            <textarea
              className="checkout-textarea"
              value={formData.observation}
              onChange={(event) =>
                handleChange("observation", event.target.value)
              }
              placeholder="Ex.: entregar na portaria, tocar a campainha..."
            />
          </section>

          {/* CONTINUAR */}
          <button
            type="button"
            className="checkout-continue"
            onClick={handleContinue}
          >
            Continuar para revisão
            <span>→</span>
          </button>
        </div>

        {/* RESUMO */}
        <aside className="checkout-summary">
          <div className="summary-header">
            <span className="eyebrow">SEU PEDIDO</span>

            <h2>Resumo</h2>
          </div>

          {cartItems.length === 0 ? (
            <div className="summary-product">
              <div className="summary-product-image">
                <span>♡</span>
              </div>

              <div>
                <strong>Seu carrinho está vazio</strong>
                <span>Volte ao ateliê para escolher suas flores.</span>
              </div>
            </div>
          ) : (
            <div className="checkout-products">
              {cartItems.map((item) => (
                <div className="checkout-product" key={item.id}>
                  <div className="checkout-product-image">
                    <img src={item.image} alt={item.name} />
                    <span>{item.quantity}</span>
                  </div>

                  <div className="checkout-product-info">
                    <strong>{item.name}</strong>
                    <span>
                      {item.quantity}{" "}
                      {item.quantity === 1 ? "unidade" : "unidades"}
                    </span>
                  </div>

                  <strong>
                    {formatPrice(getItemPrice(item) * item.quantity)}
                  </strong>
                </div>
              ))}
            </div>
          )}

          {/* CAMPO DE CUPOM */}
          <div
            style={{
              marginTop: 24,
              marginBottom: 24,
              paddingTop: 16,
              borderTop: "1px solid #e0e0dc",
            }}
          >
            <span
              style={{
                fontSize: 10,
                fontWeight: 700,
                color: "#7a7a72",
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                fontFamily: "inherit",
              }}
            >
              Cupom de Desconto
            </span>

            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <input
                type="text"
                placeholder="Digite o código"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                disabled={!!appliedCoupon}
                style={{
                  flex: 1,
                  padding: "10px 0",
                  background: "transparent",
                  border: "none",
                  borderBottom: "1px solid #d1d5db",
                  fontSize: 14,
                  textTransform: "uppercase",
                  outline: "none",
                  fontFamily: "inherit",
                  color: "#2f2a26",
                }}
              />
              {appliedCoupon ? (
                <button
                  type="button"
                  onClick={() => {
                    setAppliedCoupon(null);
                    setCouponCode("");
                  }}
                  style={{
                    padding: "0",
                    background: "transparent",
                    color: "#991b1b",
                    border: "none",
                    fontSize: 11,
                    fontWeight: 600,
                    textDecoration: "underline",
                    cursor: "pointer",
                  }}
                >
                  Remover
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  disabled={isValidatingCoupon}
                  style={{
                    padding: "8px 16px",
                    background: "#2f2a26",
                    color: "#fff",
                    border: 0,
                    borderRadius: 4,
                    fontSize: 11,
                    fontWeight: 600,
                    letterSpacing: "0.05em",
                    textTransform: "uppercase",
                    cursor: isValidatingCoupon ? "wait" : "pointer",
                  }}
                >
                  {isValidatingCoupon ? "..." : "Aplicar"}
                </button>
              )}
            </div>
            {couponError && (
              <p style={{ color: "#dc2626", fontSize: 11, marginTop: 8 }}>
                {couponError}
              </p>
            )}
            {appliedCoupon && (
              <p
                style={{
                  color: "#166534",
                  fontSize: 12,
                  marginTop: 8,
                  fontWeight: 600,
                }}
              >
                ✅ Cupom "{appliedCoupon.code}" aplicado!
              </p>
            )}
          </div>

          <div className="summary-line">
            <span>
              Subtotal ({totalItems} {totalItems === 1 ? "item" : "itens"})
            </span>

            <strong>{formatPrice(subtotal)}</strong>
          </div>

          {/* LINHA DE DESCONTO */}
          {appliedCoupon && (
            <div className="summary-line" style={{ color: "#166534" }}>
              <span>Desconto ({appliedCoupon.code})</span>
              <strong>- {formatPrice(finalDiscount)}</strong>
            </div>
          )}

          <div className="summary-line">
            <span>
              {deliveryMethod === "delivery" ? "Entrega" : "Retirada no ateliê"}
            </span>

            <strong>
              {deliveryFee === 0 ? "Grátis" : formatPrice(deliveryFee)}
            </strong>
          </div>

          {/* 👇 AGENDAMENTO NO RESUMO */}
          {scheduleDate && scheduleTime && (
            <div className="summary-line">
              <span>
                {deliveryMethod === "delivery"
                  ? "Entrega agendada"
                  : "Retirada agendada"}
              </span>
              <strong style={{ fontSize: 13 }}>
                {formatDateBR(
                  new Date(
                    Number(scheduleDate.slice(0, 4)),
                    Number(scheduleDate.slice(5, 7)) - 1,
                    Number(scheduleDate.slice(8, 10)),
                    12
                  )
                )}{" "}
                às {scheduleTime}
              </strong>
            </div>
          )}

          <div className="summary-total">
            <span>Total</span>
            <strong>{formatPrice(total)}</strong>
          </div>

          <p className="summary-security">
            Seus dados serão utilizados somente para processar seu pedido.
          </p>
        </aside>
      </div>
    </main>
  );
}