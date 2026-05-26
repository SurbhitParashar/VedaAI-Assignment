import { GoogleGenerativeAI } from "@google/generative-ai";
import { nanoid } from "nanoid";
import { generatedPaperSchema, questionTypeSchema, type AssignmentInput, type GeneratedPaper, type QuestionConfig } from "@vedaai/shared";
import { env } from "./config.js";
import { buildPrompt } from "./prompt.js";

const GEMINI_FALLBACK_MODELS = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-flash-latest"];

function extractJson(text: string) {
  const trimmed = text.trim().replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```$/i, "");
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start === -1 || end === -1) {
    throw new Error("AI response did not contain JSON");
  }
  return JSON.parse(trimmed.slice(start, end + 1));
}

function sectionName(index: number) {
  return `Section ${String.fromCharCode(65 + index)}`;
}

function topicFrom(input: AssignmentInput) {
  const combined = `${input.title} ${input.subject} ${input.additionalInstructions} ${input.sourceText}`.toLowerCase();
  if (combined.includes("electric")) return "electricity";
  if (combined.includes("photosynthesis")) return "photosynthesis";
  if (combined.includes("grammar")) return "grammar";
  if (combined.includes("algebra")) return "algebra";
  if (combined.includes("fraction")) return "fractions";
  return input.subject.toLowerCase();
}

function questionBank(topic: string, subject: string) {
  if (topic === "electricity") {
    return {
      concepts: ["electric current", "electric circuit", "conductors and insulators", "heating effect of current", "electroplating", "chemical effects of current", "short circuit", "electric switch"],
      mcq: [
        {
          text: "Which material is most suitable for completing an electric circuit: rubber, plastic, copper, or dry wood?",
          answer: "Copper, because it is a good conductor of electricity."
        },
        {
          text: "What happens to a bulb in a simple circuit when the switch is opened?",
          answer: "The bulb goes off because the circuit becomes incomplete and current stops flowing."
        },
        {
          text: "Which effect of electric current is used in an electric iron?",
          answer: "The heating effect of electric current."
        },
        {
          text: "During electroplating, the object to be coated is connected to which terminal of the battery?",
          answer: "The object is usually connected to the negative terminal so metal ions deposit on it."
        }
      ],
      short: [
        {
          text: "Define an electric circuit and explain why a closed path is necessary for current to flow.",
          answer: "An electric circuit is a complete path through which current flows. A closed path is needed because charges can move continuously only when there is no break in the circuit."
        },
        {
          text: "Why are copper and aluminium commonly used for making electric wires?",
          answer: "They are good conductors, allow current to pass easily, are ductile, and are practical for wiring."
        },
        {
          text: "State two safety precautions that should be followed while using electrical appliances.",
          answer: "Do not touch appliances with wet hands, avoid overloaded sockets, use insulated wires, and switch off supply before repairs."
        },
        {
          text: "Explain the difference between conductors and insulators with one example of each.",
          answer: "Conductors allow current to pass, such as copper. Insulators resist current, such as rubber or plastic."
        }
      ],
      diagram: [
        {
          text: "Draw a labelled simple electric circuit containing a cell, switch, connecting wires, and bulb. Mark the direction of current.",
          answer: "The diagram should show a closed loop with all components labelled and conventional current from positive to negative terminal."
        },
        {
          text: "Study a circuit with two bulbs connected in series. Predict what happens if one bulb is removed and justify your answer.",
          answer: "Both bulbs go off because removing one bulb breaks the single path of current in a series circuit."
        }
      ],
      numerical: [
        {
          text: "A bulb is rated 6 V and draws a current of 0.5 A. Calculate its resistance using Ohm's law.",
          answer: "R = V/I = 6/0.5 = 12 ohms."
        },
        {
          text: "An appliance uses 2 A current for 10 minutes. Calculate the charge that flows through it.",
          answer: "Q = I x t = 2 x 600 = 1200 coulombs."
        }
      ],
      long: [
        {
          text: "Explain electroplating with an example. Why is it useful in daily life?",
          answer: "Electroplating deposits a thin layer of one metal on another using electric current through an electrolyte. It improves appearance, prevents corrosion, and can reduce cost, such as chromium plating on taps or silver plating on ornaments."
        },
        {
          text: "Describe the heating and chemical effects of electric current with suitable examples.",
          answer: "The heating effect produces heat when current passes through resistance, used in heaters and irons. The chemical effect causes chemical change in conducting liquids, used in electroplating and extraction/refining processes."
        }
      ],
      caseStudy: [
        {
          text: "A student connects a bulb, cell, and switch using plastic strips instead of metal wires. The bulb does not glow. Identify the mistake and explain the correct setup.",
          answer: "Plastic is an insulator, so current cannot flow. The student should use conducting wires such as copper and make a closed circuit."
        }
      ]
    };
  }

  return {
    concepts: [`key ideas in ${subject}`, "definitions", "applications", "examples", "reasoning"],
    mcq: [
      { text: `Which option best represents an important concept from ${subject}? Justify your choice briefly.`, answer: `The correct option should identify the central ${subject} concept and support it with a reason.` },
      { text: `Choose the statement that is most accurate for the topic and explain why the other options may be incorrect.`, answer: "The answer should select the accurate statement and eliminate incorrect alternatives with reasoning." }
    ],
    short: [
      { text: `Define one important term from ${subject} and explain it with an example.`, answer: "A good answer gives a correct definition and a relevant example." },
      { text: `Explain how the main concept in this chapter is used in everyday life.`, answer: "The answer should connect the concept to a practical, age-appropriate example." }
    ],
    diagram: [
      { text: `Draw or describe a labelled representation related to ${subject} and explain any two labels.`, answer: "The response should include correct labels and short explanations." }
    ],
    numerical: [
      { text: `Solve a numerical problem from ${subject} using the correct formula and show all steps.`, answer: "The answer should state the formula, substitute values, calculate correctly, and include units where needed." }
    ],
    long: [
      { text: `Write a detailed answer explaining the main idea of this chapter, including examples and applications.`, answer: "The answer should cover concept explanation, examples, applications, and a clear conclusion." }
    ],
    caseStudy: [
      { text: `Read a real-life situation related to ${subject}, identify the concept involved, and explain the solution.`, answer: "The answer should identify the concept, apply it correctly, and justify the conclusion." }
    ]
  };
}

function bucketForType(type: QuestionConfig["type"]) {
  if (type === "Multiple Choice Questions") return "mcq";
  if (type === "Diagram/Graph-Based Questions") return "diagram";
  if (type === "Numerical Problems") return "numerical";
  if (type === "Long Answer Questions") return "long";
  if (type === "Case Study Questions") return "caseStudy";
  return "short";
}

function expandAnswer(baseAnswer: string, questionText: string, config: QuestionConfig, concept: string) {
  if (config.type === "Numerical Problems") {
    if (config.marks <= 2) return baseAnswer;
    return `${baseAnswer} The solution should clearly mention the formula used, substitute the given values, show each calculation step, and write the final answer with the correct unit. Award marks for formula selection, substitution, arithmetic accuracy, and final unit.`;
  }

  if (config.marks >= 5 || config.type === "Long Answer Questions" || config.type === "Case Study Questions") {
    return [
      baseAnswer,
      `A complete answer should begin by identifying the core idea of ${concept} and explaining it in the context of the question: "${questionText}".`,
      "The student should then develop the explanation step by step, showing cause and effect instead of only writing a definition.",
      "For example, in an electricity answer, they should connect the concept to current flow, circuit completion, safety, heating effect, or electroplating wherever relevant.",
      "The answer should end with a clear conclusion that directly addresses the question and uses correct scientific terms.",
      "Give full credit when the explanation is accurate, includes a suitable example/application, and is written in a logical sequence."
    ].join(" ");
  }

  if (config.marks >= 3) {
    return `${baseAnswer} The response should include the definition or principle, one supporting reason, and one relevant example or application. Award marks for concept accuracy, explanation, and clarity.`;
  }

  return baseAnswer;
}

function rubricFor(config: QuestionConfig) {
  if (config.type === "Numerical Problems") {
    return config.marks >= 5
      ? ["Correct formula", "Proper substitution", "Step-by-step calculation", "Final answer with unit", "Clear working"]
      : ["Correct formula", "Correct calculation", "Final unit"];
  }

  if (config.marks >= 5 || config.type === "Long Answer Questions" || config.type === "Case Study Questions") {
    return ["Definition or concept identification", "Detailed explanation", "Relevant example/application", "Logical sequence", "Clear conclusion"];
  }

  if (config.marks >= 3) {
    return ["Correct concept", "Supporting reason", "Relevant example"];
  }

  return ["Correct answer", "Key reason", "Clarity"];
}

function createMockQuestion(input: AssignmentInput, config: QuestionConfig, index: number) {
  const topic = topicFrom(input);
  const bank = questionBank(topic, input.subject);
  const bucket = bank[bucketForType(config.type)];
  const selected = bucket[index % bucket.length];
  const concept = bank.concepts[index % bank.concepts.length];
  const difficulty = (index % 3 === 0 ? "easy" : index % 3 === 1 ? "medium" : "hard") as "easy" | "medium" | "hard";
  const prefix = config.type === "Multiple Choice Questions"
    ? `${selected.text} (A) ${concept} (B) unrelated fact (C) incomplete circuit (D) none of these`
    : selected.text;

  return {
    id: nanoid(8),
    text: prefix,
    type: config.type,
    difficulty,
    marks: config.marks,
    answer: expandAnswer(selected.answer, selected.text, config, concept),
    rubric: rubricFor(config)
  };
}

export function normalizePaper(input: AssignmentInput, assignmentId: string, raw: unknown): GeneratedPaper {
  const sectionsInput = (raw as { sections?: unknown[] }).sections ?? [];
  const sections = sectionsInput.map((section, sectionIndex) => {
    const typed = section as { title?: string; instruction?: string; questions?: unknown[] };
    return {
      id: `section-${sectionIndex + 1}`,
      title: typed.title || sectionName(sectionIndex),
      instruction: typed.instruction || "Attempt all questions.",
      questions: (typed.questions ?? []).map((question, questionIndex) => {
        const q = question as Record<string, unknown>;
        return {
          id: nanoid(8),
          text: String(q.text ?? q.question ?? "Answer the following question."),
          type: questionTypeSchema.safeParse(q.type).success
            ? questionTypeSchema.parse(q.type)
            : input.questionConfigs[sectionIndex % input.questionConfigs.length]?.type ?? "Short Questions",
          difficulty: q.difficulty === "hard" || q.difficulty === "medium" || q.difficulty === "easy" ? q.difficulty : "medium",
          marks: Number(q.marks ?? input.questionConfigs[sectionIndex % input.questionConfigs.length]?.marks ?? 1),
          answer: expandAnswer(
            String(q.answer ?? "Model answer should address the key concept clearly."),
            String(q.text ?? q.question ?? "Answer the following question."),
            {
              type: questionTypeSchema.safeParse(q.type).success
                ? questionTypeSchema.parse(q.type)
                : input.questionConfigs[sectionIndex % input.questionConfigs.length]?.type ?? "Short Questions",
              count: 1,
              marks: Number(q.marks ?? input.questionConfigs[sectionIndex % input.questionConfigs.length]?.marks ?? 1)
            },
            input.subject
          ),
          rubric: Array.isArray(q.rubric) ? q.rubric.map(String) : []
        };
      })
    };
  }).filter((section) => section.questions.length > 0);

  const paper = {
    assignmentId,
    title: input.title,
    schoolName: input.schoolName,
    subject: input.subject,
    className: input.className,
    timeAllowedMinutes: input.timeAllowedMinutes,
    maximumMarks: input.questionConfigs.reduce((sum, item) => sum + item.count * item.marks, 0),
    sections,
    blueprint: input.questionConfigs.map((item) => ({
      type: item.type,
      count: item.count,
      marksEach: item.marks,
      totalMarks: item.count * item.marks
    })),
    generatedAt: new Date().toISOString()
  };

  return generatedPaperSchema.parse(paper);
}

export function mockPaper(input: AssignmentInput, assignmentId: string): GeneratedPaper {
  const sections = input.questionConfigs.map((config, sectionIndex) => ({
    id: `section-${sectionIndex + 1}`,
    title: sectionName(sectionIndex),
    instruction: config.type.includes("Long") ? "Answer in detail with supporting points." : "Attempt all questions.",
    questions: Array.from({ length: config.count }, (_, index) => createMockQuestion(input, config, index))
  }));

  return generatedPaperSchema.parse({
    assignmentId,
    title: input.title,
    schoolName: input.schoolName,
    subject: input.subject,
    className: input.className,
    timeAllowedMinutes: input.timeAllowedMinutes,
    maximumMarks: input.questionConfigs.reduce((sum, item) => sum + item.count * item.marks, 0),
    sections,
    blueprint: input.questionConfigs.map((item) => ({
      type: item.type,
      count: item.count,
      marksEach: item.marks,
      totalMarks: item.count * item.marks
    })),
    generatedAt: new Date().toISOString()
  });
}

export async function generatePaper(input: AssignmentInput, assignmentId: string) {
  if (!env.GEMINI_API_KEY) {
    return { paper: mockPaper(input, assignmentId), provider: "mock" };
  }

  const modelsToTry = Array.from(new Set([env.GEMINI_MODEL, ...GEMINI_FALLBACK_MODELS].filter(Boolean)));
  const prompt = [
    buildPrompt(input),
    `Fresh variation seed: ${nanoid(12)}.`,
    "Create a new variant of the paper. Do not repeat the same wording from earlier generations for equivalent inputs."
  ].join("\n");
  const errors: string[] = [];

  for (const modelName of modelsToTry) {
    try {
      const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: {
          temperature: 0.9,
          topP: 0.95,
          responseMimeType: "application/json"
        }
      });
      const result = await model.generateContent(prompt);
      const raw = extractJson(result.response.text());
      return { paper: normalizePaper(input, assignmentId, raw), provider: `gemini:${modelName}` };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      errors.push(`${modelName}: ${message}`);
      console.error(`[Gemini generation failed] ${modelName}`, message);
    }
  }

  const fallbackError = new Error(errors.join(" | "));
  console.error("[Gemini fallback activated]", fallbackError.message);
  return { paper: mockPaper(input, assignmentId), provider: "mock-fallback", error: fallbackError };
}
