"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { track } from "@vercel/analytics";
import { Input, type InputProps } from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  ACCOMMODATION,
  DATE_FLEXIBILITY,
  EMPTY_QUOTE_REQUEST,
  INDIFFERENT,
  MEAL_PLANS,
  TRIP_TYPES,
  quoteRequestSchema,
  type QuoteRequestField,
  type QuoteRequestInput,
} from "../schemas";
import { buildQuoteRequestUrl } from "../whatsapp";

const WHATSAPP_PHONE = process.env.NEXT_PUBLIC_WHATSAPP_PHONE;

type Errors = Partial<Record<QuoteRequestField, string>>;

/* ───────────── Piezas de UI ───────────── */

function Section({ eyebrow, title, children }: { eyebrow: string; title: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-[var(--radius-lg)] border border-border-subtle bg-surface p-5 shadow-soft sm:p-8">
      <p className="flex items-center gap-3 text-[0.62rem] font-semibold uppercase tracking-[0.3em] text-gold">
        {eyebrow}
        <span className="h-px w-8 bg-gold/50" aria-hidden />
      </p>
      <h2 className="mt-2 font-display text-2xl tracking-tight sm:text-[1.7rem]">{title}</h2>
      <div className="mt-2 divide-y divide-border-subtle">{children}</div>
    </section>
  );
}

function Question({
  id,
  number,
  title,
  hint,
  error,
  children,
}: {
  id: string;
  number: number;
  title: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  const labelId = `${id}-label`;
  return (
    <div id={id} role="group" aria-labelledby={labelId} className="scroll-mt-32 py-6 last:pb-0">
      <div className="flex items-baseline gap-3">
        <span className="font-display text-sm text-gold tabular-nums" aria-hidden>
          {String(number).padStart(2, "0")}
        </span>
        <div className="min-w-0">
          <p id={labelId} className="text-[0.95rem] font-semibold text-foreground">
            {title}
          </p>
          {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
        </div>
      </div>
      <div className="mt-4 sm:pl-8">{children}</div>
      {error && (
        <p className="mt-2 text-xs font-medium text-red-600 sm:pl-8" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function TextField({ invalid, className, ...props }: InputProps & { invalid?: boolean }) {
  return (
    <Input
      aria-invalid={invalid || undefined}
      className={cn(
        "h-12 rounded-xl bg-white text-base sm:text-sm",
        invalid && "border-red-400 focus-visible:ring-red-400",
        className,
      )}
      {...props}
    />
  );
}

function SubLabel({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-medium tracking-wide text-muted">
      {children}
    </label>
  );
}

const CheckIcon = () => (
  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="m5 12 5 5 9-10" />
  </svg>
);

function Chip({
  selected,
  onToggle,
  role,
  children,
}: {
  selected: boolean;
  onToggle: () => void;
  role: "checkbox" | "radio";
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={selected}
      onClick={onToggle}
      className={cn(
        "inline-flex min-h-10 items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition-all duration-200 active:scale-[0.97]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
        selected
          ? "border-accent bg-accent text-accent-foreground shadow-[0_8px_20px_-10px_rgba(37,67,107,0.6)]"
          : "border-border-subtle bg-white text-foreground/80 hover:border-accent/40 hover:bg-accent-soft",
      )}
    >
      {selected && <CheckIcon />}
      {children}
    </button>
  );
}

function ChipGroup<T extends string>({
  options,
  value,
  onChange,
  exclusive,
}: {
  options: readonly T[];
  value: T[];
  onChange: (next: T[]) => void;
  /** Opción que excluye a las demás (ej. "Me da igual") */
  exclusive?: string;
}) {
  const toggle = (option: T) => {
    if (value.includes(option)) return onChange(value.filter((v) => v !== option));
    if (option === exclusive) return onChange([option]);
    onChange([...value.filter((v) => v !== exclusive), option]);
  };
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <Chip key={option} role="checkbox" selected={value.includes(option)} onToggle={() => toggle(option)}>
          {option}
        </Chip>
      ))}
    </div>
  );
}

function Stepper({
  id,
  label,
  value,
  min,
  max,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const btn =
    "flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-white text-lg leading-none text-foreground transition-colors hover:border-accent/40 hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <div className="flex h-14 items-center justify-between rounded-xl border border-border-subtle bg-white pl-4 pr-2.5">
      <span id={id} className="text-sm font-medium text-foreground">
        {label}
      </span>
      <div className="flex items-center gap-3">
        <button type="button" className={btn} aria-label={`Restar ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onChange(value - 1)}>
          −
        </button>
        <span className="w-5 text-center font-display text-lg tabular-nums" aria-live="polite" aria-labelledby={id}>
          {value}
        </span>
        <button type="button" className={btn} aria-label={`Sumar ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onChange(value + 1)}>
          +
        </button>
      </div>
    </div>
  );
}

const reveal = {
  initial: { opacity: 0, height: 0 },
  animate: { opacity: 1, height: "auto" },
  exit: { opacity: 0, height: 0 },
  transition: { duration: 0.25, ease: [0.16, 1, 0.3, 1] as const },
};

const WhatsAppIcon = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
  </svg>
);

/* ───────────── Formulario ───────────── */

function todayISO() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 10);
}

