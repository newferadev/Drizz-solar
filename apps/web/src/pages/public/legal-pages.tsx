import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHero } from "@/components/site/page-hero";

export function PrivacyPage() {
  return (
    <>
      <PageHero eyebrow="Legal" title={<>Privacy notice.</>} description="How we handle the information you give us through this website and customer portal." breadcrumb={[{ label: "Home", to: "/" }, { label: "Privacy" }]} />
      <section className="page-shell section-pad max-w-4xl">
        <div className="space-y-8 text-sm leading-8 text-muted">
          <div><h2 className="font-display text-xl font-semibold text-ink">What we collect</h2><p className="mt-2">Contact details, property and installation details, calculator inputs, quotation records, payment records, support messages and files you upload. Payment card details are handled by Paystack and are never stored on our servers.</p></div>
          <div><h2 className="font-display text-xl font-semibold text-ink">Why we use it</h2><p className="mt-2">To answer enquiries, prepare quotations, schedule inspections, deliver and support installations, process payment records, manage warranties and meet legal obligations.</p></div>
          <div><h2 className="font-display text-xl font-semibold text-ink">Who receives it</h2><p className="mt-2">Authorised staff of the business and service providers needed to run the platform, such as hosting, email delivery, file storage and payment processing. We do not sell customer data.</p></div>
          <div><h2 className="font-display text-xl font-semibold text-ink">Your choices</h2><p className="mt-2">You can ask to access, correct or delete your personal information, subject to records we must retain for financial, warranty or legal reasons. Contact us using the details on the contact page.</p></div>
          <p className="text-xs text-muted/70">This is a working notice. Add the business's registered details and any applicable regulatory information before production launch.</p>
        </div>
      </section>
    </>
  );
}

export function TermsPage() {
  return (
    <>
      <PageHero eyebrow="Legal" title={<>Terms of service.</>} description="The basic terms that apply to website use, quotations, inspections and installation work." breadcrumb={[{ label: "Home", to: "/" }, { label: "Terms" }]} />
      <section className="page-shell section-pad max-w-4xl">
        <div className="space-y-8 text-sm leading-8 text-muted">
          <div><h2 className="font-display text-xl font-semibold text-ink">Estimates are preliminary</h2><p className="mt-2">Calculator results and price bands are not engineering designs or binding offers. Final equipment and pricing depend on a technical site assessment, equipment availability and the agreed scope.</p></div>
          <div><h2 className="font-display text-xl font-semibold text-ink">Quotations and payments</h2><p className="mt-2">A quotation states its validity and payment terms. Online payments are processed by Paystack and are only treated as successful after server-side verification. A browser redirect is not proof of payment.</p></div>
          <div><h2 className="font-display text-xl font-semibold text-ink">Warranty</h2><p className="mt-2">Warranty cover follows the actual manufacturer terms for the supplied equipment, recorded by model and serial number. Damage, misuse, unauthorised work and normal wear are assessed separately.</p></div>
          <div><h2 className="font-display text-xl font-semibold text-ink">Site access and safety</h2><p className="mt-2">Customers must provide safe access, accurate property information and permission for the work. Installation schedules can change for weather, access, safety or equipment availability.</p></div>
          <p className="text-xs text-muted/70">This is a working policy. Have final terms reviewed for the business before launch.</p>
        </div>
      </section>
    </>
  );
}

export function NotFoundPage() {
  return (
    <div className="page-shell flex min-h-[70vh] flex-col items-center justify-center text-center">
      <div className="eyebrow">404</div>
      <h1 className="display-lg mt-4">That page is off the grid.</h1>
      <p className="mt-4 max-w-md text-sm leading-7 text-muted">The address may be wrong, or the page may have moved. Let us get you back to something useful.</p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link to="/"><Button><ArrowLeft className="h-4 w-4" /> Back home</Button></Link>
        <Link to="/calculator"><Button variant="secondary">Calculate my needs</Button></Link>
      </div>
    </div>
  );
}
