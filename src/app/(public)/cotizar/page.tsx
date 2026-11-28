import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/components/ui";
import { QuoteRequestForm } from "@/features/quote-request/components/QuoteRequestForm";

export const metadata: Metadata = {
  title: "Pedí tu cotización",
  description:
    "Contanos cómo es el viaje que soñás y te armamos opciones a medida. Completá el formulario y envialo por WhatsApp.",
  alternates: { canonical: "/cotizar" },
};

const STEPS = [
  { title: "Completás el formulario", text: "Te lleva un par de minutos. Solo los primeros datos son obligatorios." },
  { title: "Lo enviás por WhatsApp", text: "Se abre el chat con tus respuestas listas; solo tocás enviar." },
  { title: "Te mandamos opciones", text: "Armamos una cotización a medida y te la enviamos por el mismo chat." },
];

export default function CotizarPage() {
  return (
    <main className="flex flex-1 flex-col gap-10 py-8 pb-28">
      <Link
        href="/"
        className="inline-flex w-fit items-center gap-2 text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-accent"
      >
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <polyline points="15 18 9 12 15 6" />
        </svg>
        Volver al inicio
      </Link>

      <Reveal className="space-y-3" y={24}>
        <p className="flex items-center gap-4 text-[0.65rem] font-semibold uppercase tracking-[0.32em] text-gold">
          Pedido de cotización
          <span className="h-px w-10 bg-gold/50" aria-hidden />
        </p>
        <h1 className="font-display text-4xl tracking-tight sm:text-5xl">
          Armemos tu <em className="italic text-accent">próximo viaje</em>
        </h1>
        <p className="max-w-xl leading-relaxed text-muted">
          Completalo y envialo por WhatsApp para que te armemos opciones a medida.
        </p>
      </Reveal>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_280px]">
        <QuoteRequestForm />

        <aside className="order-first rounded-[var(--radius-lg)] bg-navy-deep p-6 text-white/70 lg:sticky lg:top-8 lg:order-none">
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.3em] text-sand">
            Cómo funciona
          </p>
          <ol className="mt-5 space-y-5">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex gap-4">
                <span className="font-display text-xl leading-none text-gold">{i + 1}</span>
                <div>
                  <p className="text-sm font-semibold text-white">{step.title}</p>
                  <p className="mt-1 text-xs leading-relaxed">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </main>
  );
}
