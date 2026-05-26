"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, CloudUpload, Minus, Plus, Sparkles, Trash2 } from "lucide-react";
import { assignmentInputSchema, type AssignmentInput, type QuestionConfig } from "@vedaai/shared";
import { AppShell } from "@/components/app-shell";
import { useAssignmentStore } from "@/store/assignment-store";

const questionTypes = [
  "Multiple Choice Questions",
  "Short Questions",
  "Diagram/Graph-Based Questions",
  "Numerical Problems",
  "Long Answer Questions",
  "Case Study Questions",
] as const;

const defaultRows: QuestionConfig[] = [
  { type: "Multiple Choice Questions", count: 4, marks: 1 },
  { type: "Short Questions", count: 3, marks: 2 },
  { type: "Diagram/Graph-Based Questions", count: 2, marks: 5 },
  { type: "Numerical Problems", count: 2, marks: 5 },
];

function toDateTime(date: string) {
  return new Date(`${date}T23:59:00`).toISOString();
}

function clampPositive(value: number) {
  if (!Number.isFinite(value)) return 1;
  return Math.max(1, Math.floor(value));
}

export default function CreateAssignmentPage() {
  const router = useRouter();
  const submitAssignment = useAssignmentStore((state) => state.submitAssignment);
  const [title, setTitle] = useState("Quiz on Electricity");
  const [subject, setSubject] = useState("Science");
  const [className, setClassName] = useState("8th");
  const [dueDate, setDueDate] = useState("");
  const [timeAllowedMinutes, setTimeAllowedMinutes] = useState(45);
  const [rows, setRows] = useState<QuestionConfig[]>(defaultRows);
  const [additionalInstructions, setAdditionalInstructions] = useState("");
  const [sourceFileName, setSourceFileName] = useState<string>();
  const [sourceText, setSourceText] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const totals = useMemo(() => ({
    questions: rows.reduce((sum, row) => sum + row.count, 0),
    marks: rows.reduce((sum, row) => sum + row.count * row.marks, 0),
  }), [rows]);

  function updateRow(index: number, patch: Partial<QuestionConfig>) {
    setRows((current) => current.map((row, rowIndex) => (
      rowIndex === index ? { ...row, ...patch } : row
    )));
  }

  function removeRow(index: number) {
    setRows((current) => current.length === 1 ? current : current.filter((_, rowIndex) => rowIndex !== index));
  }

  async function handleSubmit() {
    setError("");
    if (!dueDate) {
      setError("Due date is required.");
      return;
    }

    const payload: AssignmentInput = {
      title,
      subject,
      className,
      dueDate: toDateTime(dueDate),
      timeAllowedMinutes: clampPositive(timeAllowedMinutes),
      board: "CBSE",
      schoolName: "Delhi Public School, Sector-4, Bokaro",
      questionConfigs: rows.map((row) => ({
        ...row,
        count: clampPositive(row.count),
        marks: clampPositive(row.marks),
      })),
      additionalInstructions,
      sourceText,
      sourceFileName,
    };

    const parsed = assignmentInputSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check the form.");
      return;
    }

    setSubmitting(true);
    try {
      const assignment = await submitAssignment(parsed.data);
      router.push(`/assignments/${assignment._id}`);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to create assignment.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell>
      <section className="page">
        <div className="form-page-head">
          <div className="title-row">
            <div className="title-cluster">
              <span className="status-dot" />
              <div>
                <h2>Create Assignment</h2>
                <small className="muted">Set up an AI assessment for your students.</small>
              </div>
            </div>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: "64%" }} />
          </div>
        </div>

        <div className="form-card">
          <div className="form-section-title">
            <h3>Assignment Details</h3>
            <small className="muted">Basic information about your assignment</small>
          </div>

          <label className="dropzone">
            <input
              type="file"
              accept=".pdf,.txt"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                setSourceFileName(file.name);
                setSourceText(file.type === "text/plain" ? (await file.text()).slice(0, 12000) : "");
              }}
            />
            <span>
              <CloudUpload size={22} />
              <strong>Choose a file or drag and drop it here</strong>
              <small>PDF or TXT up to 10MB - {sourceFileName ?? "no file selected"}</small>
            </span>
          </label>

          <div className="form-grid two">
            <label className="field">
              <small>Assignment Title</small>
              <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Quiz on Electricity" />
            </label>
            <label className="field">
              <small>Subject</small>
              <input value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="e.g. Science" />
            </label>
          </div>

          <div className="form-grid three">
            <label className="field">
              <small>Class</small>
              <input value={className} onChange={(event) => setClassName(event.target.value)} placeholder="e.g. 8th" />
            </label>
            <label className="field">
              <small>Due Date</small>
              <span className="date-field">
                <input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
                <CalendarDays size={14} />
              </span>
            </label>
            <label className="field">
              <small>Time Allowed (min)</small>
              <input type="number" min={5} value={timeAllowedMinutes} onChange={(event) => setTimeAllowedMinutes(Number(event.target.value))} />
            </label>
          </div>

          <div className="question-table-head">
            <span>Question Type</span>
            <span />
            <span>No. of Questions</span>
            <span>Marks</span>
          </div>

          {rows.map((row, index) => (
            <div className="question-row" key={`${row.type}-${index}`}>
              <select value={row.type} onChange={(event) => updateRow(index, { type: event.target.value as QuestionConfig["type"] })}>
                {questionTypes.map((type) => <option key={type}>{type}</option>)}
              </select>
              <button className="icon-btn" type="button" aria-label="Remove question type" disabled={rows.length === 1} onClick={() => removeRow(index)}>
                <Trash2 size={14} />
              </button>
              <span className="stepper">
                <button type="button" onClick={() => updateRow(index, { count: Math.max(1, row.count - 1) })}><Minus size={12} /></button>
                <input className="small-input" type="number" min={1} value={row.count} onChange={(event) => updateRow(index, { count: clampPositive(Number(event.target.value)) })} />
                <button type="button" onClick={() => updateRow(index, { count: row.count + 1 })}><Plus size={12} /></button>
              </span>
              <span className="stepper">
                <button type="button" onClick={() => updateRow(index, { marks: Math.max(1, row.marks - 1) })}><Minus size={12} /></button>
                <input className="small-input" type="number" min={1} value={row.marks} onChange={(event) => updateRow(index, { marks: clampPositive(Number(event.target.value)) })} />
                <button type="button" onClick={() => updateRow(index, { marks: row.marks + 1 })}><Plus size={12} /></button>
              </span>
            </div>
          ))}

          <div className="form-actions-inline">
            <button className="dark-btn" type="button" onClick={() => setRows((current) => [...current, { type: "Long Answer Questions", count: 1, marks: 5 }])}>
              <Plus size={14} />
              Add Question Type
            </button>
            <div className="totals">
              <div>Total Questions: {totals.questions}</div>
              <div>Total Marks: {totals.marks}</div>
            </div>
          </div>

          <label className="field">
            <small>Additional Information <span className="muted">(For better output)</span></small>
            <textarea value={additionalInstructions} onChange={(event) => setAdditionalInstructions(event.target.value)} placeholder="e.g. Use NCERT language, include real-life examples, and keep difficulty balanced." />
          </label>

          {error ? <p className="form-error">{error}</p> : null}
        </div>

        <div className="form-footer">
          <button className="ghost-btn" type="button" onClick={() => router.push("/")}>Previous</button>
          <button className="dark-btn" type="button" disabled={submitting} onClick={handleSubmit}>
            <Sparkles size={14} />
            {submitting ? "Generating..." : "Next"}
          </button>
        </div>
      </section>
    </AppShell>
  );
}
