import { useEffect } from "react";

function ConfirmDialog({
  open,
  icon = "👋",
  title,
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  danger = false,
  onConfirm,
  onCancel,
}) {
  // Close with the Escape key
  useEffect(() => {
    if (!open) return;
    function onKey(e) {
      if (e.key === "Escape") onCancel();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="dialog-backdrop" onClick={onCancel}>
      <div className="dialog" onClick={(e) => e.stopPropagation()}>
        <div className="dialog-icon">{icon}</div>
        <h3 className="dialog-title">{title}</h3>
        <p className="dialog-text">{message}</p>

        <div className="dialog-actions">
          <button className="dialog-stay" onClick={onCancel}>
            {cancelText}
          </button>
          <button
            className={danger ? "dialog-confirm dialog-danger" : "dialog-confirm"}
            onClick={onConfirm}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmDialog;