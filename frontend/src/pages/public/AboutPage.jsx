import React from 'react';
import { Database, Lock, MapPin, ShieldAlert, Sparkles } from 'lucide-react';
import { DisclaimerBanner, PageHeader } from '../../components/UI.jsx';

export default function AboutPage() {
  return (
    <div className="w-full px-4 py-10 sm:px-6 lg:px-8 xl:px-10 fade-in space-y-8">
      <PageHeader
        eyebrow="Trust & Transparency"
        title="About HealthNavigator AI"
        subtitle="Making healthcare discovery, cost awareness, and personal health organization clearer, safer, and more transparent—starting in Bhopal, Madhya Pradesh."
      />

      <DisclaimerBanner variant="emergency" title="Medical Emergency Guidance (India)">
        Never delay emergency care while using any app or AI assistant. If you or someone nearby experiences chest pain, difficulty breathing, unconsciousness, stroke signs, or severe bleeding, call <strong>108</strong> (Ambulance) or <strong>112</strong> (National Emergency) immediately.
      </DisclaimerBanner>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="hn-card p-6 space-y-2.5">
          <div className="h-10 w-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center">
            <Sparkles className="h-5 w-5" />
          </div>
          <h2 className="text-base font-bold text-slate-900">Responsible AI Assistance</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Our assistant and report summarizer use configurable Groq API models with strict system safety guardrails: no confirmed diagnoses, no medicine prescriptions or dosage changes, and automatic emergency warning detection in both English and Hindi.
          </p>
        </div>

        <div className="hn-card p-6 space-y-2.5">
          <div className="h-10 w-10 rounded-xl bg-clinical-50 text-clinical-600 flex items-center justify-center">
            <Database className="h-5 w-5" />
          </div>
          <h2 className="text-base font-bold text-slate-900">Honest, Labeled Data</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Real hospital quotations and directory listings require verification. During initial demonstration in Bhopal, records are clearly tagged <code>SAMPLE_DEMO</code>. We do not generate fake ratings, fake rankings, or fabricated real-world phone numbers.
          </p>
        </div>

        <div className="hn-card p-6 space-y-2.5">
          <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <Lock className="h-5 w-5" />
          </div>
          <h2 className="text-base font-bold text-slate-900">Security & Document Privacy</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Passwords use BCrypt hashing, sessions use signed JWT tokens, admin operations require <code>ROLE_ADMIN</code>, and uploaded medical reports are validated by file signature, stored privately outside public web roots, automatically purged after the retention window, and deletable anytime.
          </p>
        </div>

        <div className="hn-card p-6 space-y-2.5">
          <div className="h-10 w-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
            <MapPin className="h-5 w-5" />
          </div>
          <h2 className="text-base font-bold text-slate-900">Open Technology Stack</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Built strictly with React, Vite, Tailwind CSS, Leaflet + OpenStreetMap, Java 21, Spring Boot 3.x, Spring Security, Spring Data JPA, MySQL 8, Groq API, and Tesseract OCR + Apache PDFBox.
          </p>
        </div>
      </div>

      <div className="hn-card p-6">
        <div className="flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-sm text-slate-600 space-y-2 leading-relaxed">
            <h3 className="font-bold text-slate-900">Sample Data Disclosure</h3>
            <p>
              All initial hospital pins in Bhopal represent approximate neighborhood centers (such as Arera Colony, TT Nagar, Kolar Road, MP Nagar, Shahpura, Rani Kamlapati Area, Bairagarh, and Idgah Hills) solely to demonstrate map discovery and comparison features. Contact fields and doctor profiles are marked as sample demonstration records.
            </p>
            <div className="pt-2 flex flex-wrap gap-2">
              {['Arera Colony', 'TT Nagar', 'Kolar Road', 'MP Nagar', 'Shahpura', 'Rani Kamlapati Area', 'Bairagarh', 'Idgah Hills'].map((area) => (
                <span key={area} className="rounded-full bg-slate-100 border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700">
                  {area}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
