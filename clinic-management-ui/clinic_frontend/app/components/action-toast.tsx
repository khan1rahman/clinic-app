"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, X } from "lucide-react";
import styles from "./action-toast.module.css";

type ActionNotice = {
  id: string;
  title: string;
  message: string;
};

const noticeEventName = "clinic-action-notice";

export function notifyAction(title: string, message: string) {
  if (typeof window === "undefined") return;

  window.dispatchEvent(new CustomEvent<ActionNotice>(noticeEventName, {
    detail: {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      title,
      message
    }
  }));
}

export default function ActionToastHost() {
  const [notices, setNotices] = useState<ActionNotice[]>([]);

  useEffect(() => {
    function handleNotice(event: Event) {
      const notice = (event as CustomEvent<ActionNotice>).detail;
      setNotices((current) => [...current, notice].slice(-3));
      window.setTimeout(() => {
        setNotices((current) => current.filter((item) => item.id !== notice.id));
      }, 8000);
    }

    window.addEventListener(noticeEventName, handleNotice);
    return () => window.removeEventListener(noticeEventName, handleNotice);
  }, []);

  return (
    <div className={styles.viewport} aria-live="assertive" aria-atomic="false">
      {notices.map((notice) => (
        <div className={styles.toast} key={notice.id} role="alert">
          <CheckCircle2 className={styles.icon} size={26} aria-hidden="true" />
          <div className={styles.copy}>
            <strong>{notice.title}</strong>
            <span>{notice.message}</span>
          </div>
          <button
            className={styles.dismiss}
            type="button"
            onClick={() => setNotices((current) => current.filter((item) => item.id !== notice.id))}
            aria-label="Dismiss notification"
          >
            <X size={18} />
          </button>
        </div>
      ))}
    </div>
  );
}
