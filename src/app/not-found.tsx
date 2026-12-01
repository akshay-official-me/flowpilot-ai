import Link from "next/link";
export default function NotFound() {
  return <main id="main" className="mx-auto grid flex-1 content-center gap-3 px-5 py-20 text-center"><h1 className="font-display text-3xl font-semibold">Page not found</h1><p className="text-muted-foreground">That page does not exist in this demo.</p><p><Link className="text-primary underline" href="/workspace/">Open the workspace</Link> · <Link className="text-primary underline" href="/">Home</Link></p></main>;
}
