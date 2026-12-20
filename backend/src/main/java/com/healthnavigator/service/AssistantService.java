package com.healthnavigator.service;

import com.healthnavigator.dto.AssistantDtos.*;
import com.healthnavigator.exception.ResourceNotFoundException;
import com.healthnavigator.model.ChatConversation;
import com.healthnavigator.model.ChatMessage;
import com.healthnavigator.model.User;
import com.healthnavigator.repository.ChatConversationRepository;
import com.healthnavigator.repository.ChatMessageRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.regex.Pattern;

@Service
public class AssistantService {

    public static final String AI_DISCLAIMER =
            "HealthNavigator AI provides general educational healthcare information only. It is NOT a doctor, does NOT provide confirmed diagnoses, and does NOT prescribe medicines or dosages. For emergencies in India, call 108 or 112 immediately.";

    private static final List<Pattern> EMERGENCY_PATTERNS = List.of(
            Pattern.compile("\\b(chest pain|heart attack|cardiac arrest|stroke|paralysis|unconscious|not breathing|difficulty breathing|shortness of breath|severe bleeding|heavy bleeding|choking|seizure|convulsion|poisoning|overdose|suicid|kill myself|anaphylaxis|collapsed)\\b", Pattern.CASE_INSENSITIVE),
            Pattern.compile("(सीने में दर्द|हार्ट अटैक|दिल का दौरा|सांस लेने में तकलीफ|सांस नहीं|बेहोश|गंभीर रक्तस्राव|लकवा|जहर|आत्महत्या)", Pattern.CASE_INSENSITIVE),
            Pattern.compile("\\b(seene mein dard|saans nahi|saans lene mein takleef|behosh|dil ka daura|khoon beh raha)\\b", Pattern.CASE_INSENSITIVE)
    );

    private static final Map<String, String> SPECIALTY_HINTS = new LinkedHashMap<>();
    static {
        SPECIALTY_HINTS.put("cardiology", "Cardiology");
        SPECIALTY_HINTS.put("heart", "Cardiology");
        SPECIALTY_HINTS.put("orthopedic", "Orthopedics");
        SPECIALTY_HINTS.put("bone", "Orthopedics");
        SPECIALTY_HINTS.put("joint", "Orthopedics");
        SPECIALTY_HINTS.put("knee", "Orthopedics");
        SPECIALTY_HINTS.put("gynecolog", "Gynecology");
        SPECIALTY_HINTS.put("pregnan", "Gynecology & Obstetrics");
        SPECIALTY_HINTS.put("pediatric", "Pediatrics");
        SPECIALTY_HINTS.put("child", "Pediatrics");
        SPECIALTY_HINTS.put("eye", "Ophthalmology");
        SPECIALTY_HINTS.put("vision", "Ophthalmology");
        SPECIALTY_HINTS.put("cataract", "Ophthalmology");
        SPECIALTY_HINTS.put("ear", "ENT");
        SPECIALTY_HINTS.put("throat", "ENT");
        SPECIALTY_HINTS.put("sinus", "ENT");
        SPECIALTY_HINTS.put("skin", "Dermatology");
        SPECIALTY_HINTS.put("rash", "Dermatology");
        SPECIALTY_HINTS.put("sugar", "General Medicine / Endocrinology");
        SPECIALTY_HINTS.put("diabetes", "General Medicine / Endocrinology");
        SPECIALTY_HINTS.put("fever", "General Medicine");
        SPECIALTY_HINTS.put("cold", "General Medicine");
        SPECIALTY_HINTS.put("headache", "General Medicine / Neurology");
        SPECIALTY_HINTS.put("migraine", "Neurology");
        SPECIALTY_HINTS.put("tooth", "Dentistry");
        SPECIALTY_HINTS.put("stomach", "Gastroenterology");
        SPECIALTY_HINTS.put("acidity", "Gastroenterology");
    }

    private final ChatConversationRepository conversationRepository;
    private final ChatMessageRepository messageRepository;
    private final GroqService groqService;

    public AssistantService(
            ChatConversationRepository conversationRepository,
            ChatMessageRepository messageRepository,
            GroqService groqService
    ) {
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.groqService = groqService;
    }

    public AssistantStatusResponse getStatus() {
        return new AssistantStatusResponse(groqService.isConfigured(), groqService.getModel(), AI_DISCLAIMER);
    }

    public List<ConversationSummaryResponse> listConversations(User user) {
        return conversationRepository.findByUserIdOrderByUpdatedAtDesc(user.getId())
                .stream().map(this::toSummary).toList();
    }

    @Transactional
    public ConversationDetailResponse createConversation(User user, CreateConversationRequest req) {
        ChatConversation conv = new ChatConversation();
        conv.setUser(user);
        conv.setLanguage(normalizeLang(req != null ? req.language() : user.getPreferredLanguage()));
        conv.setTitle(req != null && req.title() != null && !req.title().isBlank()
                ? req.title().trim() : "New Health Conversation");
        ChatConversation saved = conversationRepository.save(conv);
        return new ConversationDetailResponse(
                saved.getId(), saved.getTitle(), saved.getLanguage(),
                groqService.isConfigured(), groqService.getModel(), List.of()
        );
    }

