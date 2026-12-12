
import pdfParse from "pdf-parse/lib/pdf-parse.js";
import mammoth from "mammoth";
import path from "node:path";

const MAX_TEXT_LENGTH = 350000;
const CHUNK_SIZE = 1200;
const CHUNK_OVERLAP = 200;
const MAX_CHUNKS = 300;

export const extractText = async (file) => {
  const extension = path.extname(file.originalname).toLowerCase();

  let extractedText = "";

  if (extension === ".pdf") {
    const result = await pdfParse(file.buffer);
    extractedText = result.text;
  } else if (extension === ".docx") {
    const result = await mammoth.extractRawText({
      buffer: file.buffer,
    });

    extractedText = result.value;
  } else if (extension === ".txt" || extension === ".md") {
    extractedText = file.buffer.toString("utf8");
  } else {
    throw new Error("Unsupported document format.");
  }

  const cleanedText = extractedText
    .replace(/\u0000/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!cleanedText) {
    throw new Error(
      "No readable text was found in the uploaded document."
    );
  }

  if (cleanedText.length > MAX_TEXT_LENGTH) {
    throw new Error(
      "Extracted document text is too large. Maximum allowed is 350,000 characters."
    );
  }

  return cleanedText;
};

export const splitIntoChunks = (text) => {
  const chunks = [];

  let start = 0;

  while (start < text.length) {
    let end = Math.min(
      start + CHUNK_SIZE,
      text.length
    );

    if (end < text.length) {
      const lastSpace = text.lastIndexOf(" ", end);

      if (lastSpace > start + CHUNK_SIZE * 0.7) {
        end = lastSpace;
      }
    }

    const chunk = text.slice(start, end).trim();

    if (chunk.length >= 30) {
      chunks.push(chunk);
    }

    if (end >= text.length) {
      break;
    }

    start = end - CHUNK_OVERLAP;
  }

  if (chunks.length > MAX_CHUNKS) {
    throw new Error(
      `Document creates too many chunks. Maximum allowed is ${MAX_CHUNKS}.`
    );
  }

  return chunks;
};
