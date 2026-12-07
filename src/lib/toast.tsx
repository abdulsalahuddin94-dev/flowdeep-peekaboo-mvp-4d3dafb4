/**
 * DS02 toast — two-line alert card (Title + message) with a leading Iconsax
 * icon, rendered as a sonner custom toast so the layout is fully controlled.
 * Drop-in replacement for `import { toast } from "sonner"`.
 */
import { toast as sonnerToast, type ExternalToast } from "sonner";
import { InfoCircle, Warning2, CloseCircle } from "iconsax-react";
import { Check, X } from "@/lib/icons";
import type { ReactNode } from "react";

type Kind = "info" | "success" | "warning" | "error";

type ToastIconProps = { size?: number; color?: string; className?: string };

/**
 * One prop shape for every toast mark. Success uses the plain tick: a check is
 * never drawn inside a circle in this system.
 */
const InfoIcon = (p: ToastIconProps) => <InfoCircle variant="Outline" {...p} />;
const SuccessIcon = (p: ToastIconProps) => <Check {...p} />;
const WarningIcon = (p: ToastIconProps) => <Warning2 variant="Outline" {...p} />;
const ErrorIcon = (p: ToastIconProps) => <CloseCircle variant="Outline" {...p} />;

const KINDS: Record<Kind, { label: string; Icon: (p: ToastIconProps) => ReactNode; bg: string; border: string; title: string; subtitle: string }> = {
  info:    { label: "Information", Icon: InfoIcon,    bg: "var(--toast-info-bg)",    border: "var(--toast-info-border)",    title: "var(--toast-info-title)",    subtitle: "var(--toast-info-subtitle)" },
  success: { label: "Success",     Icon: SuccessIcon, bg: "var(--toast-success-bg)", border: "var(--toast-success-border)", title: "var(--toast-success-title)",    subtitle: "var(--toast-success-subtitle)" },
  warning: { label: "Warning",     Icon: WarningIcon, bg: "var(--toast-warning-bg)", border: "var(--toast-warning-border)", title: "var(--toast-warning-title)",    subtitle: "var(--toast-warning-subtitle)" },
  error:   { label: "Error",       Icon: ErrorIcon,   bg: "var(--toast-error-bg)",   border: "var(--toast-error-border)",   title: "var(--toast-error-title)",    subtitle: "var(--toast-error-subtitle)" },
};

type Opts = ExternalToast & { title?: ReactNode };

function ToastCard({ kind, title, message, onClose }: { kind: Kind; title: ReactNode; message: ReactNode; onClose: () => void }) {
  const c = KINDS[kind];
  const { Icon } = c;
  return (
    <div
      className="flex w-full items-center gap-3 rounded-lg border px-6 py-2"
      style={{ background: c.bg, borderColor: c.border, color: "var(--toast-fg)" }}
    >
      <Icon size={24} color={c.title} className="shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="text-[15px] font-semibold leading-tight" style={{ color: c.title }}>{title}</div>
        <div className="mt-0.5 text-sm leading-snug" style={{ color: c.subtitle }}>{message}</div>
      </div>
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="shrink-0 opacity-75 transition-opacity hover:opacity-100"
      >
        <X className="h-[18px] w-[18px]" />
      </button>
    </div>
  );
}

function show(kind: Kind, message: ReactNode, opts?: Opts) {
  const { title, ...rest } = opts ?? {};
  return sonnerToast.custom(
    (id) => (
      <ToastCard
        kind={kind}
        title={title ?? KINDS[kind].label}
        message={message}
        onClose={() => sonnerToast.dismiss(id)}
      />
    ),
    { unstyled: true, classNames: { toast: "w-full" }, ...rest },
  );
}

/**
 * DS02 message pattern for entity outcomes:
 *   `<Entity> <action> successfully !`
 * e.g. done("Cost Category", "activated") -> "Cost Category activated successfully !"
 */
export type DoneAction =
  | "created" | "updated" | "deleted" | "activated" | "deactivated"
  | "added" | "removed" | "saved" | "submitted" | "sent" | "approved" | "rejected" | "cancelled";

export const doneMessage = (entity: string, action: DoneAction | string) =>
  `${entity} ${action} successfully !`;

export const toast = Object.assign(
  (message: ReactNode, opts?: Opts) => show("info", message, opts),
  {
    info: (m: ReactNode, o?: Opts) => show("info", m, o),
    success: (m: ReactNode, o?: Opts) => show("success", m, o),
    warning: (m: ReactNode, o?: Opts) => show("warning", m, o),
    error: (m: ReactNode, o?: Opts) => show("error", m, o),
    message: (m: ReactNode, o?: Opts) => show("info", m, o),
    done: (entity: string, action: DoneAction | string, o?: Opts) =>
      show("success", doneMessage(entity, action), o),
    custom: sonnerToast.custom,
    loading: sonnerToast.loading,
    promise: sonnerToast.promise,
    dismiss: sonnerToast.dismiss,
  },
);
