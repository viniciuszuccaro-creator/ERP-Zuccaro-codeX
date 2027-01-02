import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva } from "class-variance-authority";

import { cn } from "@/lib/utils"
import { base44 } from "@/api/base44Client";
import { HTTP_CONTEXT_CHANGED } from "@/api/erpHttpSession";
import { toast } from "sonner";
import usePermissions from "@/components/lib/usePermissions";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { buildSensitiveGuardRequest, getSensitiveGuardState, isSensitiveGuardAllowed } from "@/components/lib/sensitiveActionGuardPolicy";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow hover:bg-primary/90",
        destructive:
          "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90",
        outline:
          "border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground",
        secondary:
          "bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-md px-8",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

/**
 * @typedef {React.ButtonHTMLAttributes<HTMLButtonElement> & {
 *   asChild?: boolean,
 *   variant?: 'default'|'destructive'|'outline'|'secondary'|'ghost'|'link'|null,
 *   size?: 'default'|'sm'|'lg'|'icon'|null,
 *   'data-permission'?: string,
 *   'data-sensitive'?: boolean|string,
 *   'data-toast-success'?: boolean|string,
 *   'data-success-message'?: string
 * }} ButtonProps
 */

/** @type {React.ForwardRefExoticComponent<ButtonProps & React.RefAttributes<HTMLButtonElement>>} */
const Button = React.forwardRef(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : "button";
  const pendingClick = React.useRef(false);
  const { hasPermissionKey, isLoading } = usePermissions();
  const perm = props?.['data-permission'];
  let isAllowed = true;
  if (perm) {
    try { isAllowed = !isLoading && hasPermissionKey(perm) === true; } catch { isAllowed = false; }
  }
  const passProps = {
    ...props,
    __perm: perm,
    __sensitive: props?.['data-sensitive'],
    __toastSuccess: props?.['data-toast-success'],
    __successMessage: props?.['data-success-message'],
  };
  if ('data-permission' in passProps) delete passProps['data-permission'];
  if ('data-sensitive' in passProps) delete passProps['data-sensitive'];
  if ('data-toast-success' in passProps) delete passProps['data-toast-success'];
  if ('data-success-message' in passProps) delete passProps['data-success-message'];

  if (perm && !isAllowed) {
    const permissionStatus = isLoading ? "Verificando permissão" : "Acesso negado";
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              className={cn(buttonVariants({ variant: "outline", size }), "pointer-events-none opacity-50 cursor-not-allowed")}
              aria-disabled="true"
              aria-busy={isLoading || undefined}
              type="button"
            >
              {permissionStatus}
            </button>
          </TooltipTrigger>
          <TooltipContent>{permissionStatus}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <Comp
      className={cn(buttonVariants({ variant, size, className }))}
      ref={ref}
      {...withUIAudit(passProps, pendingClick)}
    />
  );
})
Button.displayName = "Button"

import { uiAuditWrap } from "@/components/lib/uiAudit";

// HOC to wrap onClick with audit (non-invasive)
function withUIAudit(props, pendingClick = { current: false }) {
  // Política híbrida: só bloquear ações sensíveis (data-sensitive ou perm); demais apenas auditar
  const isSensitive = !!(props?.__sensitive || props?.__perm);

  // Reuso de cache/dedupe global do entityGuard (se existir)
  const GUARD_TTL_MS = 120_000;
  const wrapIfDenied = (onClick) => async (e) => {
    if (isSensitive) {
      // O navegador aplica a ação padrão sem aguardar a consulta de acesso.
      e?.preventDefault?.();
      if (pendingClick.current) return;
      const { cache: __guardCache, inflight: __guardInflight } = getSensitiveGuardState(undefined, HTTP_CONTEXT_CHANGED);
      const request = buildSensitiveGuardRequest({
        permission: props?.__perm,
        actionName: props?.['data-action'],
        path: typeof window !== 'undefined' ? window.location.pathname : '',
        storage: typeof window !== 'undefined' ? window.localStorage : null,
        groupId: props?.__groupId || props?.['data-group-id'] || null,
        empresaId: props?.__empresaId || props?.['data-empresa-id'] || null,
        scopeType: props?.__scopeType || props?.['data-scope-type'] || null,
      });
      let allowed = false;

      if (request.valid) {
        const cached = __guardCache.get(request.key);
        if (cached && Date.now() - cached.ts < GUARD_TTL_MS) {
          allowed = cached.allowed === true;
        } else {
          let pending = __guardInflight.get(request.key);
          if (!pending) {
            pending = base44.functions.invoke('entityGuard', request.payload)
              .then((response) => isSensitiveGuardAllowed(response))
              .catch(() => false);
            __guardInflight.set(request.key, pending);
          }
          pendingClick.current = true;
          let approved;
          try {
            approved = await pending;
          } finally {
            pendingClick.current = false;
          }
          const sameContext = getSensitiveGuardState(undefined, HTTP_CONTEXT_CHANGED).cache === __guardCache;
          allowed = sameContext && approved;
          if (__guardInflight.get(request.key) === pending) {
            __guardInflight.delete(request.key);
            if (sameContext) {
              __guardCache.set(request.key, { allowed, ts: Date.now() });
            }
          }
        }
      }

      if (!allowed) {
        e?.stopPropagation?.();
        toast.error(request.valid ? 'Permissão negada ou indisponível' : 'Selecione Grupo e Empresa');
        return;
      }
    }
    return onClick?.(e);
  };

  const p = { ...props };
  if (typeof p.onClick === 'function' && !p.__wrapped_audit) {
    const toastSuccess = p.__toastSuccess === true || p.__toastSuccess === 'true';
    const meta = { kind: 'button', toastSuccess, successMessage: p.__successMessage };
    p.onClick = wrapIfDenied(uiAuditWrap(p['data-action'] || 'Button.onClick', p.onClick, meta));
    p.__wrapped_audit = true;
  }
  // Remover flags internas/atributos não-dom
  delete p.__wrapped_audit;
  if ('__perm' in p) delete p.__perm;
  if ('__sensitive' in p) delete p.__sensitive;
  if ('__toastSuccess' in p) delete p.__toastSuccess;
  if ('__successMessage' in p) delete p.__successMessage;
  delete p.__groupId;
  delete p.__empresaId;
  delete p.__scopeType;
  return p;
}

export { Button, buttonVariants }
