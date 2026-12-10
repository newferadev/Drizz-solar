import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2, MessageCircle, ArrowRight } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { apiPost } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api";
import { whatsappLink } from "@/lib/content";
import type { CalculatorInput } from "@solar/shared";

const NIGERIAN_STATES = [
  "Lagos", "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno",
  "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT — Abuja", "Gombe", "Imo",
  "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara", "Nasarawa", "Niger", "Ogun",
  "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara",
];

const schema = z.object({
  name: z.string().trim().min(2, "Enter your full name"),
  phone: z.string().trim().min(7, "Enter a valid phone number"),
  email: z.string().trim().email("Enter a valid email address"),
  state: z.string().min(1, "Choose your state"),
  city: z.string().trim().min(2, "Enter your city"),
  address: z.string().trim().min(5, "Enter the installation address"),
  propertyType: z.enum(["RESIDENTIAL", "OFFICE", "COMMERCIAL", "OTHER"]),
  notes: z.string().max(1500).optional(),
  preferredInspectionDate: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function EnquiryDialog({
  open,
  onOpenChange,
  calculation,
  title = "Request a detailed quotation",
  description = "Share your details and our team will review your requirement, then contact you about the next step.",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  calculation?: CalculatorInput | null;
  title?: string;
  description?: string;
}) {
  const [reference, setReference] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      propertyType: calculation?.propertyType ?? "RESIDENTIAL",
      state: "Lagos",
    },
  });

  const onSubmit = async (values: FormValues) => {
    setError(null);
    try {
      const result = await apiPost<{ reference: string }>("/public/enquiries", {
        ...values,
        source: "CALCULATOR",
        preferredInspectionDate: values.preferredInspectionDate
          ? new Date(values.preferredInspectionDate).toISOString()
          : null,
        budget: calculation?.budget ?? null,
        energyRequirements: calculation
          ? `Calculator: ${calculation.appliances.length} appliance types, ${calculation.backupHours}h backup, solar ${
              calculation.solarInterest ? "requested" : "not requested"
            }.`
          : "General quotation request",
        ...(calculation ? { calculation } : {}),
      });
      setReference(result.reference);
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  };

  const close = (next: boolean) => {
    onOpenChange(next);
    if (!next) {
      window.setTimeout(() => {
        setReference(null);
        setError(null);
        reset({ propertyType: calculation?.propertyType ?? "RESIDENTIAL", state: "Lagos" });
      }, 300);
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={close}
      title={reference ? "Your request is in" : title}
      description={reference ? undefined : description}
      size="lg"
    >
      {reference ? (
        <div className="py-3 text-center sm:py-6">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-sun-500/25 text-brand-900">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h3 className="mt-5 font-display text-2xl font-semibold tracking-tight">We have your request</h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-muted">
            Your reference is <strong className="font-semibold text-ink">{reference}</strong>. Our team will review the details and contact you to confirm the next step.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <a
              href={whatsappLink(`Hello Drizz Solar, I just submitted enquiry ${reference}. I would like to discuss my quotation.`)}
              target="_blank"
              rel="noreferrer"
            >
              <Button variant="primary" className="w-full sm:w-auto">
                <MessageCircle className="h-4 w-4" /> Continue on WhatsApp
              </Button>
            </a>
            <Button variant="secondary" onClick={() => close(false)}>
              Close
            </Button>
          </div>
          <p className="mt-6 text-[11px] text-muted">A confirmation email is on its way. Check your spam folder if you do not see it.</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" htmlFor="enquiry-name" error={errors.name?.message}>
              <Input id="enquiry-name" autoComplete="name" placeholder="Your name" {...register("name")} />
            </Field>
            <Field label="Phone number" htmlFor="enquiry-phone" error={errors.phone?.message}>
              <Input id="enquiry-phone" autoComplete="tel" inputMode="tel" placeholder="+234 800 000 0000" {...register("phone")} />
            </Field>
            <Field label="Email address" htmlFor="enquiry-email" error={errors.email?.message}>
              <Input id="enquiry-email" type="email" autoComplete="email" placeholder="you@example.com" {...register("email")} />
            </Field>
            <Field label="Property type" htmlFor="enquiry-property" error={errors.propertyType?.message}>
              <Select id="enquiry-property" {...register("propertyType")}>
                <option value="RESIDENTIAL">Residential</option>
                <option value="OFFICE">Office</option>
                <option value="COMMERCIAL">Commercial property</option>
                <option value="OTHER">Other</option>
              </Select>
            </Field>
            <Field label="State" htmlFor="enquiry-state" error={errors.state?.message}>
              <Select id="enquiry-state" {...register("state")}>
                {NIGERIAN_STATES.map((state) => (
                  <option key={state} value={state}>{state}</option>
                ))}
              </Select>
            </Field>
            <Field label="City / area" htmlFor="enquiry-city" error={errors.city?.message}>
              <Input id="enquiry-city" autoComplete="address-level2" placeholder="Lekki" {...register("city")} />
            </Field>
          </div>
          <Field label="Installation address" htmlFor="enquiry-address" error={errors.address?.message}>
            <Input id="enquiry-address" autoComplete="street-address" placeholder="Street, building or estate" {...register("address")} />
          </Field>
          <Field
            label="Preferred inspection date (optional)"
            htmlFor="enquiry-date"
            error={errors.preferredInspectionDate?.message}
            hint="We will confirm availability before the visit."
          >
            <Input id="enquiry-date" type="date" min={new Date().toISOString().split("T")[0]} {...register("preferredInspectionDate")} />
          </Field>
          <Field label="Anything else we should know?" htmlFor="enquiry-notes" error={errors.notes?.message}>
            <Textarea id="enquiry-notes" placeholder="Existing inverter, roof type, generator, preferred equipment, access notes…" {...register("notes")} />
          </Field>
          {error ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
          <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-sm text-[11px] leading-5 text-muted">
              We use these details only to respond to your request. No payment is required.
            </p>
            <Button type="submit" loading={isSubmitting} className="shrink-0">
              Send request <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
