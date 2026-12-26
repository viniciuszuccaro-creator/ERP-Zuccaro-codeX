import React from 'react';

/**
 * @param {{
 *   icon: import('lucide-react').LucideIcon,
 *   titulo: string,
 *   badge?: string | number | null,
 *   onClick: React.MouseEventHandler<HTMLButtonElement>,
 *   rotulo?: string,
 *   action?: string,
 *   disabled?: boolean
 * }} props
 */
export default function AtalhoCompacto360({
  icon: Icone, titulo, badge, onClick, rotulo, action, disabled = false,
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      title={rotulo}
      data-action={action}
      className="inline-flex items-center gap-1.5 rounded-md border border-sky-100 bg-white px-2.5 py-1.5 text-xs font-medium text-sky-950 hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Icone className="h-4 w-4 shrink-0 text-sky-700" aria-hidden="true" />
      <span>{titulo}</span>
      {badge != null && (
        <span className="rounded-full bg-sky-100 px-1.5 text-[10px] font-semibold text-sky-800">{badge}</span>
      )}
    </button>
  );
}
