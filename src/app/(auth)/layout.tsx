export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto flex w-full max-w-sm flex-col gap-6 p-6 pt-16">{children}</main>;
}
