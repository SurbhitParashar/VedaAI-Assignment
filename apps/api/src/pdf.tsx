import React from "react";
import { Document, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import type { GeneratedPaper } from "@vedaai/shared";

const styles = StyleSheet.create({
  page: { padding: 36, fontSize: 10, color: "#202020", fontFamily: "Helvetica" },
  header: { textAlign: "center", marginBottom: 18 },
  school: { fontSize: 16, fontWeight: 700 },
  metaRow: { flexDirection: "row", justifyContent: "space-between", marginVertical: 8 },
  line: { marginBottom: 3 },
  section: { marginTop: 14 },
  sectionTitle: { textAlign: "center", fontSize: 12, fontWeight: 700, marginBottom: 8 },
  instruction: { fontStyle: "italic", marginBottom: 8 },
  question: { marginBottom: 6, lineHeight: 1.45 },
  badge: { color: "#555" },
  answerKey: { marginTop: 18, borderTopWidth: 1, borderTopColor: "#ddd", paddingTop: 10 }
});

function PaperDocument({ paper }: { paper: GeneratedPaper }) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.school}>{paper.schoolName}</Text>
          <Text>Subject: {paper.subject}</Text>
          <Text>Class: {paper.className}</Text>
        </View>
        <View style={styles.metaRow}>
          <Text>Time Allowed: {paper.timeAllowedMinutes} minutes</Text>
          <Text>Maximum Marks: {paper.maximumMarks}</Text>
        </View>
        <Text style={styles.line}>Name: __________________________</Text>
        <Text style={styles.line}>Roll Number: ____________________</Text>
        <Text style={styles.line}>Class/Section: __________________</Text>
        {paper.sections.map((section) => (
          <View key={section.id} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <Text style={styles.instruction}>{section.instruction}</Text>
            {section.questions.map((question, index) => (
              <Text key={question.id} style={styles.question}>
                {index + 1}. [{question.difficulty.toUpperCase()}] {question.text} [{question.marks} Marks]
              </Text>
            ))}
          </View>
        ))}
        <View style={styles.answerKey}>
          <Text style={styles.sectionTitle}>Answer Key</Text>
          {paper.sections.flatMap((section) => section.questions).map((question, index) => (
            <Text key={question.id} style={styles.question}>
              {index + 1}. {question.answer}
            </Text>
          ))}
        </View>
      </Page>
    </Document>
  );
}

export async function renderPaperPdf(paper: GeneratedPaper) {
  return renderToBuffer(<PaperDocument paper={paper} />);
}