    public ConversationDetailResponse getConversation(User user, Long id) {
        ChatConversation conv = conversationRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Conversation not found."));
        List<MessageResponse> msgs = messageRepository.findByConversationIdOrderByCreatedAtAsc(id)
                .stream().map(this::toMessageDto).toList();
        return new ConversationDetailResponse(
                conv.getId(), conv.getTitle(), conv.getLanguage(),
                groqService.isConfigured(), groqService.getModel(), msgs
        );
    }

    @Transactional
    public void deleteConversation(User user, Long id) {
        ChatConversation conv = conversationRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Conversation not found."));
        messageRepository.deleteByConversationId(conv.getId());
        messageRepository.flush();
        conversationRepository.delete(conv);
    }

    @Transactional
    public SendMessageResponse sendMessage(User user, Long conversationId, SendMessageRequest req) {
        ChatConversation conv = conversationRepository.findByIdAndUserId(conversationId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Conversation not found."));

        String lang = normalizeLang(req.language() != null ? req.language() : conv.getLanguage());
        conv.setLanguage(lang);

        List<ChatMessage> existing = messageRepository.findByConversationIdOrderByCreatedAtAsc(conversationId);
        if (existing.isEmpty() && ("New Health Conversation".equals(conv.getTitle()) || conv.getTitle().isBlank())) {
            String snippet = req.content().trim().replaceAll("\\s+", " ");
            conv.setTitle(snippet.length() > 56 ? snippet.substring(0, 56) + "..." : snippet);
        }

        ChatMessage userMsg = new ChatMessage();
        userMsg.setConversation(conv);
        userMsg.setSender("USER");
        userMsg.setContent(req.content().trim());
        userMsg.setSafetyFlag("NONE");
        ChatMessage savedUser = messageRepository.save(userMsg);

        boolean emergencyDetected = detectEmergency(req.content());
        String safetyFlag = emergencyDetected ? "EMERGENCY_GUIDANCE" : "NONE";
        String suggestedSpecialty = detectSpecialty(req.content());
        String replyContent;
        String modelUsed = null;

        if (groqService.isConfigured()) {
            try {
                List<Map<String, String>> llmMessages = buildPromptMessages(existing, req.content(), lang, emergencyDetected);
                String aiReply = groqService.chatCompletion(llmMessages, 0.3, 1500);
                modelUsed = groqService.getModel();
                replyContent = emergencyDetected ? buildEmergencyPrefix(lang) + "\n\n" + aiReply : aiReply;
            } catch (Exception ex) {
                safetyFlag = emergencyDetected ? "EMERGENCY_GUIDANCE" : "AI_UNAVAILABLE";
                replyContent = emergencyDetected
                        ? buildEmergencyPrefix(lang) + "\n\n" + buildUnavailableMessage(lang, ex.getMessage())
                        : buildUnavailableMessage(lang, ex.getMessage());
            }
        } else {
            safetyFlag = emergencyDetected ? "EMERGENCY_GUIDANCE" : "AI_UNAVAILABLE";
            replyContent = emergencyDetected
                    ? buildEmergencyPrefix(lang) + "\n\n" + buildMissingKeyMessage(lang)
                    : buildMissingKeyMessage(lang);
        }

        ChatMessage botMsg = new ChatMessage();
        botMsg.setConversation(conv);
        botMsg.setSender("ASSISTANT");
        botMsg.setContent(replyContent);
        botMsg.setSafetyFlag(safetyFlag);
        botMsg.setSuggestedSpecialty(suggestedSpecialty);
        botMsg.setModelUsed(modelUsed);
        ChatMessage savedBot = messageRepository.save(botMsg);

        conv.setUpdatedAt(LocalDateTime.now());
        conversationRepository.save(conv);

        return new SendMessageResponse(toSummary(conv), toMessageDto(savedUser), toMessageDto(savedBot), groqService.isConfigured());
    }

    private List<Map<String, String>> buildPromptMessages(
            List<ChatMessage> history, String latestUserMessage, String lang, boolean emergency
    ) {
        List<Map<String, String>> msgs = new ArrayList<>();
        String langInstruction = "HI".equals(lang)
                ? "Respond primarily in clear, simple Hindi (Devanagari script), while keeping common medical terms in parentheses in English if helpful."
                : "Respond in clear, simple English (or Hindi if the user writes in Hindi).";

        String systemPrompt = """
                You are HealthNavigator AI, an educational healthcare navigation assistant for users in India (initial focus: Bhopal, Madhya Pradesh).
                STRICT SAFETY RULES:
                1. NEVER state or imply a confirmed/definitive medical diagnosis.
                2. NEVER prescribe medications, dosages, suggest specific OTC/prescription medicines (such as paracetamol or ibuprofen), or tell users to start/stop/change prescriptions.
                3. NEVER recommend delaying emergency or urgent medical evaluation.
                4. Always encourage consulting a qualified doctor for personal medical advice.
                5. Provide balanced general healthcare education, explain medical terminology in plain language, share preventive care guidance, and suggest the most relevant medical specialty to consult.
                6. Be empathetic, concise, structured with short bullet points, and honest about uncertainty.
                7. Do NOT invent specific hospital phone numbers, real doctor ratings, or guaranteed treatment prices.
                8. %s
                %s
                """.formatted(
                langInstruction,
                emergency ? "IMPORTANT: The user may be describing emergency warning signs. Prioritize urging immediate emergency care (India: call 108 / 112 or visit the nearest emergency department immediately)." : ""
        );

        msgs.add(Map.of("role", "system", "content", systemPrompt));

        // Include up to last 10 messages for context while keeping token usage safe
        int start = Math.max(0, history.size() - 10);
        for (int i = start; i < history.size(); i++) {
            ChatMessage m = history.get(i);
            String role = "USER".equals(m.getSender()) ? "user" : "assistant";
            msgs.add(Map.of("role", role, "content", m.getContent()));
        }
        msgs.add(Map.of("role", "user", "content", latestUserMessage));
        return msgs;
    }

    public boolean detectEmergency(String text) {
        if (text == null) return false;
        return EMERGENCY_PATTERNS.stream().anyMatch(p -> p.matcher(text).find());
    }

    private String detectSpecialty(String text) {
        if (text == null) return null;
        String lower = text.toLowerCase();
        for (Map.Entry<String, String> entry : SPECIALTY_HINTS.entrySet()) {
            if (lower.contains(entry.getKey())) {
                return entry.getValue();
            }
        }
        return "General Medicine";
    }

    private String buildEmergencyPrefix(String lang) {
        if ("HI".equals(lang)) {
            return "आपातकालीन चेतावनी (Emergency Guidance): आपके संदेश में गंभीर लक्षण हो सकते हैं। कृपया देरी न करें—भारत में तुरंत 108 (एम्बुलेंस) या 112 (आपातकालीन सेवा) पर कॉल करें, या नजदीकी अस्पताल के इमरजेंसी विभाग में जाएं। यह AI सहायक डॉक्टर का विकल्प नहीं है।";
        }
        return "EMERGENCY GUIDANCE: Your message may describe urgent warning signs. Do not delay care—in India, call 108 (ambulance) or 112 (emergency services) immediately, or go to the nearest hospital emergency department right away. This AI assistant is not a substitute for emergency medical care.";
    }

    private String buildMissingKeyMessage(String lang) {
        if ("HI".equals(lang)) {
            return "Groq AI API कुंजी (GROQ_API_KEY) अभी सर्वर पर कॉन्फ़िगर नहीं है, इसलिए लाइव AI उत्तर उपलब्ध नहीं हैं।\n\nसेटअप करने के लिए:\n• `backend/.env` या सिस्टम पर्यावरण चर में `GROQ_API_KEY` जोड़ें।\n• `GROQ_MODEL` (डिफ़ॉल्ट: openai/gpt-oss-120b) आवश्यकतानुसार सेट करें।\n• बैकएंड सर्वर को पुनः प्रारंभ करें।\n\nतब तक आप मेडिकल कॉस्ट एस्टीमेटर, अस्पताल/डॉक्टर डायरेक्टरी और हेल्थकेयर प्लानर का पूरा उपयोग कर सकते हैं। यह जानकारी डॉक्टर की सलाह का विकल्प नहीं है।";
        }
        return "Live AI responses are not active yet because `GROQ_API_KEY` is not configured on the backend server.\n\nTo enable the Groq AI assistant:\n• Set `GROQ_API_KEY` as an environment variable (never commit it to Git).\n• Optionally set `GROQ_MODEL` (default: `openai/gpt-oss-120b`).\n• Restart the Spring Boot backend.\n\nWe never fabricate AI responses when the API key is missing. In the meantime, you can explore the Cost Estimator, Bhopal Hospital/Doctor Discovery, Comparison tool, and Healthcare Planner.";
    }

    private String buildUnavailableMessage(String lang, String reason) {
        if ("HI".equals(lang)) {
            return "अभी Groq AI सेवा से संपर्क नहीं हो पाया (" + reason + ")। कृपया कुछ देर बाद पुनः प्रयास करें या सर्वर कॉन्फ़िगरेशन जांचें। गंभीर लक्षणों के लिए तुरंत 108 या 112 पर कॉल करें।";
        }
        return "Could not complete the live AI request right now (" + reason + "). Please try again shortly or verify your Groq API settings. For any urgent health concerns, please consult a doctor or call 108 / 112 in India.";
    }

    private String normalizeLang(String lang) {
        return lang != null && "HI".equalsIgnoreCase(lang.trim()) ? "HI" : "EN";
    }

    private ConversationSummaryResponse toSummary(ChatConversation c) {
        return new ConversationSummaryResponse(c.getId(), c.getTitle(), c.getLanguage(), c.getCreatedAt(), c.getUpdatedAt());
    }

    private MessageResponse toMessageDto(ChatMessage m) {
        return new MessageResponse(
                m.getId(), m.getSender(), m.getContent(), m.getSafetyFlag(),
                m.getSuggestedSpecialty(), m.getModelUsed(), m.getCreatedAt()
        );
    }
}
