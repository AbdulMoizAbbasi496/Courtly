import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormSkeleton } from "@/components/skeletons";
import { RegisterForm } from "../_components/auth-forms";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default function RegisterPage(props: PageProps<"/register">) {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-xl font-semibold">Create an account</h1>
      <Suspense fallback={<FormSkeleton />}>
        <Form searchParams={props.searchParams} />
      </Suspense>
      <p className="text-center text-sm text-zinc-600">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-brand underline">Log in</Link>
      </p>
    </div>
  );
}

async function Form({ searchParams }: Pick<PageProps<"/register">, "searchParams">) {
  const next = (await searchParams).next;
  return <RegisterForm next={typeof next === "string" ? next : undefined} />;
}
