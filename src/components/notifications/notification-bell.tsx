"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { Bell, X, CheckCheck, ChevronDown, ChevronUp, FileText, AlertCircle } from "lucide-react"
import { formatDateTime } from "@/lib/utils"

interface NotificationItem {
  id: string
  type: string
  title: string
  message: string
  isRead: boolean
  createdAt: string
  report: {
    id: string
    title: string
    type: string
    priority: string
    content: string
    status: string
    businessUnit: { name: string }
    author: { name: string }
  } | null
}

export default function NotificationBell() {
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Fetch notifications
  async function fetchNotifications() {
    try {
      const res = await fetch("/api/notifications?pageSize=20")
      if (!res.ok) return
      const data = await res.json()
      setNotifications(data.data.items || [])
      setUnreadCount(data.data.unreadCount || 0)
    } catch {
      // silent fail
    }
  }

  // Poll every 60 seconds — but only while the tab is visible. Hidden tabs
  // stop polling (no point refreshing a badge nobody is looking at) and a
  // single refresh runs as soon as the tab becomes visible again. The first
  // fetch is deferred one tick so the setState inside it is not called
  // synchronously from the effect body.
  useEffect(() => {
    const isVisible = () => document.visibilityState === "visible"
    const initial = setTimeout(() => {
      if (isVisible()) void fetchNotifications()
    }, 0)
    const interval = setInterval(() => {
      if (isVisible()) void fetchNotifications()
    }, 60000)
    const onVisibilityChange = () => {
      if (isVisible()) void fetchNotifications()
    }
    document.addEventListener("visibilitychange", onVisibilityChange)
    return () => {
      clearTimeout(initial)
      clearInterval(interval)
      document.removeEventListener("visibilitychange", onVisibilityChange)
    }
  }, [])

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false)
        setExpandedId(null)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  // Mark single as read
  async function markAsRead(id: string) {
    // Optimistic update
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    )
    setUnreadCount((prev) => Math.max(0, prev - 1))

    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationId: id }),
      })
    } catch {
      // revert on failure
      fetchNotifications()
    }
  }

  // Mark all as read
  async function markAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
    setUnreadCount(0)

    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAllRead: true }),
      })
    } catch {
      fetchNotifications()
    }
  }

  const priorityColors: Record<string, string> = {
    LOW: "bg-gray-100 text-gray-600",
    NORMAL: "bg-blue-100 text-blue-600",
    HIGH: "bg-amber-100 text-amber-600",
    CRITICAL: "bg-red-100 text-red-600",
  }

  const statusColors: Record<string, string> = {
    SUBMITTED: "bg-blue-100 text-blue-600",
    UNDER_REVIEW: "bg-amber-100 text-amber-600",
    APPROVED: "bg-emerald-100 text-emerald-600",
    REJECTED: "bg-red-100 text-red-600",
    ACTION_REQUIRED: "bg-red-100 text-red-600",
  }

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell button */}
      <button
        onClick={() => {
          setIsOpen(!isOpen)
          if (!isOpen) fetchNotifications()
        }}
        className="relative p-2 rounded-lg text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
        title="Notifikasi"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] flex items-center justify-center bg-red-500 text-white text-[10px] font-bold rounded-full px-1">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-[420px] max-w-[calc(100vw-2rem)] bg-[var(--card)] rounded-xl border border-[var(--border)] shadow-2xl z-50 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]">
            <div className="flex items-center gap-2">
              <Bell size={16} className="text-[#013434]" />
              <h3 className="text-sm font-semibold text-[var(--foreground)]">Notifikasi</h3>
              {unreadCount > 0 && (
                <span className="text-xs bg-red-500 text-white px-1.5 py-0.5 rounded-full">
                  {unreadCount} baru
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  onClick={markAllRead}
                  className="text-xs text-[var(--muted-foreground)] hover:text-[#013434] flex items-center gap-1 px-2 py-1 rounded hover:bg-[var(--muted)] transition-colors"
                  title="Tandai semua dibaca"
                >
                  <CheckCheck size={14} />
                  Tandai dibaca
                </button>
              )}
              <button
                onClick={() => {
                  setIsOpen(false)
                  setExpandedId(null)
                }}
                className="p-1 rounded hover:bg-[var(--muted)] text-[var(--muted-foreground)]"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* List */}
          <div className="max-h-[480px] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="py-12 text-center">
                <Bell size={32} className="mx-auto text-[var(--muted-foreground)] mb-2 opacity-50" />
                <p className="text-sm text-[var(--muted-foreground)]">Belum ada notifikasi</p>
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`border-b border-[var(--border)] last:border-0 transition-colors ${
                    !notif.isRead ? "bg-[#eadfc7]/20" : ""
                  }`}
                >
                  {/* Notification row */}
                  <div
                    className="px-4 py-3 cursor-pointer hover:bg-[var(--muted)] transition-colors"
                    onClick={() => {
                      if (!notif.isRead) markAsRead(notif.id)
                      setExpandedId(expandedId === notif.id ? null : notif.id)
                    }}
                  >
                    <div className="flex items-start gap-3">
                      {/* Icon */}
                      <div className={`flex-shrink-0 p-2 rounded-lg ${
                        notif.type === "NEW_REPORT" ? "bg-[#013434]/10 text-[#013434]" : "bg-[var(--muted)] text-[var(--muted-foreground)]"
                      }`}>
                        {notif.type === "NEW_REPORT" ? <FileText size={16} /> : <AlertCircle size={16} />}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          {!notif.isRead && (
                            <span className="w-2 h-2 bg-red-500 rounded-full flex-shrink-0" />
                          )}
                          <p className={`text-sm font-medium text-[var(--foreground)] truncate ${
                            !notif.isRead ? "font-semibold" : ""
                          }`}>
                            {notif.title}
                          </p>
                        </div>
                        <p className="text-xs text-[var(--muted-foreground)] mt-0.5 truncate">
                          {notif.message}
                        </p>
                        <p className="text-[10px] text-[var(--muted-foreground)] mt-1">
                          {formatDateTime(new Date(notif.createdAt))}
                        </p>
                      </div>

                      {/* Expand indicator */}
                      {notif.report && (
                        <div className="flex-shrink-0 text-[var(--muted-foreground)]">
                          {expandedId === notif.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Expanded detail */}
                  {expandedId === notif.id && notif.report && (
                    <div className="px-4 pb-4 bg-[var(--muted)]/50">
                      <div className="ml-7 space-y-3 pt-2">
                        {/* Report meta */}
                        <div className="flex flex-wrap gap-2">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${priorityColors[notif.report.priority] || ""}`}>
                            {notif.report.priority}
                          </span>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${statusColors[notif.report.status] || ""}`}>
                            {notif.report.status}
                          </span>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-[var(--muted)] text-[var(--muted-foreground)]">
                            {notif.report.businessUnit?.name || "-"}
                          </span>
                        </div>

                        {/* Author */}
                        <p className="text-xs text-[var(--muted-foreground)]">
                          Dari: <span className="font-medium text-[var(--foreground)]">{notif.report.author?.name || "Unknown"}</span>
                        </p>

                        {/* Content */}
                        <div className="bg-[var(--card)] rounded-lg border border-[var(--border)] p-3">
                          <p className="text-xs font-medium text-[var(--foreground)] mb-1">
                            {notif.report.title}
                          </p>
                          <p className="text-xs text-[var(--muted-foreground)] whitespace-pre-wrap">
                            {notif.report.content}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="px-4 py-2.5 border-t border-[var(--border)] text-center">
              <button
                onClick={() => {
                  setIsOpen(false)
                  router.push("/dashboard/reports")
                }}
                className="text-xs text-[#013434] hover:underline font-medium"
              >
                Lihat semua laporan →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
