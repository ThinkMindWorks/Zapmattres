import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Frequently Asked Questions',
  description: 'Answers to common questions about Zapmattress delivery, returns, payment, and our AI voice assistant Lira.',
}

const FAQS = [
  {
    category: 'Delivery',
    items: [
      { q: 'How fast is delivery?', a: 'In serviceable areas, orders placed before 4 PM are delivered the same day. Orders placed after 4 PM are delivered the next day. We deliver all seven days; on public holidays, delivery moves to the next day. Use the pincode checker on any product page or the Delivery Check page to confirm your area.' },
      { q: 'How do I know if my area is covered?', a: 'Enter your pincode on the homepage, any product page, or ask Lira directly — she can check availability for you by voice.' },
      { q: 'Can I pick up from a store instead?', a: 'Yes — select "Store Pickup" at checkout, or check individual product pages for pickup availability.' },
    ],
  },
  {
    category: 'Products',
    items: [
      { q: 'Which brands do you carry?', a: 'Zapmattress offers a multi-brand catalogue spanning memory foam, orthopedic, latex, pocket spring, and cooling-grid mattresses from leading manufacturers.' },
      { q: 'How do I choose the right mattress?', a: 'Tap "Talk to Lira" on any page and tell her your sleep position, budget, and any back or joint concerns — she will shortlist the right mattress for you.' },
    ],
  },
  {
    category: 'Payments',
    items: [
      { q: 'What payment methods are accepted?', a: 'Depending on the product, Zapmattress offers Cash on Delivery, Pre-Payment (a payment link shared by our team), and Call to Order (our sales specialist calls to confirm and arrange payment). Available options are shown on each product page.' },
    ],
  },
  {
    category: 'Returns & Warranty',
    items: [
      { q: 'What is the trial period?', a: 'Trial periods vary by product, typically 100 days, shown on each product page.' },
      { q: 'What warranty do mattresses come with?', a: 'Warranty periods range from 5 to 12 years depending on the model — see the Product Details section on each mattress page.' },
    ],
  },
]

export default function FaqPage() {
  return (
    <div className="container-page max-w-3xl py-12">
      <h1 className="text-3xl font-bold text-ink">Frequently Asked Questions</h1>
      <p className="mt-2 text-sm text-ink-muted">
        Can&apos;t find your answer? Tap &quot;Talk to Lira&quot; in the corner — she can answer most
        questions instantly.
      </p>

      <div className="mt-8 space-y-10">
        {FAQS.map((group) => (
          <div key={group.category}>
            <h2 className="text-lg font-bold text-ink">{group.category}</h2>
            <div className="mt-3 divide-y divide-border rounded-xl border border-border">
              {group.items.map((item) => (
                <details key={item.q} className="group">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 p-4 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <span aria-hidden="true" className="text-lg font-normal text-ink-muted transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="px-4 pb-4 text-sm text-ink-muted">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
