import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarDays, CheckCircle2, Clock3, Mail, MapPin, MessageCircle, Phone, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { PageHero } from "@/components/site/page-hero";
import { apiGet, apiPost, apiErrorMessage } from "@/lib/api";
import { BUSINESS, whatsappLink } from "@/lib/content";
import { cn } from "@/lib/utils";

const NIGERIAN_STATES = ["Lagos", "Ogun", "Oyo", "Osun", "Ondo", "Ekiti", "FCT — Abuja", "Rivers", "Enugu", "Anambra", "Delta", "Edo", "Kano", "Kaduna", "Other"];
const SLOTS = ["09:00 - 11:00", "12:00 - 14:00", "15:00 - 17:00"];

const messageSchema = z.object({
  name: z.string().trim().min(2, "Enter your name"),
  email: z.string().trim().email("Enter a valid email"),
  phone: z.string().trim().max(20).optional(),
  subject: z.string().trim().min(2, "Add a subject"),
  message: z.string().trim().min(10, "Tell us a little more"),
});
type MessageValues = z.infer<typeof messageSchema>;

const inspectionSchema = z.object({
  name: z.string().trim().min(2, "Enter your name"),
  email: z.string().trim().email("Enter a valid email"),
  phone: z.string().trim().min(7, "Enter a valid phone number"),
  address: z.string().trim().min(5, "Enter the site address"),
  city: z.string().trim().min(2, "Enter the city or area"),
  state: z.string().min(1, "Choose a state"),
  propertyType: z.enum(["RESIDENTIAL", "OFFICE", "COMMERCIAL", "OTHER"]),
  preferredDate: z.string().min(1, "Choose a date"),
  preferredTime: z.string().min(1, "Choose a time"),
  notes: z.string().max(1500).optional(),
});
type InspectionValues = z.infer<typeof inspectionSchema>;

