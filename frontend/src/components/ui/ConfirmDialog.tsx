import { useState } from 'react';
import { Trash2 } from 'lucide-react';

type DialogState = {
  title: string;
  message: string;
  onConfirm: () => void;
} | null;

// Manages the dialog state. Use this in a parent component.
export function useConfirmDialog() {
  const [dialog, setDialog] = useState<DialogState>(null);

  function openDialog(title: string, message: string, onConfirm: () => void) {
    setDialog({ title, message, onConfirm });
  }

  function closeDialog() {
    setDialog(null);
  }

  return { dialog, openDialog, closeDialog };
}

// Renders a confirmation dialog. Returns null when there is no active dialog.
export function ConfirmDialog({ dialog, onClose }: { dialog: DialogState; onClose: () => void }) {
  if (!dialog) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 w-full max-w-sm mx-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-10 rounded-full bg-red-500/15 flex items-center justify-center mb-4">
          <Trash2 size={18} className="text-red-400" />
        </div>
        <h3 className="text-white font-semibold text-base mb-1">{dialog.title}</h3>
        <p className="text-zinc-400 text-sm mb-5">{dialog.message}</p>
        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-medium transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => { dialog.onConfirm(); onClose(); }}
            className="flex-1 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-white text-sm font-semibold transition-colors"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
