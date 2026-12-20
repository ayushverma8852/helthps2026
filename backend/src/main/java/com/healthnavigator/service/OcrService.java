package com.healthnavigator.service;

import com.healthnavigator.config.AppProperties;
import com.healthnavigator.model.enums.OcrStatus;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.rendering.ImageType;
import org.apache.pdfbox.rendering.PDFRenderer;
import org.apache.pdfbox.text.PDFTextStripper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;

@Service
public class OcrService {

    private static final Logger log = LoggerFactory.getLogger(OcrService.class);

    public record OcrResult(
            String engine,
            OcrStatus status,
            Double confidence,
            String extractedText,
            String uncertaintyFlags
    ) {}

    private final AppProperties props;

    public OcrService(AppProperties props) {
        this.props = props;
    }

    public boolean isTesseractAvailable() {
        try {
            ProcessBuilder pb = new ProcessBuilder(props.getOcr().getTesseractCmd(), "--version");
            pb.redirectErrorStream(true);
            Process process = pb.start();
            boolean finished = process.waitFor(5, TimeUnit.SECONDS);
            if (!finished) {
                process.destroyForcibly();
                return false;
            }
            return process.exitValue() == 0;
        } catch (Exception ex) {
            return false;
        }
    }

    public OcrResult extractText(Path filePath, String contentType) {
        if ("application/pdf".equalsIgnoreCase(contentType)) {
            return extractFromPdf(filePath);
        }
        return extractFromImage(filePath);
    }

    private OcrResult extractFromPdf(Path filePath) {
        try (PDDocument doc = Loader.loadPDF(filePath.toFile())) {
            PDFTextStripper stripper = new PDFTextStripper();
            String embeddedText = stripper.getText(doc);
            if (embeddedText != null && embeddedText.trim().length() >= 40) {
                return new OcrResult(
                        "Apache PDFBox (Embedded Text)",
                        OcrStatus.EXTRACTED,
                        99.0,
                        embeddedText.trim(),
                        doc.getNumberOfPages() > props.getOcr().getMaxPdfPages()
                                ? "Note: Embedded text was extracted from all " + doc.getNumberOfPages() + " pages. Please verify values against the original PDF."
                                : null
                );
            }

            // Scanned PDF fallback -> render pages and pass to Tesseract OCR
            if (!isTesseractAvailable()) {
                return new OcrResult(
                        "Tesseract OCR (Unavailable)",
                        OcrStatus.TESSERACT_UNAVAILABLE,
                        null,
                        embeddedText != null ? embeddedText.trim() : "",
                        "This PDF appears to be scanned/image-based, and Tesseract OCR is not installed on the server. Install Tesseract OCR and configure TESSERACT_CMD, or paste text manually below to review."
                );
            }

            PDFRenderer renderer = new PDFRenderer(doc);
            int pagesToScan = Math.min(doc.getNumberOfPages(), props.getOcr().getMaxPdfPages());
            StringBuilder combined = new StringBuilder();
            List<Double> confidences = new ArrayList<>();
            List<String> flags = new ArrayList<>();

            if (doc.getNumberOfPages() > props.getOcr().getMaxPdfPages()) {
                flags.add("Only the first " + pagesToScan + " of " + doc.getNumberOfPages() + " pages were OCR-scanned.");
            }

            for (int page = 0; page < pagesToScan; page++) {
                Path tempPng = Files.createTempFile("hn_ocr_page_", ".png");
                try {
                    BufferedImage image = renderer.renderImageWithDPI(page, props.getOcr().getDpi(), ImageType.GRAY);
                    ImageIO.write(image, "png", tempPng.toFile());
                    OcrResult pageResult = extractFromImage(tempPng);
                    if (pageResult.extractedText() != null && !pageResult.extractedText().isBlank()) {
                        combined.append("--- Page ").append(page + 1).append(" ---\n")
                                .append(pageResult.extractedText().trim()).append("\n\n");
                    }
                    if (pageResult.confidence() != null) {
                        confidences.add(pageResult.confidence());
                    }
                    if (pageResult.uncertaintyFlags() != null && !pageResult.uncertaintyFlags().isBlank()) {
                        flags.add("Page " + (page + 1) + ": " + pageResult.uncertaintyFlags());
                    }
                } finally {
                    Files.deleteIfExists(tempPng);
                }
            }

            String finalText = combined.toString().trim();
            if (finalText.isBlank()) {
                return new OcrResult("PDFBox + Tesseract OCR", OcrStatus.NO_TEXT_FOUND, null, "",
                        "No readable text was detected in the scanned PDF. Ensure the document is clear, well-lit, and upright.");
            }

            Double avgConf = confidences.isEmpty() ? null
                    : Math.round(confidences.stream().mapToDouble(Double::doubleValue).average().orElse(0) * 10.0) / 10.0;
            OcrStatus status = (avgConf != null && avgConf < 75.0) || !flags.isEmpty()
                    ? OcrStatus.PARTIAL_UNCERTAINTY
                    : OcrStatus.EXTRACTED;

            return new OcrResult("PDFBox + Tesseract OCR", status, avgConf, finalText,
                    flags.isEmpty() ? null : String.join(" | ", flags));
        } catch (Exception ex) {
            log.error("PDF text extraction failed: {}", ex.getMessage());
            return new OcrResult("PDFBox", OcrStatus.FAILED, null, "",
                    "Could not process this PDF file. Please verify the file is not password-protected or corrupted.");
        }
    }

