import type { Metadata } from "next";
import { T } from "@/components/providers/language-provider";
import { LanguageToggle } from "@/components/public/language-toggle";
import { BackLink, Logo } from "@/components/ui/brand";
import { COMPANY } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Terms for pharmacy websites",
};

const sections: { title: string; points: string[] }[] = [
  {
    title: "Your website, your content",
    points: [
      "You decide what goes on your website: licences, pharmacist details, stock, photos, logo and text.",
      "You are responsible for that content. It must be accurate, up to date, lawful and yours to use.",
      "We do not check or verify licences, stock lists or photos. Our approval only means your request and payment are in order.",
      "Your licences, registrations and the way you run your pharmacy remain your responsibility.",
    ],
  },
  {
    title: "What the website is for",
    points: [
      "It is an information page. Medicines must not be sold, ordered or paid for through it.",
      "Do not publish customer or patient details.",
    ],
  },
  {
    title: "When we may pause a website",
    points: [
      "When a payment is overdue.",
      "When a court or authority requires it, or we are told about content that appears to be unlawful.",
      "We will tell you on the contact details you gave us. Pausing hides the website; it does not delete your data.",
    ],
  },
  {
    title: "Information we keep",
    points: [
      "Your name, phone number, email, address, payment reference and screenshot, and design, so we can set up and support your website.",
      "Stock photos are visible only through your login. Licence copies are private unless you choose to show them.",
      "You can ask us to correct or delete your information.",
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="min-h-dvh bg-paper-50">
      <header className="border-b border-brand-950/10 bg-white">
        <div className="container-page flex h-18 items-center justify-between gap-3">
          <Logo />
          <LanguageToggle />
        </div>
      </header>
      <main className="container-page py-12">
        <div className="mb-6">
          <BackLink>
            <T>Home</T>
          </BackLink>
        </div>
        <div className="max-w-2xl">
          <h1 className="text-[2.2rem] font-extrabold leading-tight tracking-[-0.04em] text-brand-950">
            <T>Terms for pharmacy websites</T>
          </h1>
          <p className="mt-3 text-[15px] leading-7 text-brand-950/70">
            <T values={{ company: COMPANY.name }}>
              {"FrevPharma is run by {company}. By asking for a website you agree to these terms."}
            </T>
          </p>
          {sections.map((section) => (
            <section key={section.title} className="mt-9">
              <h2 className="text-lg font-extrabold text-brand-950">
                <T>{section.title}</T>
              </h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-[15px] leading-7 text-brand-950/80 marker:text-accent">
                {section.points.map((point) => (
                  <li key={point}>
                    <T>{point}</T>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <section className="mt-9">
            <h2 className="text-lg font-extrabold text-brand-950">
              <T>Complaints and questions</T>
            </h2>
            <p className="mt-3 text-[15px] leading-7 text-brand-950/80">
              <T
                values={{
                  email: (
                    <a
                      href={`mailto:${COMPANY.email}`}
                      className="font-extrabold text-brand-600 underline underline-offset-2"
                    >
                      {COMPANY.email}
                    </a>
                  ),
                }}
              >
                {"To report a page or ask a question, email {email} with the page's address."}
              </T>
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
