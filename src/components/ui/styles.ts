/** Shared by the newer screens; older ones still spell these out. */
const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500";

const button = `inline-flex h-11 items-center justify-center gap-2 rounded-lg px-5 text-[13px] font-extrabold transition disabled:cursor-not-allowed disabled:opacity-50 ${focus}`;

export const primaryButton = `${button} bg-brand-800 text-white hover:bg-brand-700`;
export const secondaryButton = `${button} border border-brand-950/15 bg-white text-brand-900 hover:border-brand-500`;
export const textInput =
  "h-11 w-full rounded-lg border border-brand-950/15 bg-white px-3.5 text-sm font-semibold text-brand-950 placeholder:font-medium placeholder:text-brand-950/40 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10";
export const fieldLabel = "mb-1.5 block text-xs font-extrabold text-brand-900";
