import { Logo } from "@/components/brand/logo";

export default function Home() {
  return (
    <main className="grid min-h-screen place-items-center">
      <div className="hud-frame bg-card p-10">
        <Logo size={64} />
      </div>
    </main>
  );
}
