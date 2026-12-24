import {
  DEMO_USERS,
  INITIAL_ACTIVITY,
  INITIAL_COST_RECORDS,
  INITIAL_DOCTORS,
  INITIAL_HOSPITALS,
  INITIAL_PLANNER,
  INITIAL_REPORTS,
  INITIAL_TREATMENTS,
} from './mockData.js';

const STORAGE_KEY = 'hn_demo_store_v1';

function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  const initial = {
    users: structuredClone(DEMO_USERS),
    hospitals: structuredClone(INITIAL_HOSPITALS),
    doctors: structuredClone(INITIAL_DOCTORS),
    treatments: structuredClone(INITIAL_TREATMENTS),
    costs: structuredClone(INITIAL_COST_RECORDS),
    planner: structuredClone(INITIAL_PLANNER),
    conversations: [
      {
        id: 1,
        title: 'Understanding CBC test (Sample)',
        language: 'EN',
        updatedAt: new Date().toISOString(),
        messages: [
          {
            id: 1,
            sender: 'USER',
            content: 'What does a Complete Blood Count (CBC) test generally measure?',
            safetyFlag: 'NONE',
            createdAt: new Date().toISOString(),
          },
          {
            id: 2,
            sender: 'ASSISTANT',
            content:
              'A **Complete Blood Count (CBC)** measures several core components of your blood:\n\n- **Red blood cells & Hemoglobin** — oxygen-carrying capacity\n- **White blood cells (WBC)** — immune response\n- **Platelets** — clotting support\n\n*Demo preview mode: live Groq AI replies connect once the Spring Boot backend is running. This is educational information, not a diagnosis.*',
            suggestedSpecialty: 'General Medicine',
            safetyFlag: 'NONE',
            createdAt: new Date().toISOString(),
          },
        ],
      },
    ],
    reports: structuredClone(INITIAL_REPORTS),
    activity: structuredClone(INITIAL_ACTIVITY),
    nextId: 100,
  };
  saveStore(initial);
  return initial;
}

function saveStore(store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore quota errors
  }
}

function ok(data, status = 200) {
  return { data, status, statusText: 'OK', headers: {}, config: {} };
}

function fail(status, message) {
  const err = new Error(message);
  err.response = { status, data: { message } };
  return Promise.reject(err);
}

function nextId(store) {
  store.nextId = (store.nextId || 100) + 1;
  return store.nextId;
}

