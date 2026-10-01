import { UserButton } from "@clerk/nextjs";

export default function AppHome() {
  return (
    <main className="grid min-h-screen place-items-center">
      <UserButton />
    </main>
  );
}
