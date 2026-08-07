import type Stripe from "stripe";
import { prisma } from "@saas/db";
import { sendInvoiceEmail } from "@saas/email";
import { createNotification } from "@saas/notifications";
import { getStripe } from "./stripe";
import { getPlanByStripePrice } from "./plans";

async function upsertSubscription(subscription: Stripe.Subscription) {
  const customerId = subscription.customer as string;
  const customer = await prisma.customer.findUnique({
    where: { stripeCustomerId: customerId },
  });
  if (!customer) {
    console.warn(`[billing] No local customer for Stripe customer ${customerId}`);
    return;
  }

  const item = subscription.items.data[0];
  const priceId = item?.price.id ?? null;
  const plan = getPlanByStripePrice(priceId);

  await prisma.subscription.upsert({
    where: { stripeSubscriptionId: subscription.id },
    create: {
      id: crypto.randomUUID(),
      userId: customer.userId,
      customerId: customer.id,
      stripeSubscriptionId: subscription.id,
      stripePriceId: priceId,
      status: subscription.status,
      plan: plan?.id ?? "free",
      currentPeriodStart: new Date((item?.current_period_start ?? 0) * 1000),
      currentPeriodEnd: new Date((item?.current_period_end ?? 0) * 1000),
      cancelAtPeriodEnd: subscription.cancel_at_period_end,
    },
    update: {
      stripePriceId: priceId,
      status: subscription.status,
      plan: plan?.id ?? "free",
      currentPeriodStart: new Date((item?.current_period_start ?? 0) * 1000),
      currentPeriodEnd: new Date((item?.current_period_end ?? 0) * 1000),
      cancelAtPeriodEnd: subscription.cancel_at_period_end,
    },
  });
}

async function handleCheckoutSessionCompleted(session: Stripe.Checkout.Session) {
  const userId = session.client_reference_id ?? session.metadata?.userId;
  const customerId = session.customer as string;
  if (!userId || !customerId) return;

  await prisma.customer.upsert({
    where: { userId },
    create: { id: crypto.randomUUID(), userId, stripeCustomerId: customerId },
    update: { stripeCustomerId: customerId },
  });
}

async function handleInvoicePaid(invoice: Stripe.Invoice) {
  const customerId = invoice.customer as string;
  const customer = await prisma.customer.findUnique({
    where: { stripeCustomerId: customerId },
    include: { user: true },
  });
  if (!customer?.user) return;

  const user = customer.user;
  const amount = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: invoice.currency.toUpperCase(),
  }).format(invoice.amount_paid / 100);

  await sendInvoiceEmail({
    to: user.email,
    name: user.name ?? "there",
    amount,
    billingUrl: `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/dashboard/billing`,
  });

  await createNotification({
    userId: user.id,
    type: "billing",
    title: `Payment received — ${amount}`,
    body: "Your invoice has been paid. Check your billing overview for details.",
    href: "/dashboard/billing",
    data: { invoiceId: invoice.id, amount },
  });
}

export async function handleWebhook(request: Request): Promise<Response> {
  const signature = request.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !secret) {
    return new Response("Missing signature or webhook secret", { status: 400 });
  }

  const body = await request.text();

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(body, signature, secret);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid signature";
    return new Response(`Webhook signature verification failed: ${message}`, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
        await handleCheckoutSessionCompleted(event.data.object as Stripe.Checkout.Session);
        break;
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
        await upsertSubscription(event.data.object as Stripe.Subscription);
        break;
      case "invoice.paid":
        await handleInvoicePaid(event.data.object as Stripe.Invoice);
        break;
      default:
        break;
    }
  } catch (error) {
    console.error("[billing] Webhook handler error:", error);
    return new Response("Webhook handler error", { status: 500 });
  }

  return new Response(null, { status: 200 });
}
