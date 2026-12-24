import { ENVIRONMENTS, type EnvironmentKey } from "@/lib/environments";

export function EnvironmentHome({ env, greeting, children }: { env: EnvironmentKey; greeting?: string; children?: React.ReactNode }) {
  const e = ENVIRONMENTS[env];
  return (
    <div className="flex flex-col gap-4">
      <header><h1 className="text-3xl font-bold">{greeting ?? e.name}</h1><p>{e.tagline}</p></header>
      {children}
      <section className="solid p-5">
        <h2 className="font-semibold">Still to be built</h2>
        <ul className="mt-2 list-disc pl-5 text-sm leading-7">{e.planned.map((p) => <li key={p}>{p}</li>)}</ul>
      </section>
    </div>
  );
}
