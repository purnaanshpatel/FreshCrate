import Link from "next/link";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <section className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
      <p className="eyebrow">404</p>
      <h1 className="mt-2 text-4xl font-extrabold">This crate is not in the mandi</h1>
      <p className="mt-4 text-lg text-leaf-700">The page you asked for does not exist. It may have moved, or the link has a typing mistake.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn btn-primary !px-6">
          Go to the home page
        </Link>
        <Link href="/mandi" className="btn btn-secondary !px-6">
          Try the mandi
        </Link>
      </div>
    </section>
  );
}
