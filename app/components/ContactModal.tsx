"use client";

import { useState } from "react";
import Dialog from "./Dialog";
import { submitContactForm } from "../../lib/supabase-data";

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const EMPTY_FORM = { email: "", subject: "", message: "" };

const fieldClass =
  "w-full border-b-2 border-rule bg-well px-3 py-2.5 text-sm text-bone placeholder:text-steel/70 transition-colors focus:border-bone focus:outline-none";

export default function ContactModal({ isOpen, onClose }: ContactModalProps) {
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle"
  );

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus("sending");

    try {
      const result = await submitContactForm(formData);
      if (!result.success) {
        setStatus("error");
        return;
      }
      setStatus("sent");
      setTimeout(() => {
        onClose();
        setFormData(EMPTY_FORM);
        setStatus("idle");
      }, 1500);
    } catch (error) {
      console.error("Error submitting contact form:", error);
      setStatus("error");
    }
  };

  const update =
    (field: keyof typeof EMPTY_FORM) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setFormData((prev) => ({ ...prev, [field]: e.target.value }));

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Contact"
      description={<p>Found a bug or have an idea? Send a message.</p>}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="contact-email" className="mb-1.5 block text-xs font-semibold text-steel">
            Your email
          </label>
          <input
            id="contact-email"
            type="email"
            autoComplete="email"
            value={formData.email}
            onChange={update("email")}
            required
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="contact-subject" className="mb-1.5 block text-xs font-semibold text-steel">
            Subject
          </label>
          <input
            id="contact-subject"
            type="text"
            value={formData.subject}
            onChange={update("subject")}
            required
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="contact-message" className="mb-1.5 block text-xs font-semibold text-steel">
            Message
          </label>
          <textarea
            id="contact-message"
            value={formData.message}
            onChange={update("message")}
            required
            rows={6}
            className={`${fieldClass} resize-none`}
          />
        </div>

        {status === "error" && (
          <p role="alert" className="text-sm text-brand">
            Your message didn&rsquo;t send. Check your connection and try again.
          </p>
        )}

        <button
          type="submit"
          disabled={status === "sending" || status === "sent"}
          className="notched h-11 w-full cursor-pointer bg-brand text-sm font-semibold text-ink transition-colors hover:bg-[#ff6b77] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {status === "sending"
            ? "Sending…"
            : status === "sent"
              ? "Message sent"
              : "Send message"}
        </button>
      </form>
    </Dialog>
  );
}
