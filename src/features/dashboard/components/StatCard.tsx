type StatCardProps = {
  label: string;
  value: string;
  change: string;
};

export function StatCard({ label, value, change }: StatCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-md shadow-slate-900/[0.04] sm:p-5">
      <div className="mb-2 h-0.5 w-6 rounded-full bg-[#EB7700] sm:mb-4 sm:w-9" aria-hidden="true" />
      <p className="text-[11px] leading-tight text-slate-500 sm:text-sm">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight text-[#002679] sm:mt-2 sm:text-3xl">{value}</p>
      <p className="mt-2 hidden text-xs text-slate-500 sm:block">{change}</p>
    </div>
  );
}
