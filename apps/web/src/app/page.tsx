"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { FileQuestion, Filter, MoreVertical, Plus, Search } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useAssignmentStore } from "@/store/assignment-store";

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function CardMenu({ assignmentId }: { assignmentId: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function closeOnOutsideClick(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [open]);

  return (
    <div ref={ref} className="card-menu" onClick={(event) => event.stopPropagation()}>
      <button className="icon-btn menu-trigger" aria-label="Assignment options" onClick={() => setOpen((value) => !value)}>
        <MoreVertical size={16} />
      </button>
      {open ? (
        <div className="menu-popover">
          <Link href={`/assignments/${assignmentId}`}>View Assignment</Link>
          <button type="button" onClick={() => setOpen(false)}>Delete</button>
        </div>
      ) : null}
    </div>
  );
}

export default function AssignmentListPage() {
  const router = useRouter();
  const { assignments, fetchAssignments, connectSocket, activeEvent, loading } = useAssignmentStore();
  const [query, setQuery] = useState("");

  useEffect(() => {
    connectSocket();
    fetchAssignments();
  }, [connectSocket, fetchAssignments]);

  const filteredAssignments = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return assignments;
    return assignments.filter((assignment) =>
      [assignment.title, assignment.subject, assignment.className, assignment.status]
        .join(" ")
        .toLowerCase()
        .includes(normalized)
    );
  }, [assignments, query]);

  return (
    <AppShell>
      <section className="page">
        {assignments.length === 0 && !loading ? (
          <div className="empty-state">
            <div>
              <div className="empty-illustration" aria-hidden="true">
                <svg width="92" height="92" viewBox="0 0 92 92" fill="none">
                  <rect x="16" y="10" width="42" height="54" rx="7" fill="#ffffff" />
                  <rect x="24" y="22" width="25" height="5" rx="2.5" fill="#1d3557" />
                  <rect x="24" y="34" width="28" height="5" rx="2.5" fill="#d7d7d5" />
                  <rect x="24" y="46" width="22" height="5" rx="2.5" fill="#d7d7d5" />
                  <circle cx="58" cy="58" r="18" fill="#fbfbfa" stroke="#d5d0e8" strokeWidth="6" />
                  <path d="M52 52L64 64M64 52L52 64" stroke="#ef5a52" strokeWidth="6" strokeLinecap="round" />
                  <path d="M72 72L84 84" stroke="#d5d0e8" strokeWidth="8" strokeLinecap="round" />
                </svg>
              </div>
              <h3>No assignments yet</h3>
              <p className="muted empty-copy">
                Create your first assignment to start collecting and grading student submissions.
              </p>
              <Link href="/create" className="dark-btn">
                <Plus size={14} />
                Create Your First Assignment
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="title-row">
              <div className="title-cluster">
                <span className="status-dot" />
                <div>
                  <h2>Assignments</h2>
                  <small className="muted">Manage and create assignments for your classes.</small>
                </div>
              </div>
              {activeEvent ? (
                <small className="muted live-status">
                  {activeEvent.message} - {activeEvent.progress}%
                </small>
              ) : null}
            </div>

            <div className="filterbar">
              <span className="muted filter-label">
                <Filter size={14} />
                Filter By
              </span>
              <label className="search-wrap">
                <Search size={14} />
                <input className="search" placeholder="Search Assignment" value={query} onChange={(event) => setQuery(event.target.value)} />
              </label>
            </div>

            {loading ? (
              <div className="surface-state">Loading assignments...</div>
            ) : filteredAssignments.length === 0 ? (
              <div className="surface-state">No assignments match your search.</div>
            ) : (
              <div className="grid">
                {filteredAssignments.map((assignment) => (
                  <button
                    key={assignment._id}
                    className="assignment-card"
                    type="button"
                    onClick={() => router.push(`/assignments/${assignment._id}`)}
                  >
                    <CardMenu assignmentId={assignment._id} />
                    <div>
                      <p className="card-title">{assignment.title}</p>
                      <small className="muted card-status">
                        <FileQuestion size={13} />
                        {assignment.status} - {assignment.progress ?? 0}%
                      </small>
                    </div>
                    <div className="card-dates">
                      <span><strong>Assigned on:</strong> {formatDate(assignment.createdAt)}</span>
                      <span><strong>Due:</strong> {formatDate(assignment.dueDate)}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}

            <div className="floating-cta">
              <Link className="dark-btn" href="/create">
                <Plus size={14} />
                Create Assignment
              </Link>
            </div>
          </>
        )}
      </section>
    </AppShell>
  );
}
