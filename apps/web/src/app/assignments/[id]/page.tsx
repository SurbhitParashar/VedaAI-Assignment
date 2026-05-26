"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo } from "react";
import { Download, RefreshCw, Sparkles } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { DifficultyBadge } from "@/components/difficulty-badge";
import { API_URL, type AssignmentDto } from "@/lib/api";
import { useAssignmentStore } from "@/store/assignment-store";

export default function AssignmentOutputPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { assignments, fetchAssignments, connectSocket, activeEvent, regenerate, loading } = useAssignmentStore();

  useEffect(() => {
    connectSocket();
    fetchAssignments();
  }, [connectSocket, fetchAssignments]);

  const assignment = useMemo<AssignmentDto | undefined>(
    () => assignments.find((item) => item._id === id),
    [assignments, id]
  );

  const paper = assignment?.paper;
  const progress = activeEvent?.assignmentId === id ? activeEvent.progress : assignment?.progress ?? 0;
  const status = activeEvent?.assignmentId === id ? activeEvent.status : assignment?.status ?? "loading";
  const isGenerating = Boolean(assignment && !paper && status !== "failed");

  return (
    <AppShell>
      <section className="page">
        <div className="hero-action">
          <div>
            <strong>
              {paper
                ? `${paper.title} is ready for ${paper.subject} Class ${paper.className}`
                : assignment
                  ? `Generating assessment... ${progress}%`
                  : loading
                    ? "Loading assignment..."
                    : "Assignment not found"}
            </strong>
            <div className="hero-meta">
              {assignment?.cacheHit ? "Loaded from Redis cache" : `Status: ${status}`} - Provider: {assignment?.generationProvider ?? "pending"}
            </div>
            {assignment?.errorMessage ? (
              <div className="hero-error">Gemini fallback reason: {assignment.errorMessage}</div>
            ) : null}
          </div>

          <div className="hero-buttons">
            <button className="ghost-btn" type="button" disabled={!paper} onClick={() => regenerate(id)}>
              <RefreshCw size={14} />
              Regenerate
            </button>
            <a className={`ghost-btn ${!paper ? "disabled-link" : ""}`} href={paper ? `${API_URL}/assignments/${id}/pdf` : "#"} aria-disabled={!paper}>
              <Download size={14} />
              Download as PDF
            </a>
          </div>
        </div>

        {!assignment && !loading ? (
          <div className="paper surface-state large">
            <h2>Assignment not found</h2>
            <p className="muted">This assignment may have been deleted or the link is incorrect.</p>
            <Link href="/" className="dark-btn">Back to Assignments</Link>
          </div>
        ) : !paper ? (
          <div className="paper output-loading">
            <Sparkles size={42} color="#888" />
            <h2>{isGenerating ? "Creating structured question paper" : "Loading question paper"}</h2>
            <p className="muted">The worker is generating sections, validating JSON, and storing the result.</p>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>
            <Link href="/" className="ghost-btn">View Assignment List</Link>
          </div>
        ) : (
          <article className="paper">
            <header className="paper-header">
              <h2>{paper.schoolName}</h2>
              <strong>Subject: {paper.subject}</strong>
              <br />
              <strong>Class: {paper.className}</strong>
            </header>

            <div className="paper-meta">
              <strong>Time Allowed: {paper.timeAllowedMinutes} minutes</strong>
              <strong>Maximum Marks: {paper.maximumMarks}</strong>
            </div>

            <p className="paper-note"><strong>All questions are compulsory unless stated otherwise.</strong></p>

            <div className="student-lines">
              <span>Name: _______________________________</span>
              <span>Roll Number: _________________________</span>
              <span>Class/Section: _______________________</span>
            </div>

            {paper.sections.map((section) => (
              <section key={section.id}>
                <h3 className="section-title">{section.title}</h3>
                <p className="section-instruction"><em>{section.instruction}</em></p>
                {section.questions.map((question, index) => (
                  <div className="question" key={question.id}>
                    <strong>{index + 1}.</strong>
                    <span>{question.text}</span>
                    <span className="question-meta">
                      <DifficultyBadge difficulty={question.difficulty} />
                      <strong>[{question.marks} Marks]</strong>
                    </span>
                  </div>
                ))}
              </section>
            ))}

            <p className="paper-end">End of Question Paper</p>

            <h3>Assessment Blueprint</h3>
            <div className="blueprint">
              {paper.blueprint.map((item) => (
                <div className="blueprint-item" key={item.type}>
                  <strong>{item.type}</strong>
                  <div className="muted">{item.count} x {item.marksEach} marks = {item.totalMarks}</div>
                </div>
              ))}
            </div>

            <h3>Answer Key</h3>
            {paper.sections.flatMap((section) => section.questions).map((question, index) => (
              <p className="answer-line" key={question.id}>
                <strong>{index + 1}.</strong> {question.answer}
              </p>
            ))}
          </article>
        )}
      </section>
    </AppShell>
  );
}