export function ContactPage() {
  const [tab, setTab] = useState<"message" | "inspection">("message");
  const [messageRef, setMessageRef] = useState<string | null>(null);
  const [inspectionRef, setInspectionRef] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const messageForm = useForm<MessageValues>({ resolver: zodResolver(messageSchema) });
  const inspectionForm = useForm<InspectionValues>({
    resolver: zodResolver(inspectionSchema),
    defaultValues: { state: "Lagos", propertyType: "RESIDENTIAL", preferredTime: SLOTS[0] },
  });
  const selectedDate = inspectionForm.watch("preferredDate");

  const availability = useQuery({
    queryKey: ["inspection-availability", selectedDate],
    queryFn: () => apiGet<{ booked: string[] }>(`/public/availability?date=${selectedDate}`),
    enabled: Boolean(selectedDate),
  });

  const submitMessage = async (values: MessageValues) => {
    setServerError(null);
    try {
      const result = await apiPost<{ reference: string }>("/public/contact", values);
      setMessageRef(result.reference);
      messageForm.reset();
    } catch (error) {
      setServerError(apiErrorMessage(error));
    }
  };

  const submitInspection = async (values: InspectionValues) => {
    setServerError(null);
    try {
      const result = await apiPost<{ reference: string }>("/public/inspections", {
        ...values,
        preferredDate: new Date(`${values.preferredDate}T09:00:00`).toISOString(),
      });
      setInspectionRef(result.reference);
      inspectionForm.reset({ state: "Lagos", propertyType: "RESIDENTIAL", preferredTime: SLOTS[0] });
    } catch (error) {
      setServerError(apiErrorMessage(error));
    }
  };

  return (
    <>
      <PageHero
        eyebrow="Talk to us"
        title={<>Talk to us. <span className="gradient-text-warm">No long talk.</span></>}
        description="Send a message, book a site inspection or start a WhatsApp chat. We go ask about the property and the load before we suggest any equipment."
      />

      <section className="page-shell section-pad pt-10 sm:pt-12">
        <div className="grid gap-10 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
          <div>
            <div className="space-y-3">
              <a href={whatsappLink()} target="_blank" rel="noreferrer" className="group flex items-center gap-4 rounded-2xl border border-line bg-canvas p-4 transition hover:border-brand-900/25">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sun-500/25 text-brand-900"><MessageCircle className="h-5 w-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted">WhatsApp</p>
                  <p className="mt-0.5 truncate text-sm font-semibold">Fastest way to reach us</p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted transition group-hover:translate-x-0.5" />
              </a>
              <a href={`tel:${BUSINESS.phone}`} className="group flex items-center gap-4 rounded-2xl border border-line bg-canvas p-4 transition hover:border-brand-900/25">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-paper text-brand-800"><Phone className="h-5 w-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Phone</p>
                  <p className="mt-0.5 truncate text-sm font-semibold">{BUSINESS.phone}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted" />
              </a>
              <a href={`mailto:${BUSINESS.email}`} className="group flex items-center gap-4 rounded-2xl border border-line bg-canvas p-4 transition hover:border-brand-900/25">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-paper text-brand-800"><Mail className="h-5 w-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Email</p>
                  <p className="mt-0.5 truncate text-sm font-semibold">{BUSINESS.email}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted" />
              </a>
            </div>

            <div className="mt-8 border-t border-line pt-6">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
                <div>
                  <p className="text-xs font-bold">Service area</p>
                  <p className="mt-1 text-[11px] leading-5 text-muted">Lagos and nationwide projects by assessment. We confirm travel and support before accepting work outside Lagos.</p>
                </div>
              </div>
              <div className="mt-4 flex items-start gap-3">
                <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
                <div>
                  <p className="text-xs font-bold">Business hours</p>
                  <p className="mt-1 text-[11px] leading-5 text-muted">{BUSINESS.hours}. Inspections are by confirmed appointment only.</p>
                </div>
              </div>
            </div>

            <div className="mt-8 overflow-hidden rounded-2xl bg-brand-900 p-5 text-white">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-sun-500">Before you book</p>
              <p className="mt-2 text-xs leading-6 text-white/55">Have the address, property type and a rough list of appliances you want to back up. It makes the visit more useful.</p>
            </div>
          </div>

          <div className="rounded-3xl border border-line bg-canvas p-5 shadow-soft sm:p-7">
            <div className="flex gap-1 rounded-full border border-line bg-paper p-1">
              <button
                type="button"
                onClick={() => { setTab("message"); setServerError(null); }}
                className={cn("flex-1 rounded-full px-4 py-2 text-xs font-bold transition", tab === "message" ? "bg-brand-900 text-white shadow-soft" : "text-muted hover:text-ink")}
              >
                Send a message
              </button>
              <button
                type="button"
                onClick={() => { setTab("inspection"); setServerError(null); }}
                className={cn("flex-1 rounded-full px-4 py-2 text-xs font-bold transition", tab === "inspection" ? "bg-brand-900 text-white shadow-soft" : "text-muted hover:text-ink")}
              >
                Book an inspection
              </button>
            </div>

            {tab === "message" ? (
              messageRef ? (
                <SuccessPanel reference={messageRef} onReset={() => setMessageRef(null)} title="Message received" text="We have your message. Our team will reply during business hours." whatsappMessage={`Hello Drizz Solar, I sent contact message ${messageRef}.`} />
              ) : (
                <form onSubmit={messageForm.handleSubmit(submitMessage)} className="mt-6 space-y-4" noValidate>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Your name" htmlFor="contact-name" error={messageForm.formState.errors.name?.message}>
                      <Input id="contact-name" placeholder="Full name" {...messageForm.register("name")} />
                    </Field>
                    <Field label="Email address" htmlFor="contact-email" error={messageForm.formState.errors.email?.message}>
                      <Input id="contact-email" type="email" placeholder="you@example.com" {...messageForm.register("email")} />
                    </Field>
                  </div>
                  <Field label="Phone number (optional)" htmlFor="contact-phone" error={messageForm.formState.errors.phone?.message}>
                    <Input id="contact-phone" inputMode="tel" placeholder="+234 800 000 0000" {...messageForm.register("phone")} />
                  </Field>
                  <Field label="Subject" htmlFor="contact-subject" error={messageForm.formState.errors.subject?.message}>
                    <Input id="contact-subject" placeholder="What is this about?" {...messageForm.register("subject")} />
                  </Field>
                  <Field label="Message" htmlFor="contact-message" error={messageForm.formState.errors.message?.message}>
                    <Textarea id="contact-message" rows={6} placeholder="Tell us about the property, your current setup and what you need." {...messageForm.register("message")} />
                  </Field>
                  {serverError ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{serverError}</p> : null}
                  <Button type="submit" loading={messageForm.formState.isSubmitting} className="w-full sm:w-auto">
                    Send message <Send className="h-4 w-4" />
                  </Button>
                </form>
              )
            ) : inspectionRef ? (
              <SuccessPanel reference={inspectionRef} onReset={() => setInspectionRef(null)} title="Inspection requested" text="We will check the slot and confirm by phone or email. Your request is not a confirmed appointment yet." whatsappMessage={`Hello Drizz Solar, I requested inspection ${inspectionRef}.`} />
            ) : (
              <form onSubmit={inspectionForm.handleSubmit(submitInspection)} className="mt-6 space-y-4" noValidate>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Your name" htmlFor="inspection-name" error={inspectionForm.formState.errors.name?.message}>
                    <Input id="inspection-name" placeholder="Full name" {...inspectionForm.register("name")} />
                  </Field>
                  <Field label="Email address" htmlFor="inspection-email" error={inspectionForm.formState.errors.email?.message}>
                    <Input id="inspection-email" type="email" placeholder="you@example.com" {...inspectionForm.register("email")} />
                  </Field>
                  <Field label="Phone number" htmlFor="inspection-phone" error={inspectionForm.formState.errors.phone?.message}>
                    <Input id="inspection-phone" inputMode="tel" placeholder="+234 800 000 0000" {...inspectionForm.register("phone")} />
                  </Field>
                  <Field label="Property type" htmlFor="inspection-property" error={inspectionForm.formState.errors.propertyType?.message}>
                    <Select id="inspection-property" {...inspectionForm.register("propertyType")}>
                      <option value="RESIDENTIAL">Residential</option>
                      <option value="OFFICE">Office</option>
                      <option value="COMMERCIAL">Commercial</option>
                      <option value="OTHER">Other</option>
                    </Select>
                  </Field>
                  <Field label="State" htmlFor="inspection-state" error={inspectionForm.formState.errors.state?.message}>
                    <Select id="inspection-state" {...inspectionForm.register("state")}>
                      {NIGERIAN_STATES.map((state) => <option key={state} value={state}>{state}</option>)}
                    </Select>
                  </Field>
                  <Field label="City / area" htmlFor="inspection-city" error={inspectionForm.formState.errors.city?.message}>
                    <Input id="inspection-city" placeholder="Lekki" {...inspectionForm.register("city")} />
                  </Field>
                </div>
                <Field label="Site address" htmlFor="inspection-address" error={inspectionForm.formState.errors.address?.message}>
                  <Input id="inspection-address" placeholder="Street, building or estate" {...inspectionForm.register("address")} />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Preferred date" htmlFor="inspection-date" error={inspectionForm.formState.errors.preferredDate?.message}>
                    <Input id="inspection-date" type="date" min={new Date(Date.now() + 86400000).toISOString().split("T")[0]} {...inspectionForm.register("preferredDate")} />
                  </Field>
                  <Field label="Preferred time" htmlFor="inspection-time" error={inspectionForm.formState.errors.preferredTime?.message}>
                    <Select id="inspection-time" {...inspectionForm.register("preferredTime")}>
                      {SLOTS.map((slot) => {
                        const booked = availability.data?.booked.includes(slot);
                        return <option key={slot} value={slot} disabled={booked}>{slot}{booked ? " · reserved" : ""}</option>;
                      })}
                    </Select>
                  </Field>
                </div>
                {selectedDate ? (
                  <p className="flex items-center gap-2 text-[11px] text-muted">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {availability.isLoading ? "Checking available slots…" : `${SLOTS.length - (availability.data?.booked.length ?? 0)} slot(s) shown for this date.`}
                  </p>
                ) : null}
                <Field label="Notes for the inspection" htmlFor="inspection-notes" error={inspectionForm.formState.errors.notes?.message}>
                  <Textarea id="inspection-notes" rows={4} placeholder="Access notes, existing inverter, roof type, generator, preferred equipment…" {...inspectionForm.register("notes")} />
                </Field>
                {serverError ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{serverError}</p> : null}
                <Button type="submit" loading={inspectionForm.formState.isSubmitting} className="w-full sm:w-auto">
                  Request inspection <ArrowRight className="h-4 w-4" />
                </Button>
                <p className="text-[10px] leading-5 text-muted">This is a request. Our team confirms the appointment after checking availability and site details.</p>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

function SuccessPanel({
  reference,
  title,
  text,
  whatsappMessage,
  onReset,
}: {
  reference: string;
  title: string;
  text: string;
  whatsappMessage: string;
  onReset: () => void;
}) {
  return (
    <div className="py-10 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-sun-500/25 text-brand-900"><CheckCircle2 className="h-7 w-7" /></div>
      <h3 className="mt-5 font-display text-2xl font-semibold tracking-tight">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-muted">{text}</p>
      <p className="mt-4 inline-block rounded-full border border-line bg-white px-4 py-2 text-xs font-bold">{reference}</p>
      <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
        <a href={whatsappLink(whatsappMessage)} target="_blank" rel="noreferrer"><Button size="sm"><MessageCircle className="h-4 w-4" /> Continue on WhatsApp</Button></a>
        <Button size="sm" variant="secondary" onClick={onReset}>Send another</Button>
      </div>
    </div>
  );
}
