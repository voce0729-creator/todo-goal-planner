export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="mx-auto max-w-sm px-4 py-20">
      <div className="card p-8">{children}</div>
    </main>
  );
}
