export const showToast = (message: string, kind: "error" | "info" = "error") =>
  window.dispatchEvent(new CustomEvent("devboard:toast", { detail: { message, kind } }));
