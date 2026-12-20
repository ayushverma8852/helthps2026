package com.healthnavigator.service;

import com.healthnavigator.dto.ReportDtos.PreservedValueDto;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class ReportServiceUnitTest {

    private final ReportService reportService = new ReportService(null, null, null, null, null, null);

    @Test
    void extractsStandardAndScientificCbcUnitsWithoutDroppingRows() {
        String text = """
                SYNTHETIC DEMO - NOT A REAL PATIENT REPORT
                Sample Diagnostic Lab - Demo Facility
                Date: 20-Dec-2026 | Patient: Demo Patient
                Hemoglobin 11.2 g/dL 12.0-15.5
                WBC Count 11.8 10^3/uL 4.0-11.0
                RBC Count 4.3 10^6/uL 3.8-5.2
                Platelet Count 245 10^3/uL 150-450
                Neutrophils x 10^9/L test skipped line
                Absolute Lymphocyte 2.1 x 10^9/L 1.0 - 4.0
                HbA1c 6.1 % 4.0 to 5.6
                Total Cholesterol 190 mg/dL <200
                """;

        List<PreservedValueDto> values = reportService.extractPreservedValues(text);

        assertEquals(7, values.size());

        assertEquals("Hemoglobin", values.get(0).parameter());
        assertEquals("11.2", values.get(0).value());
        assertEquals("g/dL", values.get(0).unit());
        assertEquals("12.0-15.5", values.get(0).referenceRange());

        assertEquals("WBC Count", values.get(1).parameter());
        assertEquals("11.8", values.get(1).value());
        assertEquals("10^3/uL", values.get(1).unit());
        assertEquals("4.0-11.0", values.get(1).referenceRange());

        assertEquals("RBC Count", values.get(2).parameter());
        assertEquals("4.3", values.get(2).value());
        assertEquals("10^6/uL", values.get(2).unit());
        assertEquals("3.8-5.2", values.get(2).referenceRange());

        assertEquals("Platelet Count", values.get(3).parameter());
        assertEquals("245", values.get(3).value());
        assertEquals("10^3/uL", values.get(3).unit());
        assertEquals("150-450", values.get(3).referenceRange());

        assertEquals("Absolute Lymphocyte", values.get(4).parameter());
        assertEquals("2.1", values.get(4).value());
        assertEquals("x 10^9/L", values.get(4).unit());
        assertEquals("1.0 - 4.0", values.get(4).referenceRange());

        assertEquals("HbA1c", values.get(5).parameter());
        assertEquals("6.1", values.get(5).value());
        assertEquals("%", values.get(5).unit());
        assertEquals("4.0 to 5.6", values.get(5).referenceRange());

        assertEquals("Total Cholesterol", values.get(6).parameter());
        assertEquals("190", values.get(6).value());
        assertEquals("mg/dL", values.get(6).unit());
        assertEquals("<200", values.get(6).referenceRange());
    }
}
