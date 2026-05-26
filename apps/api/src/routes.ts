import { Router } from "express";
import { assignmentInputSchema, generatedPaperSchema } from "@vedaai/shared";
import { AssignmentModel } from "./models.js";
import { enqueueGeneration } from "./queue.js";
import { renderPaperPdf } from "./pdf.js";

export const routes = Router();

routes.get("/health", (_req, res) => {
  res.json({ ok: true, service: "vedaai-api" });
});

routes.get("/assignments", async (_req, res, next) => {
  try {
    const assignments = await AssignmentModel.find().sort({ createdAt: -1 }).lean();
    res.json(assignments);
  } catch (error) {
    next(error);
  }
});

routes.post("/assignments", async (req, res, next) => {
  try {
    const input = assignmentInputSchema.parse(req.body);
    const assignment = await AssignmentModel.create({
      ...input,
      dueDate: new Date(input.dueDate),
      status: "queued",
      progress: 5
    });
    const job = await enqueueGeneration(String(assignment._id));
    assignment.jobId = job.id;
    await assignment.save();
    res.status(201).json(assignment);
  } catch (error) {
    next(error);
  }
});

routes.get("/assignments/:id", async (req, res, next) => {
  try {
    const assignment = await AssignmentModel.findById(req.params.id).lean();
    if (!assignment) {
      res.status(404).json({ message: "Assignment not found" });
      return;
    }
    res.json(assignment);
  } catch (error) {
    next(error);
  }
});

routes.post("/assignments/:id/regenerate", async (req, res, next) => {
  try {
    const assignment = await AssignmentModel.findByIdAndUpdate(req.params.id, {
      status: "queued",
      progress: 5,
      cacheHit: false
    }, { new: true });
    if (!assignment) {
      res.status(404).json({ message: "Assignment not found" });
      return;
    }
    const job = await enqueueGeneration(String(assignment._id), true);
    assignment.jobId = job.id;
    await assignment.save();
    res.json(assignment);
  } catch (error) {
    next(error);
  }
});

routes.get("/assignments/:id/pdf", async (req, res, next) => {
  try {
    const assignment = await AssignmentModel.findById(req.params.id).lean();
    if (!assignment?.paper) {
      res.status(404).json({ message: "Generated paper not found" });
      return;
    }
    const paper = generatedPaperSchema.parse(assignment.paper);
    const pdf = await renderPaperPdf(paper);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${paper.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.pdf"`);
    res.send(pdf);
  } catch (error) {
    next(error);
  }
});