function getCurrentUser(store) {
  try {
    const token = localStorage.getItem('hn_token') || '';
    if (token.startsWith('demo-token-')) {
      const uid = Number(token.replace('demo-token-', ''));
      return store.users.find((u) => u.id === uid) || null;
    }
    const saved = localStorage.getItem('hn_user');
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

function buildEstimate(store, treatmentId, city, category) {
  const treatment = store.treatments.find((t) => t.id === Number(treatmentId));
  if (!treatment) {
    return {
      treatment: null,
      city: city || 'Bhopal',
      estimatedMin: 0,
      estimatedAvg: 0,
      estimatedMax: 0,
      categoryComparison: [],
      matchingRecords: [],
    };
  }
  const allForTreatmentAndCity = store.costs.filter(
    (r) => r.treatmentId === treatment.id && (!city || r.city.toLowerCase() === String(city).toLowerCase())
  );
  const matchingRecords = category
    ? allForTreatmentAndCity.filter((r) => r.hospitalCategory === category)
    : allForTreatmentAndCity;

  const estimatedMin = matchingRecords.length ? Math.min(...matchingRecords.map((r) => r.minCost)) : 0;
  const estimatedMax = matchingRecords.length ? Math.max(...matchingRecords.map((r) => r.maxCost)) : 0;
  const estimatedAvg = matchingRecords.length
    ? Math.round(matchingRecords.reduce((sum, r) => sum + r.avgCost, 0) / matchingRecords.length)
    : 0;

  return {
    treatment,
    city: city || 'Bhopal',
    estimatedMin,
    estimatedAvg,
    estimatedMax,
    categoryComparison: allForTreatmentAndCity,
    matchingRecords,
  };
}

function parseValuesFromText(text) {
  if (!text) return [];
  const results = [];
  const lines = String(text).split(/\r?\n/);
  const pattern = /^([A-Za-z][A-Za-z0-9 ()/-]{1,40}):\s*([0-9]+(?:\.[0-9]+)?)\s*([A-Za-z0-9^/%µu]+)?(?:\s*\(Ref:\s*([^)]+)\))?/i;
  for (const line of lines) {
    const m = line.trim().match(pattern);
    if (m) {
      results.push({
        parameter: m[1].trim(),
        value: m[2],
        unit: (m[3] || '').trim(),
        referenceRange: (m[4] || '').trim(),
      });
    }
  }
  return results;
}

function generateAssistantReply(content, language) {
  const lower = String(content).toLowerCase();
  const isEmergency =
    /chest pain|can'?t breathe|difficulty breathing|unconscious|stroke|severe bleeding|heart attack|सीने में दर्द|सांस लेने में|बेहोश|गंभीर रक्तस्राव/.test(lower);

  if (isEmergency) {
    return {
      safetyFlag: 'EMERGENCY_GUIDANCE',
      suggestedSpecialty: 'Emergency Medicine',
      content:
        language === 'HI'
          ? '**आपातकालीन चेतावनी:** कृपया देरी न करें। तुरंत **108** (एम्बुलेंस) या **112** (राष्ट्रीय आपातकालीन सेवा) पर कॉल करें, या नजदीकी 24×7 आपातकालीन अस्पताल जाएं।\n\n*यह स्वचालित सुरक्षा मार्गदर्शन है — चिकित्सा निदान नहीं।*'
          : '**Emergency warning:** Please do not wait for an app reply. Call **108** (Ambulance) or **112** (National Emergency) immediately, or visit the nearest 24×7 emergency department.\n\n*Automated safety guidance — not a medical diagnosis.*',
    };
  }

  let specialty = 'General Medicine';
  if (/knee|joint|bone|back pain|घुटने|हड्डी|जोड़/.test(lower)) specialty = 'Orthopedics';
  else if (/heart|bp|blood pressure|ecg|echo|हृदय|दिल/.test(lower)) specialty = 'Cardiology';
  else if (/child|baby|kid|pediatric|बच्चे|शिशु/.test(lower)) specialty = 'Pediatrics';
  else if (/pregnan|period|maternity|gynec|गर्भ|मासिक/.test(lower)) specialty = 'Gynecology';
  else if (/eye|vision|cataract|आंख|मोतियाबिंद/.test(lower)) specialty = 'Ophthalmology';

  const bodyEn =
    `Here is general educational context for your question:\n\n` +
    `- A **${specialty}** specialist is typically a good starting point for this topic.\n` +
    `- Write down when symptoms started, any previous lab reports, and questions you want to ask before your visit.\n` +
    `- For emergencies in India, call **108** or **112**.\n\n` +
    `*Offline demo preview — connect the Spring Boot backend with \`GROQ_API_KEY\` for live AI replies. Not a diagnosis or prescription.*`;

  const bodyHi =
    `आपके प्रश्न के लिए सामान्य शैक्षिक जानकारी:\n\n` +
    `- इस विषय के लिए **${specialty}** विशेषज्ञ से परामर्श करना सामान्य रूप से उपयुक्त होता है।\n` +
    `- डॉक्टर से मिलने से पहले लक्षण कब शुरू हुए, पुरानी रिपोर्ट और अपने प्रश्न लिखकर साथ ले जाएं।\n` +
    `- आपात स्थिति में भारत में **108** या **112** पर कॉल करें।\n\n` +
    `*ऑफ़लाइन डेमो प्रीव्यू — लाइव AI उत्तरों के लिए backend और \`GROQ_API_KEY\` कनेक्ट करें। यह निदान या दवा का नुस्खा नहीं है।*`;

  return {
    safetyFlag: 'NONE',
    suggestedSpecialty: specialty,
    content: language === 'HI' ? bodyHi : bodyEn,
  };
}

function logActivity(store, actionType, actorEmail, description) {
  store.activity.unshift({
    id: nextId(store),
    actionType,
    actorEmail: actorEmail || 'demo@healthnavigator.demo',
    description,
    createdAt: new Date().toISOString(),
  });
}

function parseBody(data) {
  if (!data) return {};
  if (typeof data === 'string') {
    try { return JSON.parse(data); } catch { return {}; }
  }
  return data;
}

export async function handleMockRequest(config) {
  const method = String(config.method || 'get').toUpperCase();
  const rawUrl = String(config.url || '');
  const [pathPart, queryString] = rawUrl.split('?');
  const path = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  const params = { ...(config.params || {}) };
  if (queryString) {
    const usp = new URLSearchParams(queryString);
    usp.forEach((v, k) => { if (params[k] === undefined) params[k] = v; });
  }
  const body = parseBody(config.data);
  const store = loadStore();
  const me = getCurrentUser(store);

  // Public
  if (method === 'GET' && path === '/public/info') {
    return ok({
      name: 'AyuSetu',
      tagline: 'Clearer healthcare decisions, before you visit.',
      demoCity: 'Bhopal, Madhya Pradesh, India',
      groqConfigured: false,
      tesseractAvailable: false,
      demoMode: true,
      emergencyNumbers: [
        { label: 'Ambulance (India)', number: '108' },
        { label: 'National Emergency', number: '112' },
      ],
      sampleDataNotice: 'Running in local preview mode with clearly labeled SAMPLE_DEMO records.',
    });
  }
  if (method === 'GET' && path === '/public/filters') {
    const areas = [...new Set(store.hospitals.map((h) => h.area).filter(Boolean))].sort();
    const hospitalSpecialties = [...new Set(store.hospitals.flatMap((h) => h.specialties || []))].sort();
    const doctorSpecialties = [...new Set(store.doctors.map((d) => d.specialty).filter(Boolean))].sort();
    return ok({
      cities: ['Bhopal', 'Indore'],
      areas,
      hospitalSpecialties,
      doctorSpecialties,
      hospitalTypes: ['GOVERNMENT', 'PRIVATE', 'TRUST_CHARITABLE', 'CLINIC', 'DIAGNOSTIC_CENTER'],
    });
  }

  // Hospitals
  if (method === 'GET' && path === '/hospitals') {
    const q = String(params.q || '').trim().toLowerCase();
    const city = String(params.city || '').trim().toLowerCase();
    const area = String(params.area || '').trim().toLowerCase();
    const type = String(params.type || '').trim();
    const spec = String(params.specialty || '').trim().toLowerCase();
    const emergencyOnly = params.emergencyOnly === true || params.emergencyOnly === 'true';
    const list = store.hospitals.filter((h) => {
      if (h.active === false) return false;
      if (city && h.city.toLowerCase() !== city) return false;
      if (area && (h.area || '').toLowerCase() !== area) return false;
      if (type && h.hospitalType !== type) return false;
      if (emergencyOnly && !h.emergencyAvailable) return false;
      if (spec && !(h.specialties || []).some((s) => s.toLowerCase() === spec)) return false;
      if (q) {
        const hay = `${h.name} ${h.area} ${h.city} ${(h.specialties || []).join(' ')} ${(h.facilities || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return ok(list);
  }
  if (method === 'GET' && path === '/hospitals/compare') {
    const ids = String(params.ids || '').split(',').map(Number).filter(Boolean);
    return ok(store.hospitals.filter((h) => ids.includes(h.id)));
  }
  const hospMatch = path.match(/^\/hospitals\/(\d+)$/);
  if (method === 'GET' && hospMatch) {
    const id = Number(hospMatch[1]);
    const hospital = store.hospitals.find((h) => h.id === id);
    if (!hospital) return fail(404, 'Hospital not found.');
    return ok({
      ...hospital,
      doctors: store.doctors.filter((d) => d.hospitalId === id),
      sampleCostRecords: store.costs.filter((c) => c.hospitalId === id),
    });
  }

  // Doctors
  if (method === 'GET' && path === '/doctors') {
    const q = String(params.q || '').trim().toLowerCase();
    const spec = String(params.specialty || '').trim().toLowerCase();
    const hType = String(params.hospitalType || '').trim();
    const lang = String(params.language || '').trim().toLowerCase();
    const list = store.doctors.filter((d) => {
      if (d.active === false) return false;
      if (spec && (d.specialty || '').toLowerCase() !== spec) return false;
      if (hType && d.hospitalType !== hType) return false;
      if (lang && !(d.languagesSpoken || '').toLowerCase().includes(lang)) return false;
      if (q) {
        const hay = `${d.fullName} ${d.specialty} ${d.hospitalName || ''} ${d.qualifications || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return ok(list);
  }
  const docMatch = path.match(/^\/doctors\/(\d+)$/);
  if (method === 'GET' && docMatch) {
    const doc = store.doctors.find((d) => d.id === Number(docMatch[1]));
    return doc ? ok(doc) : fail(404, 'Doctor not found.');
  }

  // Costs
  if (method === 'GET' && path === '/costs/treatments') {
    return ok(store.treatments.filter((t) => t.active !== false));
  }
  if (method === 'GET' && path === '/costs/cities') {
    return ok([...new Set(store.costs.map((c) => c.city))]);
  }
  if (method === 'GET' && path === '/costs/estimate') {
    return ok(buildEstimate(store, params.treatmentId, params.city || 'Bhopal', params.category || ''));
  }
  if (method === 'GET' && path === '/costs/compare') {
    const tid = Number(params.treatmentId);
    const city = String(params.city || 'Bhopal').toLowerCase();
    return ok(store.costs.filter((r) => r.treatmentId === tid && r.city.toLowerCase() === city));
  }

  // Auth
  if (method === 'POST' && path === '/auth/login') {
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const user = store.users.find((u) => u.email.toLowerCase() === email);
    if (!user) return fail(401, 'Invalid email or password.');
    if (email === 'admin@healthnavigator.demo' && password !== 'Admin@12345') {
      return fail(401, 'Invalid email or password.');
    }
    if (email === 'patient@healthnavigator.demo' && password !== 'Patient@12345') {
      return fail(401, 'Invalid email or password.');
    }
    return ok({ token: `demo-token-${user.id}`, user });
  }
  if (method === 'POST' && path === '/auth/register') {
    const email = String(body.email || '').trim().toLowerCase();
    if (!email || !body.fullName) return fail(400, 'Full name and email are required.');
    if (store.users.some((u) => u.email.toLowerCase() === email)) {
      return fail(409, 'An account with this email already exists.');
    }
    const user = {
      id: nextId(store),
      fullName: String(body.fullName).trim(),
      email,
      phone: body.phone || '',
      preferredLanguage: body.preferredLanguage || 'EN',
      role: 'ROLE_USER',
      active: true,
      createdAt: new Date().toISOString(),
    };
    store.users.push(user);
    logActivity(store, 'USER_REGISTER', email, `Registered demo user ${user.fullName}.`);
    saveStore(store);
    return ok({ token: `demo-token-${user.id}`, user }, 201);
  }
  if (method === 'GET' && path === '/auth/me') {
    return me ? ok(me) : fail(401, 'Not signed in.');
  }
  if (method === 'PUT' && path === '/auth/account') {
    if (!me) return fail(401, 'Not signed in.');
    const target = store.users.find((u) => u.id === me.id);
    if (target) {
      Object.assign(target, {
        fullName: body.fullName ?? target.fullName,
        phone: body.phone ?? target.phone,
        preferredLanguage: body.preferredLanguage ?? target.preferredLanguage,
      });
      saveStore(store);
      return ok(target);
    }
    return ok(me);
  }
  if (method === 'POST' && path === '/auth/change-password') {
    return me ? ok({ message: 'Password updated in local demo session.' }) : fail(401, 'Not signed in.');
  }

  // Planner
  if (method === 'GET' && path === '/planner/dashboard') {
    return ok({
      upcomingAppointments: store.planner.appointments.filter((a) => a.status === 'UPCOMING').length,
      activeReminders: store.planner.reminders.filter((r) => !r.completed).length,
      savedReports: store.reports.length,
      chatConversations: store.conversations.length,
    });
  }
  if (method === 'GET' && path === '/planner/profile') return ok(store.planner.profile);
  if (method === 'PUT' && path === '/planner/profile') {
    store.planner.profile = { ...store.planner.profile, ...body };
    saveStore(store);
    return ok(store.planner.profile);
  }

  // Appointments CRUD
  if (method === 'GET' && path === '/planner/appointments') {
    const st = params.status;
    return ok(st ? store.planner.appointments.filter((a) => a.status === st) : store.planner.appointments);
  }
  if (method === 'POST' && path === '/planner/appointments') {
    const created = { ...body, id: nextId(store), status: body.status || 'UPCOMING' };
    store.planner.appointments.push(created);
    saveStore(store);
    return ok(created, 201);
  }
  const apptMatch = path.match(/^\/planner\/appointments\/(\d+)$/);
  if (apptMatch) {
    const id = Number(apptMatch[1]);
    if (method === 'PUT') {
      const idx = store.planner.appointments.findIndex((a) => a.id === id);
      if (idx === -1) return fail(404, 'Appointment not found.');
      store.planner.appointments[idx] = { ...store.planner.appointments[idx], ...body };
      saveStore(store);
      return ok(store.planner.appointments[idx]);
    }
    if (method === 'DELETE') {
      store.planner.appointments = store.planner.appointments.filter((a) => a.id !== id);
      saveStore(store);
      return ok({ deleted: true });
    }
  }

  // Reminders CRUD
  if (method === 'GET' && path === '/planner/reminders') return ok(store.planner.reminders);
  if (method === 'POST' && path === '/planner/reminders') {
    const created = { ...body, id: nextId(store), completed: Boolean(body.completed) };
    store.planner.reminders.push(created);
    saveStore(store);
    return ok(created, 201);
  }
  const remMatch = path.match(/^\/planner\/reminders\/(\d+)$/);
  if (remMatch) {
    const id = Number(remMatch[1]);
    if (method === 'PUT') {
      const idx = store.planner.reminders.findIndex((r) => r.id === id);
      if (idx === -1) return fail(404, 'Reminder not found.');
      store.planner.reminders[idx] = { ...store.planner.reminders[idx], ...body };
      saveStore(store);
      return ok(store.planner.reminders[idx]);
    }
    if (method === 'DELETE') {
      store.planner.reminders = store.planner.reminders.filter((r) => r.id !== id);
      saveStore(store);
      return ok({ deleted: true });
    }
  }

  // Notes CRUD
  if (method === 'GET' && path === '/planner/notes') return ok(store.planner.notes);
  if (method === 'POST' && path === '/planner/notes') {
    const created = { ...body, id: nextId(store) };
    store.planner.notes.unshift(created);
    saveStore(store);
    return ok(created, 201);
  }
  const noteMatch = path.match(/^\/planner\/notes\/(\d+)$/);
  if (noteMatch) {
    const id = Number(noteMatch[1]);
    if (method === 'PUT') {
      const idx = store.planner.notes.findIndex((n) => n.id === id);
      if (idx === -1) return fail(404, 'Note not found.');
      store.planner.notes[idx] = { ...store.planner.notes[idx], ...body };
      saveStore(store);
      return ok(store.planner.notes[idx]);
    }
    if (method === 'DELETE') {
      store.planner.notes = store.planner.notes.filter((n) => n.id !== id);
      saveStore(store);
      return ok({ deleted: true });
    }
  }

  // Assistant
  if (method === 'GET' && path === '/assistant/status') {
    return ok({ groqConfigured: true, model: 'demo-preview-mode', demoMode: true });
  }
  if (method === 'GET' && path === '/assistant/conversations') {
    return ok(store.conversations.map(({ messages: _m, ...rest }) => rest));
  }
  if (method === 'POST' && path === '/assistant/conversations') {
    const convo = {
      id: nextId(store),
      title: 'New conversation',
      language: body.language || 'EN',
      updatedAt: new Date().toISOString(),
      messages: [],
    };
    store.conversations.unshift(convo);
    saveStore(store);
    return ok(convo, 201);
  }
  const convMatch = path.match(/^\/assistant\/conversations\/(\d+)$/);
  if (convMatch) {
    const id = Number(convMatch[1]);
    if (method === 'GET') {
      const convo = store.conversations.find((c) => c.id === id);
      return convo ? ok(convo) : fail(404, 'Conversation not found.');
    }
    if (method === 'DELETE') {
      store.conversations = store.conversations.filter((c) => c.id !== id);
      saveStore(store);
      return ok({ deleted: true });
    }
  }
  const msgMatch = path.match(/^\/assistant\/conversations\/(\d+)\/messages$/);
  if (method === 'POST' && msgMatch) {
    const id = Number(msgMatch[1]);
    const convo = store.conversations.find((c) => c.id === id);
    if (!convo) return fail(404, 'Conversation not found.');
    const now = new Date().toISOString();
    const userMessage = {
      id: nextId(store),
      sender: 'USER',
      content: body.content,
      safetyFlag: 'NONE',
      createdAt: now,
    };
    const reply = generateAssistantReply(body.content, body.language || convo.language);
    const assistantMessage = {
      id: nextId(store),
      sender: 'ASSISTANT',
      content: reply.content,
      suggestedSpecialty: reply.suggestedSpecialty,
      safetyFlag: reply.safetyFlag,
      createdAt: now,
    };
    if (convo.messages.length === 0) {
      convo.title = String(body.content || 'Conversation').slice(0, 48);
    }
    convo.language = body.language || convo.language;
    convo.updatedAt = now;
    convo.messages.push(userMessage, assistantMessage);
    saveStore(store);
    const { messages: _m, ...meta } = convo;
    return ok({ conversation: meta, userMessage, assistantMessage });
  }

  // Reports
  if (method === 'GET' && path === '/reports/status') {
    return ok({ tesseractAvailable: true, groqConfigured: true, retentionDays: 30, demoMode: true });
  }
  if (method === 'GET' && path === '/reports') return ok(store.reports);
  if (method === 'POST' && path === '/reports/upload') {
    let filename = 'uploaded_report.pdf';
    let size = 48200;
    let language = 'EN';
    if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
      const f = config.data.get('file');
      if (f && f.name) filename = f.name;
      if (f && f.size) size = f.size;
      language = config.data.get('language') || 'EN';
    }
    const text =
      `Sample Extracted Text (${filename})\n` +
      `Hemoglobin: 12.1 g/dL (Ref: 12.0 - 15.5)\n` +
      `WBC Count: 8.2 10^3/uL (Ref: 4.0 - 11.0)\n` +
      `RBC Count: 4.6 10^6/uL (Ref: 4.2 - 5.4)\n` +
      `Platelets: 260 10^3/uL (Ref: 150 - 450)`;
    const created = {
      id: nextId(store),
      originalFilename: filename,
      fileSizeBytes: size,
      ocrStatus: 'EXTRACTED',
      ocrEngine: 'Offline Demo Preview (live Tesseract requires backend)',
      ocrConfidence: 96,
      language,
      uncertaintyFlags: 'Offline preview mode: extracted values below are sample placeholder CBC lines, not live OCR output from the uploaded file.',
      createdAt: new Date().toISOString(),
      retentionExpiresAt: new Date(Date.now() + 30 * 86400 * 1000).toISOString(),
      extractedText: text,
      preservedValues: parseValuesFromText(text),
      summaryText: '',
      terminology: [],
      questionsForDoctor: [],
    };
    store.reports.unshift(created);
    saveStore(store);
    return ok(created, 201);
  }
  const repTextMatch = path.match(/^\/reports\/(\d+)\/text$/);
  if (method === 'PUT' && repTextMatch) {
    const rep = store.reports.find((r) => r.id === Number(repTextMatch[1]));
    if (!rep) return fail(404, 'Report not found.');
    rep.extractedText = body.extractedText || '';
    rep.language = body.language || rep.language;
    rep.preservedValues = parseValuesFromText(rep.extractedText);
    saveStore(store);
    return ok(rep);
  }
  const repSumMatch = path.match(/^\/reports\/(\d+)\/summarize$/);
  if (method === 'POST' && repSumMatch) {
    const rep = store.reports.find((r) => r.id === Number(repSumMatch[1]));
    if (!rep) return fail(404, 'Report not found.');
    rep.extractedText = body.extractedText ?? rep.extractedText;
    rep.language = body.language || rep.language;
    rep.preservedValues = parseValuesFromText(rep.extractedText);
    rep.summaryText =
      rep.language === 'HI'
        ? 'डेमो सारांश: ऊपर दिए गए सहेजे गए मान अपने प्रिंटेड संदर्भ दायरे (reference range) के साथ जांचने के लिए सुरक्षित रखे गए हैं। कृपया सटीक निष्कर्ष के लिए किसी योग्य डॉक्टर से परामर्श लें।'
        : 'Demo preview summary: The extracted numeric values above are preserved verbatim with their units and sample reference ranges. Review every value directly against your original report with a qualified physician — this educational preview is not a diagnosis.';
    rep.terminology = [
      { term: 'Hemoglobin', explanation: 'Oxygen-carrying protein inside red blood cells.' },
      { term: 'WBC Count', explanation: 'White blood cells involved in defending against infection.' },
    ];
    rep.questionsForDoctor = [
      'Are all of these values appropriate for my age and medical history?',
      'Should any test be repeated at my next checkup?',
    ];
    saveStore(store);
    return ok(rep);
  }
  const repMatch = path.match(/^\/reports\/(\d+)$/);
  if (method === 'DELETE' && repMatch) {
    const id = Number(repMatch[1]);
    store.reports = store.reports.filter((r) => r.id !== id);
    saveStore(store);
    return ok({ deleted: true });
  }

  // Admin
  if (method === 'GET' && path === '/admin/stats') {
    const hospitalsByType = {};
    store.hospitals.forEach((h) => {
      hospitalsByType[h.hospitalType] = (hospitalsByType[h.hospitalType] || 0) + 1;
    });
    const costRecordsByVerification = {};
    store.costs.forEach((c) => {
      costRecordsByVerification[c.verificationStatus] = (costRecordsByVerification[c.verificationStatus] || 0) + 1;
    });
    return ok({
      totalUsers: store.users.length,
      activeUsers: store.users.filter((u) => u.active).length,
      totalHospitals: store.hospitals.length,
      totalDoctors: store.doctors.length,
      totalTreatments: store.treatments.length,
      totalCostRecords: store.costs.length,
      sampleDemoRecords: store.costs.filter((c) => c.verificationStatus === 'SAMPLE_DEMO').length,
      totalReports: store.reports.length,
      hospitalsByType,
      costRecordsByVerification,
      recentActivity: store.activity.slice(0, 12),
    });
  }
  if (method === 'GET' && path === '/admin/users') return ok(store.users);
  if (method === 'GET' && path === '/admin/hospitals') return ok(store.hospitals);
  if (method === 'GET' && path === '/admin/doctors') return ok(store.doctors);
  if (method === 'GET' && path === '/admin/treatments') return ok(store.treatments);
  if (method === 'GET' && path === '/admin/costs') return ok(store.costs);
  if (method === 'GET' && path === '/admin/activity') return ok(store.activity);

  const userStatusMatch = path.match(/^\/admin\/users\/(\d+)\/(status|toggle-active)$/);
  if (method === 'PATCH' && userStatusMatch) {
    const u = store.users.find((x) => x.id === Number(userStatusMatch[1]));
    if (!u) return fail(404, 'User not found.');
    u.active = typeof body.active === 'boolean' ? body.active : !u.active;
    logActivity(store, 'USER_TOGGLE', me?.email, `Set ${u.email} active=${u.active}.`);
    saveStore(store);
    return ok(u);
  }

  // Explicit demo-mode location endpoints (clearly labeled SAMPLE_DEMO — never pretend to be live OpenStreetMap)
  if (method === 'GET' && path === '/location/reverse') {
    const lat = Number(params.lat);
    const lon = Number(params.lon);
    return ok({
      lat,
      lon,
      displayName: 'Bhopal, Madhya Pradesh, India (Demo Mode)',
      neighbourhood: 'Arera Colony',
      locality: 'Arera Colony',
      suburb: 'Arera Colony',
      city: 'Bhopal',
      state: 'Madhya Pradesh',
      postcode: '462016',
      country: 'India',
      source: 'SAMPLE_DEMO',
      cached: false,
    });
  }
  if (method === 'GET' && path === '/location/search') {
    const q = String(params.q || '').trim();
    if (!q) return fail(400, 'Please enter a location query.');
    return ok({
      query: q,
      results: [
        {
          lat: 23.2329,
          lon: 77.4195,
          displayName: `${q} — Bhopal Demo Center, Madhya Pradesh, India`,
          locality: 'MP Nagar',
          city: 'Bhopal',
          state: 'Madhya Pradesh',
          postcode: '462011',
          type: 'demo',
        },
      ],
      cached: false,
      status: 'OK',
      message: 'Explicit demo mode sample location (VITE_USE_MOCK=true).',
    });
  }
  if (method === 'GET' && path === '/location/nearby-hospitals') {
    const centerLat = Number(params.lat);
    const centerLon = Number(params.lon);
    const radiusKm = Number(params.radiusKm) || 5;
    const toRad = (d) => (d * Math.PI) / 180;
    const calcKm = (la1, lo1, la2, lo2) => {
      const a = Math.sin(toRad(la2 - la1) / 2) ** 2 +
        Math.cos(toRad(la1)) * Math.cos(toRad(la2)) * Math.sin(toRad(lo2 - lo1) / 2) ** 2;
      return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
    };
    const q = String(params.q || '').toLowerCase();
    const items = store.hospitals
      .filter((h) => h.latitude != null && h.longitude != null)
      .map((h) => ({
        id: `db-${h.id}`,
        source: 'DATABASE_DEMO',
        externalId: null,
        dbHospitalId: h.id,
        name: h.name,
        hospitalType: h.hospitalType,
        osmFacilityTag: null,
        address: h.address,
        locality: h.area,
        city: h.city,
        state: null,
        postcode: null,
        latitude: Number(h.latitude),
        longitude: Number(h.longitude),
        distanceKm: Number(calcKm(centerLat, centerLon, Number(h.latitude), Number(h.longitude)).toFixed(2)),
        phone: h.phone,
        website: h.website,
        emergencyTag: h.emergencyAvailable ? 'yes' : null,
        emergencyAvailable: h.emergencyAvailable,
        openingHours: null,
        open24x7: h.open24x7,
        specialties: h.specialties || [],
        facilities: h.facilities || [],
        description: h.description,
        verificationStatus: 'SAMPLE_DEMO',
        dataSource: h.dataSource || 'Sample Demo Directory',
        googleMapsDirectionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${h.latitude},${h.longitude}&travelmode=driving`,
        lastVerifiedAt: h.lastVerifiedAt,
      }))
      .filter((h) => h.distanceKm <= radiusKm)
      .filter((h) => !q || String(h.name || '').toLowerCase().includes(q) || String(h.locality || '').toLowerCase().includes(q))
      .sort((a, b) => a.distanceKm - b.distanceKm);

    return ok({
      centerLat,
      centerLon,
      radiusKm,
      totalCount: items.length,
      osmCount: 0,
      directoryVerifiedCount: 0,
      directoryDemoCount: items.length,
      osmStatus: 'UNAVAILABLE',
      osmMessage: 'Explicit demo mode is enabled (VITE_USE_MOCK=true); live OpenStreetMap Overpass queries are disabled.',
      cached: false,
      attribution: '© OpenStreetMap contributors',
      disclaimer: 'Demo mode sample records only — disable VITE_USE_MOCK to query real OpenStreetMap hospitals.',
      hospitals: items,
    });
  }

  if (method === 'GET' && path === '/location/search-hospitals') {
    const q = String(params.q || '').trim().toLowerCase();
    if (q.length < 2) return fail(400, 'Please enter at least 2 characters.');
    const items = store.hospitals
      .filter((h) => String(h.name || '').toLowerCase().includes(q) || String(h.area || '').toLowerCase().includes(q))
      .map((h) => ({
        id: `db-${h.id}`,
        source: 'DATABASE_DEMO',
        externalId: null,
        dbHospitalId: h.id,
        name: h.name,
        hospitalType: h.hospitalType,
        osmFacilityTag: null,
        address: h.address,
        locality: h.area,
        city: h.city,
        state: null,
        postcode: null,
        latitude: h.latitude != null ? Number(h.latitude) : null,
        longitude: h.longitude != null ? Number(h.longitude) : null,
        distanceKm: -1,
        phone: h.phone,
        website: h.website,
        emergencyTag: h.emergencyAvailable ? 'yes' : null,
        emergencyAvailable: h.emergencyAvailable,
        openingHours: null,
        open24x7: h.open24x7,
        specialties: h.specialties || [],
        facilities: h.facilities || [],
        description: h.description,
        verificationStatus: 'SAMPLE_DEMO',
        dataSource: h.dataSource || 'Sample Demo Directory',
        googleMapsDirectionsUrl: h.latitude != null && h.longitude != null
          ? `https://www.google.com/maps/dir/?api=1&destination=${h.latitude},${h.longitude}&travelmode=driving`
          : null,
        lastVerifiedAt: h.lastVerifiedAt,
      }));
    return ok({
      query: params.q,
      totalCount: items.length,
      osmCount: 0,
      directoryVerifiedCount: 0,
      directoryDemoCount: items.length,
      osmStatus: 'UNAVAILABLE',
      osmMessage: 'Explicit demo mode is enabled (VITE_USE_MOCK=true); live OpenStreetMap hospital name search is disabled.',
      provider: 'DEMO',
      cached: false,
      attribution: '© OpenStreetMap contributors',
      disclaimer: 'Demo mode sample records only — disable VITE_USE_MOCK for live OpenStreetMap results.',
      hospitals: items,
    });
  }

  return ok({});
}
