import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormSkeleton } from "@/components/skeletons";
import { LoginForm } from "../_components/auth-forms";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-xl font-semibold">Log in</h1>
      <Suspense fallback={<FormSkeleton />}>
        <Form searchParams={props.searchParams} />
      </Suspense>
      <p className="text-center text-sm text-zinc-600">
        New to Courtly?{" "}
        <Link href="/register" className="font-medium text-brand underline">Create an account</Link>
      </p>
    </div>
  );
}

async function Form({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const next = (await searchParams).next;
  return <LoginForm next={typeof next === "string" ? next : undefined} />;
}