    private OcrResult extractFromImage(Path imagePath) {
        if (!isTesseractAvailable()) {
            return new OcrResult(
                    "Tesseract OCR (Unavailable)",
                    OcrStatus.TESSERACT_UNAVAILABLE,
                    null,
                    "",
                    "Tesseract OCR is not installed or not found at TESSERACT_CMD. Install Tesseract OCR (see SETUP_GUIDE.md) or review/enter report text manually."
            );
        }

        try {
            // Safe ProcessBuilder invocation with explicit args array — no shell injection risk
            String textOutput = runTesseract(imagePath, List.of("--oem", "3", "--psm", "6"));
            String tsvOutput = runTesseract(imagePath, List.of("--oem", "3", "--psm", "6", "tsv"));

            ConfidenceReport conf = parseTsvConfidence(tsvOutput);
            String cleanedText = textOutput == null ? "" : textOutput.trim();

            if (cleanedText.isBlank()) {
                return new OcrResult(
                        "Tesseract OCR",
                        OcrStatus.NO_TEXT_FOUND,
                        null,
                        "",
                        "No readable text detected. Try uploading a sharper, straighter, higher-contrast image."
                );
            }

            List<String> flags = new ArrayList<>();
            if (conf.meanConfidence != null && conf.meanConfidence < 75.0) {
                flags.add(String.format("Overall OCR confidence is modest (%.1f%%). Carefully verify every number and unit.", conf.meanConfidence));
            }
            if (!conf.lowConfidenceWords.isEmpty()) {
                int cap = Math.min(conf.lowConfidenceWords.size(), 12);
                flags.add("Uncertain/low-confidence words detected: " + String.join(", ", conf.lowConfidenceWords.subList(0, cap)));
            }

            OcrStatus status = flags.isEmpty() ? OcrStatus.EXTRACTED : OcrStatus.PARTIAL_UNCERTAINTY;
            return new OcrResult("Tesseract OCR", status, conf.meanConfidence, cleanedText,
                    flags.isEmpty() ? null : String.join(" | ", flags));
        } catch (Exception ex) {
            log.error("Tesseract OCR failed: {}", ex.getMessage());
            return new OcrResult("Tesseract OCR", OcrStatus.FAILED, null, "",
                    "OCR processing failed: " + ex.getMessage());
        }
    }

    private String runTesseract(Path imagePath, List<String> extraArgs) throws IOException, InterruptedException {
        List<String> command = new ArrayList<>();
        command.add(props.getOcr().getTesseractCmd());
        command.add(imagePath.toAbsolutePath().toString());
        command.add("stdout");
        command.add("-l");
        command.add(props.getOcr().getLanguage());
        command.addAll(extraArgs);

        ProcessBuilder pb = new ProcessBuilder(command);
        pb.redirectErrorStream(false);
        Process process = pb.start();

        String stdout = readStreamCapped(process.getInputStream(), 2 * 1024 * 1024);
        boolean finished = process.waitFor(props.getOcr().getTimeoutSeconds(), TimeUnit.SECONDS);
        if (!finished) {
            process.destroyForcibly();
            throw new IOException("Tesseract timed out.");
        }
        if (process.exitValue() != 0) {
            String err = readStreamCapped(process.getErrorStream(), 8192);
            throw new IOException("Tesseract exited with code " + process.exitValue() + ": " + err.trim());
        }
        return stdout;
    }

    private String readStreamCapped(InputStream in, int maxBytes) throws IOException {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        byte[] buf = new byte[4096];
        int total = 0;
        int read;
        while ((read = in.read(buf)) != -1) {
            int remaining = maxBytes - total;
            if (remaining <= 0) break;
            baos.write(buf, 0, Math.min(read, remaining));
            total += Math.min(read, remaining);
        }
        return baos.toString(StandardCharsets.UTF_8);
    }

    private record ConfidenceReport(Double meanConfidence, List<String> lowConfidenceWords) {}

    private ConfidenceReport parseTsvConfidence(String tsv) {
        if (tsv == null || tsv.isBlank()) return new ConfidenceReport(null, List.of());
        String[] lines = tsv.split("\\r?\\n");
        double sum = 0.0;
        int count = 0;
        List<String> lowWords = new ArrayList<>();
        for (int i = 1; i < lines.length; i++) {
            String[] cols = lines[i].split("\t");
            if (cols.length >= 12) {
                String word = cols[11].trim();
                if (word.isEmpty()) continue;
                try {
                    double conf = Double.parseDouble(cols[10]);
                    if (conf >= 0) {
                        sum += conf;
                        count++;
                        if (conf < 65.0 && word.length() >= 2) {
                            lowWords.add(word + " (" + Math.round(conf) + "%)");
                        }
                    }
                } catch (NumberFormatException ignored) {}
            }
        }
        Double mean = count == 0 ? null : Math.round((sum / count) * 10.0) / 10.0;
        return new ConfidenceReport(mean, lowWords);
    }
}
