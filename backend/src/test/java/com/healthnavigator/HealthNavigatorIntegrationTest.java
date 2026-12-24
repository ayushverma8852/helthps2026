package com.healthnavigator;

import com.healthnavigator.dto.AssistantDtos.CreateConversationRequest;
import com.healthnavigator.dto.AssistantDtos.SendMessageRequest;
import com.healthnavigator.exception.ResourceNotFoundException;
import com.healthnavigator.model.User;
import com.healthnavigator.repository.UserRepository;
import com.healthnavigator.service.AssistantService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class HealthNavigatorIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AssistantService assistantService;

    @Autowired
    private UserRepository userRepository;

    @Test
    void emergencyDetectionWorksInEnglishAndHindi() {
        assertTrue(assistantService.detectEmergency("I am having severe chest pain right now"));
        assertTrue(assistantService.detectEmergency("मेरे सीने में दर्द हो रहा है"));
        assertTrue(assistantService.detectEmergency("seene mein dard aur saans nahi aa rahi"));
        assertFalse(assistantService.detectEmergency("What is a normal annual health checkup schedule?"));
    }

    @Test
    void publicEndpointsReturnSeededBhopalDemoData() throws Exception {
        mockMvc.perform(get("/api/hospitals").param("city", "Bhopal"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].verificationStatus").value("SAMPLE_DEMO"));

        mockMvc.perform(get("/api/costs/treatments"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").exists());

        mockMvc.perform(get("/api/public/info"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("HealthNavigator AI"));

        mockMvc.perform(get("/api/location/nearby-hospitals")
                        .param("lat", "23.2156")
                        .param("lon", "77.4342")
                        .param("radiusKm", "7"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void protectedAndAdminRoutesRequireProperAuth() throws Exception {
        mockMvc.perform(get("/api/planner/dashboard"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/admin/stats"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": "Test Patient",
                                  "email": "test.patient@example.com",
                                  "password": "StrongPassword@1",
                                  "preferredLanguage": "EN"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").exists())
                .andExpect(jsonPath("$.user.role").value("ROLE_USER"));
    }

    @Test
    void deleteConversationDeletesChildMessagesWithoutFkError() {
        User patient = userRepository.findByEmailIgnoreCase("patient@healthnavigator.demo")
                .orElseThrow();
        var conv = assistantService.createConversation(
                patient,
                new CreateConversationRequest("Cascade Delete Test", "EN")
        );
        assistantService.sendMessage(
                patient,
                conv.id(),
                new SendMessageRequest("What is blood pressure?", "EN")
        );
        assertEquals(2, assistantService.getConversation(patient, conv.id()).messages().size());

        assistantService.deleteConversation(patient, conv.id());

        assertThrows(ResourceNotFoundException.class,
                () -> assistantService.getConversation(patient, conv.id()));
    }
}
