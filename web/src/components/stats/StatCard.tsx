type Props = {
  label: string;
  value: string;
  hint?: string;
};

export default function StatCard({ label, value, hint }: Props) {
  return (
    <div className="rounded-xl border border-ink/12 bg-ground/40 px-4 py-4">
      <p className="text-xs uppercase tracking-wider text-ink/45">{label}</p>
      <p className="mt-1 text-3xl font-medium tabular-nums text-accent">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-ink/45">{hint}</p>}
    </div>
  );
}
