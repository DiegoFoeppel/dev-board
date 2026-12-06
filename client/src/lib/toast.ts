import { toast } from "sonner";

export const showToast = (message: string, kind: "error" | "info" = "error") =>
  kind === "error" ? toast.error(message) : toast(message);
