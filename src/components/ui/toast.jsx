import * as React from "react";
import { X } from "lucide-react";

export const ToastProvider = ({ children }) => {
  return <>{children}</>;
};

export const ToastViewport = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={`fixed top-0 right-0 z-[9999999999] flex max-h-screen w-full flex-col-reverse p-4 sm:bottom-0 sm:right-0 sm:top-auto sm:flex-col md:max-w-[420px] ${className || ''}`}
    {...props}
  />
));
ToastViewport.displayName = "ToastViewport";

export const Toast = React.forwardRef(({ className, variant, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={`group pointer-events-auto relative flex w-full items-center justify-between space-x-4 overflow-hidden rounded-md border p-6 pr-8 shadow-lg transition-all ${
        variant === "destructive"
          ? "border-red-500 bg-red-500 text-white"
          : "border bg-white text-slate-950"
      } ${className || ''}`}
      {...props}
    />
  );
});
Toast.displayName = "Toast";

export const ToastAction = React.forwardRef(({ className, ...props }, ref) => (
  <button
    ref={ref}
    className={`inline-flex h-8 shrink-0 items-center justify-center rounded-md border bg-transparent px-3 text-sm font-medium transition-colors hover:bg-slate-100 focus:outline-none focus:ring-2 ${className || ''}`}
    {...props}
  />
));
ToastAction.displayName = "ToastAction";

export const ToastClose = React.forwardRef(({ className, ...props }, ref) => (
  <button
    ref={ref}
    type="button"
    aria-label="Fechar notificação"
    className={`absolute right-2 top-2 rounded-md p-1 text-slate-950/50 transition-opacity hover:text-slate-950 focus:opacity-100 focus:outline-none focus:ring-2 ${className || ''}`}
    {...props}
  >
    <X className="h-4 w-4" aria-hidden />
  </button>
));
ToastClose.displayName = "ToastClose";

export const ToastTitle = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={`text-sm font-semibold ${className || ''}`}
    {...props}
  />
));
ToastTitle.displayName = "ToastTitle";

export const ToastDescription = React.forwardRef(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={`text-sm opacity-90 ${className || ''}`}
    {...props}
  />
));
ToastDescription.displayName = "ToastDescription";