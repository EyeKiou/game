"use client";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { HostCard } from "@/components/host/HostCard";
import {
  Button,
  Card,
  CodeInput,
  Field,
  LanguageSwitch,
  Page,
} from "@/components/ui";
import { copy, Lang } from "@/lib/i18n";

export default function Home() {
  const router = useRouter();
  const [lang, setLang] = useState<Lang>("en");
  const t = copy[lang];

  function join(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const code = String(new FormData(e.currentTarget).get("code"))
      .trim()
      .toUpperCase();
    router.push(`/join?code=${encodeURIComponent(code)}&lang=${lang}`);
  }

  return (
    <Page
      width="medium"
      aside={<LanguageSwitch lang={lang} onChange={setLang} />}
    >
      <section className="grid gap-3 py-4 sm:py-10">
        {/* The slogan is a brand element, so it stays in English in both languages. */}
        <p className="text-xs font-semibold tracking-[0.3em] text-cyan uppercase">
          Scan. Play. Laugh. Win.
        </p>
        <h1 className="max-w-[18ch] text-4xl sm:text-6xl">
          <span className="text-signature">{t.title.split(" — ")[1]}</span>
        </h1>
      </section>
      <div className="grid items-start gap-5 md:grid-cols-2">
        <Card
          title={t.join}
          hint={t.joinHint}
          className="ring-brand/40 md:sticky md:top-6"
        >
          <form className="grid gap-4" onSubmit={join}>
            <Field label={t.code}>
              <CodeInput name="code" />
            </Field>
            <Button type="submit" variant="primary" size="lg">
              {t.join}
            </Button>
          </form>
        </Card>
        <HostCard t={t} lang={lang} />
      </div>
    </Page>
  );
}