/** Campos que comparten bloque de pregunta con otro campo. */
const FIELD_ANCHOR: Partial<Record<QuoteRequestField, QuoteRequestField>> = {
  departure: "returnDate",
  month: "returnDate",
  dateFlexibility: "returnDate",
  adults: "minorsAges",
  minors: "minorsAges",
  tripTypeOther: "tripTypes",
};

function scrollToField(field: QuoteRequestField) {
  const el = document.getElementById(`q-${FIELD_ANCHOR[field] ?? field}`);
  if (!el) return;
  if (window.__lenis) window.__lenis.scrollTo(el, { offset: -140, duration: 1 });
  else el.scrollIntoView({ behavior: "smooth", block: "center" });
  const focusable = el.querySelector<HTMLElement>("input, textarea, button");
  focusable?.focus({ preventScroll: true });
}

export function QuoteRequestForm() {
  const [data, setData] = useState<QuoteRequestInput>(EMPTY_QUOTE_REQUEST);
  const [errors, setErrors] = useState<Errors>({});
  const [sentUrl, setSentUrl] = useState<string | null>(null);

  const set = <K extends QuoteRequestField>(field: K, value: QuoteRequestInput[K]) => {
    setData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const onlyMonth = data.dateFlexibility === "Solo sé el mes";

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!WHATSAPP_PHONE) return;

    const result = quoteRequestSchema.safeParse(data);
    if (!result.success) {
      const next: Errors = {};
      for (const issue of result.error.issues) {
        const field = issue.path[0] as QuoteRequestField;
        next[field] ??= issue.message;
      }
      setErrors(next);
      scrollToField(Object.keys(next)[0] as QuoteRequestField);
      return;
    }

    const url = buildQuoteRequestUrl(WHATSAPP_PHONE, result.data);
    track("quote_request_submit", { destination: result.data.destination });
    // En desktop abre una pestaña nueva; si el navegador la bloquea (o en
    // algunos mobile), navegamos en la misma pestaña para que abra la app.
    const opened = window.open(url, "_blank");
    if (!opened) window.location.href = url;
    setSentUrl(url);
  };

  if (sentUrl) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-[var(--radius-lg)] border border-border-subtle bg-surface p-8 text-center shadow-soft sm:p-12"
      >
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366]/15 text-[#1a9e4b]">
          <WhatsAppIcon />
        </span>
        <h2 className="mt-5 font-display text-3xl tracking-tight">
          ¡Listo, <em className="italic text-accent">{data.name.trim().split(" ")[0]}</em>!
        </h2>
        <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted">
          Se abrió WhatsApp con tu pedido. Solo tenés que tocar <strong>enviar</strong> en el
          chat y te respondemos con opciones a medida a la brevedad.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <a
            href={sentUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-12 items-center gap-2 rounded-full bg-[#25D366] px-7 text-sm font-semibold text-white shadow-lg shadow-black/10 transition-all hover:-translate-y-0.5 hover:bg-[#1ebe5d]"
          >
            <WhatsAppIcon />
            Abrir WhatsApp de nuevo
          </a>
          <button
            type="button"
            onClick={() => setSentUrl(null)}
            className="inline-flex h-12 items-center rounded-full border border-border-subtle px-6 text-sm font-semibold text-foreground transition-colors hover:bg-accent-soft"
          >
            Editar mis respuestas
          </button>
        </div>
        <Link href="/" className="mt-6 inline-block text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground hover:text-accent">
          Volver al inicio
        </Link>
      </motion.div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      <Section eyebrow="Paso 1" title={<>Sobre <em className="italic text-accent">vos</em></>}>
        <Question id="q-name" number={1} title="Nombre y apellido" error={errors.name}>
          <TextField
            name="name"
            autoComplete="name"
            placeholder="Ej: Laura Fernández"
            value={data.name}
            invalid={!!errors.name}
            onChange={(e) => set("name", e.target.value)}
          />
        </Question>
        <Question id="q-phone" number={2} title="WhatsApp" hint="Para enviarte la cotización." error={errors.phone}>
          <TextField
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="Ej: 2983 123456"
            value={data.phone}
            invalid={!!errors.phone}
            onChange={(e) => set("phone", e.target.value)}
          />
        </Question>
      </Section>

      <Section eyebrow="Paso 2" title={<>El <em className="italic text-accent">viaje</em></>}>
        <Question id="q-destination" number={3} title="¿A dónde te gustaría viajar?" hint="Un destino, varios, o una idea general (ej: Caribe, sur argentino)." error={errors.destination}>
          <TextField
            name="destination"
            placeholder="Ej: Punta Cana"
            value={data.destination}
            invalid={!!errors.destination}
            onChange={(e) => set("destination", e.target.value)}
          />
        </Question>

        <Question id="q-returnDate" number={4} title="¿En qué fechas?" error={errors.returnDate}>
          <div role="radiogroup" aria-label="Flexibilidad de fechas" className="flex flex-wrap gap-2">
            {DATE_FLEXIBILITY.map((option) => (
              <Chip
                key={option}
                role="radio"
                selected={data.dateFlexibility === option}
                onToggle={() => set("dateFlexibility", data.dateFlexibility === option ? null : option)}
              >
                {option}
              </Chip>
            ))}
          </div>
          <AnimatePresence mode="wait" initial={false}>
            {onlyMonth ? (
              <motion.div key="month" {...reveal} className="overflow-hidden">
                <div className="pt-4 sm:max-w-xs">
                  <SubLabel htmlFor="month">Mes aproximado</SubLabel>
                  <TextField id="month" type="month" min={todayISO().slice(0, 7)} value={data.month} onChange={(e) => set("month", e.target.value)} />
                </div>
              </motion.div>
            ) : (
              <motion.div key="dates" {...reveal} className="overflow-hidden">
                <div className="grid gap-3 pt-4 sm:grid-cols-2">
                  <div>
                    <SubLabel htmlFor="departure">Salida</SubLabel>
                    <TextField id="departure" type="date" min={todayISO()} value={data.departure} onChange={(e) => set("departure", e.target.value)} />
                  </div>
                  <div>
                    <SubLabel htmlFor="returnDate">Regreso</SubLabel>
                    <TextField
                      id="returnDate"
                      type="date"
                      min={data.departure || todayISO()}
                      value={data.returnDate}
                      invalid={!!errors.returnDate}
                      onChange={(e) => set("returnDate", e.target.value)}
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Question>

        <Question id="q-duration" number={5} title="¿Cuántos días o noches, aproximadamente?" error={errors.duration}>
          <TextField name="duration" placeholder="Ej: 7 noches" className="sm:max-w-xs" value={data.duration} onChange={(e) => set("duration", e.target.value)} />
        </Question>

        <Question id="q-minorsAges" number={6} title="¿Cuántos viajan?" error={errors.adults ?? errors.minorsAges}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Stepper id="adults-label" label="Adultos" value={data.adults} min={1} max={30} onChange={(v) => set("adults", v)} />
            <Stepper id="minors-label" label="Menores" value={data.minors} min={0} max={30} onChange={(v) => set("minors", v)} />
          </div>
          <AnimatePresence initial={false}>
            {data.minors > 0 && (
              <motion.div {...reveal} className="overflow-hidden">
                <div className="pt-4">
                  <SubLabel htmlFor="minorsAges">Edades de los menores</SubLabel>
                  <TextField
                    id="minorsAges"
                    placeholder={data.minors === 1 ? "Ej: 8" : "Ej: 5 y 9"}
                    value={data.minorsAges}
                    invalid={!!errors.minorsAges}
                    onChange={(e) => set("minorsAges", e.target.value)}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Question>
      </Section>

      <Section eyebrow="Paso 3" title={<>Tus <em className="italic text-accent">preferencias</em></>}>
        <Question id="q-tripTypes" number={7} title="¿Qué tipo de viaje buscás?" hint="Podés elegir varias opciones.">
          <ChipGroup options={TRIP_TYPES} value={data.tripTypes} onChange={(v) => set("tripTypes", v)} />
          <AnimatePresence initial={false}>
            {data.tripTypes.includes("Otro") && (
              <motion.div {...reveal} className="overflow-hidden">
                <div className="pt-4">
                  <TextField
                    aria-label="Otro tipo de viaje"
                    placeholder="Contanos qué tipo de viaje"
                    value={data.tripTypeOther}
                    onChange={(e) => set("tripTypeOther", e.target.value)}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Question>

        <Question id="q-accommodation" number={8} title="¿Qué alojamiento preferís?">
          <ChipGroup options={ACCOMMODATION} value={data.accommodation} exclusive={INDIFFERENT} onChange={(v) => set("accommodation", v)} />
        </Question>

        <Question id="q-meals" number={9} title="¿Qué régimen de comidas preferís?">
          <ChipGroup options={MEAL_PLANS} value={data.meals} exclusive={INDIFFERENT} onChange={(v) => set("meals", v)} />
        </Question>
      </Section>

      <Section eyebrow="Paso 4" title={<>Últimos <em className="italic text-accent">detalles</em></>}>
        <Question id="q-budget" number={10} title="Presupuesto aproximado" hint="Opcional. Nos ayuda a buscarte opciones que te sirvan." error={errors.budget}>
          <TextField name="budget" placeholder="Ej: USD 2.000 por persona" value={data.budget} onChange={(e) => set("budget", e.target.value)} />
        </Question>

        <Question id="q-notes" number={11} title="¿Algo más que quieras contarme?" error={errors.notes}>
          <textarea
            name="notes"
            rows={4}
            maxLength={1000}
            placeholder="Ej: celebramos un aniversario, preferimos vuelos sin escalas…"
            value={data.notes}
            onChange={(e) => set("notes", e.target.value)}
            data-lenis-prevent
            className="w-full resize-y rounded-xl border border-border-subtle bg-white px-3 py-3 text-base text-foreground shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:text-sm"
          />
        </Question>
      </Section>

      <div className="flex flex-col items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={!WHATSAPP_PHONE}
          className="inline-flex h-14 w-full items-center justify-center gap-2.5 rounded-full bg-[#25D366] px-8 text-base font-semibold tracking-tight text-white shadow-[0_14px_40px_-14px_rgba(19,36,59,0.55)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#1ebe5d] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:min-w-80"
        >
          <WhatsAppIcon />
          Enviar por WhatsApp
        </button>
        <p className="text-center text-xs text-muted-foreground">
          {WHATSAPP_PHONE
            ? "Se abre WhatsApp con tus respuestas listas para enviar."
            : "El envío por WhatsApp no está disponible en este momento."}
        </p>
      </div>
    </form>
  );
}
