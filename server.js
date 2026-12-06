const path = require('path');
const fs = require('fs');
const express = require('express');
const nodemailer = require('nodemailer');
require('dotenv').config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = __dirname;
const PROFILE_PATH = path.join(ROOT_DIR, 'data', 'profile.json');

app.use(express.json({ limit: '64kb' }));
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }
  return next(err);
});

// Basic in-memory submission tracking to prevent duplicate/rapid-fire contact submissions
const recentSubmissions = new Map();
const DUPLICATE_WINDOW_MS = 30 * 1000;

function loadProfile() {
  const raw = fs.readFileSync(PROFILE_PATH, 'utf8');
  return JSON.parse(raw);
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Explicitly serve only public frontend assets (never expose .env, server.js, or package.json)
app.get('/', (req, res) => {
  res.sendFile(path.join(ROOT_DIR, 'twin.html'));
});

app.get('/twin.html', (req, res) => {
  res.sendFile(path.join(ROOT_DIR, 'twin.html'));
});

app.get('/set.css', (req, res) => {
  res.sendFile(path.join(ROOT_DIR, 'set.css'));
});

app.get('/practice.js', (req, res) => {
  res.sendFile(path.join(ROOT_DIR, 'practice.js'));
});

app.get('/data/profile.json', (req, res) => {
  res.sendFile(PROFILE_PATH);
});

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(process.env.AI_API_KEY && process.env.AI_API_KEY.trim()),
    emailConfigured: Boolean(
      process.env.SMTP_USER &&
      process.env.SMTP_USER.trim() &&
      process.env.SMTP_PASS &&
      process.env.SMTP_PASS.trim()
    ),
  });
});

function buildSystemPrompt(profile) {
  const instructions = profile.chatbotInstructions || {};
  const rules = Array.isArray(instructions.responseRules)
    ? instructions.responseRules.map((r) => `- ${r}`).join('\n')
    : '';
  const topics = Array.isArray(instructions.allowedTopics)
    ? instructions.allowedTopics.join(', ')
    : '';

  return [
    `You are ${instructions.assistantName || "Bisma's AI Assistant"}.`,
    `Purpose: ${instructions.purpose || 'Answer visitor questions about the portfolio profile.'}`,
    `Allowed topics: ${topics}.`,
    'Strict response rules:',
    rules,
    '- Never invent formal work experience, employers, degrees, projects, URLs, or metrics that are not explicitly present in the profile JSON.',
    '- Keep answers concise (2-5 sentences unless listing requested items), friendly, and professional.',
    '',
    'Authoritative Profile JSON:',
    JSON.stringify(profile, null, 2),
  ].join('\n');
}

async function callConfiguredAI(message, history, profile) {
  const apiKey = (process.env.AI_API_KEY || '').trim();
  if (!apiKey) {
    return null;
  }

  const provider = (process.env.AI_PROVIDER || 'gemini').trim().toLowerCase();
  const systemPrompt = buildSystemPrompt(profile);
  const safeHistory = Array.isArray(history)
    ? history
        .filter(
          (item) =>
            item &&
            (item.role === 'user' || item.role === 'assistant') &&
            typeof item.text === 'string' &&
            item.text.trim().length > 0
        )
        .slice(-6)
    : [];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    if (provider === 'openai') {
      const model = (process.env.AI_MODEL || 'gpt-4o-mini').trim();
      const messages = [
        { role: 'system', content: systemPrompt },
        ...safeHistory.map((m) => ({ role: m.role, content: m.text })),
        { role: 'user', content: message },
      ];

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.3,
          max_tokens: 350,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`OpenAI API error: ${response.status}`);
      }

      const data = await response.json();
      const reply = data?.choices?.[0]?.message?.content?.trim();
      if (!reply) throw new Error('Empty AI response');
      return reply;
    }

    // Default provider: Gemini API
    const model = (process.env.AI_MODEL || 'gemini-2.5-flash').trim();
    const contents = [
      ...safeHistory.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.text }],
      })),
      { role: 'user', parts: [{ text: message }] },
    ];

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 350,
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.status}`);
    }

    const data = await response.json();
    const reply = data?.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || '')
      .join('')
      .trim();

    if (!reply) throw new Error('Empty AI response');
    return reply;
  } finally {
    clearTimeout(timeout);
  }
}

function generateProfileFallbackReply(rawMessage, profile) {
  const q = rawMessage.toLowerCase().trim();
  const info = profile.personalInfo || {};
  const about = profile.about || {};
  const skills = profile.technicalSkills || {};
  const projects = Array.isArray(profile.projects) ? profile.projects : [];
  const education = Array.isArray(profile.education) ? profile.education : [];
  const learning = Array.isArray(profile.trainingAndLearning) ? profile.trainingAndLearning : [];
  const contact = profile.contact || {};
  const social = profile.socialLinks || {};

  // Check for unavailable / unprovided personal details first
  const missingInfoKeywords = [
    'phone',
    'mobile',
    'whatsapp',
    'number',
    'address',
    'street',
    'salary',
    'rate',
    'price',
    'age',
    'born',
    'birthday',
    'gpa',
    'cgpa',
    'marks',
    'grade',
    'percentage',
    'resume',
    'cv',
    'github',
    'instagram',
    'twitter',
    'facebook',
    'live link',
    'live url',
    'source code',
    'repo',
  ];
  if (missingInfoKeywords.some((kw) => q.includes(kw))) {
    const email = contact.email || info.email;
    return `That specific detail has not been provided in ${info.name || 'Bisma'}'s portfolio profile. If you would like to ask directly, you can reach her at ${email}.`;
  }

  // Formal employment / job history check (must not invent work experience)
  if (
    /\b(work experience|employment|previous job|jobs|companies|employer|worked at|internship)\b/.test(
      q
    )
  ) {
    return `${info.name} is an ${info.professionalTitle} and has not listed formal employment history in her profile. Instead, her portfolio highlights hands-on practice—including her Commercial Website project—alongside her education and ongoing learning in React.js, Vibe Engineering, and the Agentic AI Course (2026).`;
  }

  // Greetings
  if (/^(hi|hello|hey|assalam|salam|good morning|good evening|greetings)\b/.test(q)) {
    return `${profile.chatbotInstructions?.welcomeMessage || `Hi! I'm ${info.name}'s AI Assistant.`} You can ask about her skills, React.js learning journey, Commercial Website project, education, or contact details.`;
  }

  // Contact & availability
  if (/\b(contact|email|reach|message|hire|freelance|collaborat(e|ing|ion|ions)?|linkedin|location|where|based|availability|available)\b/.test(q)) {
    const parts = [];
    if (contact.email || info.email) {
      parts.push(`You can contact ${info.name} by email at ${contact.email || info.email}.`);
    }
    if (info.availability) {
      parts.push(`She is ${info.availability.charAt(0).toLowerCase() + info.availability.slice(1)}.`);
    }
    if (info.location) {
      parts.push(`She is based in ${info.location}.`);
    }
    if (social.linkedin) {
      parts.push(`Her LinkedIn profile is also linked in the Contact section.`);
    }
    return parts.join(' ');
  }

  // React.js specifically
  if (/\breact(\.js)?\b/.test(q)) {
    return `Yes! ${info.name} is currently learning React.js and practicing Vibe Engineering with React.js. In her profile, React.js is listed as "Currently Learning" rather than a mastered professional skill, and she is actively building on her foundational HTML5, CSS3, and JavaScript knowledge.`;
  }

  // AI tools & Agentic AI
  if (/\b(ai|copilot|antigravity|prompt|vibe|agentic)\b/.test(q)) {
    const aiTools = skills.aiAndDevelopmentTools?.skills || [];
    return `${info.name} works with AI-assisted development tools including ${aiTools.join(', ')}. She is also enrolled in an Agentic AI Course (2026) and practices Prompt Engineering and Vibe Engineering with React.js.`;
  }

  // Projects & implemented functionalities
  if (/\b(project|projects|commercial|website|cart|dynamic|feature|features|functionality|functionalities|built|portfolio|implement|implemented|implementing)\b/.test(q)) {
    if (projects.length === 0) {
      return 'No projects have been provided in the profile yet.';
    }
    const p = projects[0];
    const features = Array.isArray(p.features) ? p.features.join(', ') : '';
    const techs = Array.isArray(p.technologies) ? p.technologies.join(', ') : '';
    return `She built a "${p.name}" (${p.status}) using ${techs}. Key implemented functionalities include: ${features}. ${p.description}`;
  }

  // Frontend & technical skills
  if (/\b(skill|skills|frontend|html|html5|css|css3|javascript|tech|stack|canva|powerpoint|word|soft|creative|tools)\b/.test(q)) {
    const fe = (skills.frontendDevelopment?.skills || [])
      .map((s) => `${s.name} (${s.level})`)
      .join(', ');
    const dev = (skills.developmentSkills?.skills || []).join(', ');
    const creative = (skills.creativeTools?.skills || []).join(', ');
    const soft = (skills.softSkills?.skills || []).join(', ');

    if (q.includes('creative') || q.includes('canva') || q.includes('powerpoint') || q.includes('word')) {
      return `Her creative and productivity tools include: ${creative}.`;
    }
    if (q.includes('soft') || q.includes('communication') || q.includes('professional skill')) {
      return `Her professional skills include: ${soft}.`;
    }
    return `${info.name}'s frontend development skills are ${fe}. Her development practices include ${dev}. She also uses creative tools (${creative}) and brings professional skills like ${soft}.`;
  }

  // Education & courses
  if (/\b(education|school|college|study|studying|matric|matriculation|intermediate|course|courses|training|learn|learning|goal|career|interest|interests)\b/.test(q)) {
    const eduText = education
      .map((e) => `${e.qualification}${e.field ? ` in ${e.field}` : ''} at ${e.institution} (${e.status}${e.completionYear ? `, ${e.completionYear}` : ''})`)
      .join('; ');
    const learnText = learning
      .map((l) => `${l.name} (${l.status}${l.year ? `, ${l.year}` : ''})`)
      .join(', ');
    return `Education: ${eduText}. Ongoing learning & training: ${learnText}.${about.careerGoal ? ` Career goal: ${about.careerGoal}` : ''}`;
  }

  // Who is Bisma / general introduction
  if (
    /\b(who\s+is\s+(she|bisma)|who\s+are\s+you|about\s+(her|bisma|yourself)|introduce|introduction|herself|background|language|languages)\b/.test(
      q
    ) ||
    q === 'bisma' ||
    q === 'bisma anwar'
  ) {
    const langs = Array.isArray(info.languages) ? info.languages.join(' and ') : '';
    const shortDesc = (about.shortDescription || '').replace(/^I am\s+/i, 'She is ');
    const goal = about.careerGoal
      ? `Her career goal is ${about.careerGoal.charAt(0).toLowerCase() + about.careerGoal.slice(1)}`
      : '';
    return `${info.name} is an ${info.professionalTitle} based in ${info.location}${langs ? ` who speaks ${langs}` : ''}. ${shortDesc} ${goal}`.trim();
  }

  // Off-topic redirect
  return `I'm ${info.name}'s portfolio assistant, so I can only answer questions about her background, skills, React.js and AI-assisted development learning journey, Commercial Website project, education, or contact information. Try asking one of the suggested questions below, or email her at ${contact.email || info.email}!`;
}

app.post('/api/chat', async (req, res) => {
  try {
    const { message, history } = req.body || {};
    if (typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Please enter a valid message.' });
    }
    const cleanMessage = message.trim().slice(0, 1000);
    const profile = loadProfile();

    try {
      const aiReply = await callConfiguredAI(cleanMessage, history, profile);
      if (aiReply) {
        return res.json({ reply: aiReply, source: 'ai' });
      }
    } catch (aiError) {
      console.warn('AI API unavailable, falling back to profile knowledge engine:', aiError.message);
    }

    const fallbackReply = generateProfileFallbackReply(cleanMessage, profile);
    return res.json({ reply: fallbackReply, source: 'profile-fallback' });
  } catch (err) {
    console.error('Chat endpoint error:', err);
    return res.status(500).json({ error: 'Unable to process your question right now.' });
  }
});

app.post('/api/contact', async (req, res) => {
  try {
    const { name, email, message } = req.body || {};
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim() : '';
    const cleanMessage = typeof message === 'string' ? message.trim() : '';

    if (cleanName.length < 2 || cleanName.length > 100) {
      return res.status(400).json({ error: 'Please provide your name (at least 2 characters).' });
    }
    if (!isValidEmail(cleanEmail) || cleanEmail.length > 150) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (cleanMessage.length < 10 || cleanMessage.length > 3000) {
      return res.status(400).json({ error: 'Please enter a message of at least 10 characters.' });
    }

    const submissionKey = `${cleanEmail.toLowerCase()}::${cleanMessage}`;
    const lastSentAt = recentSubmissions.get(submissionKey);
    if (lastSentAt && Date.now() - lastSentAt < DUPLICATE_WINDOW_MS) {
      return res.status(429).json({
        error: 'Duplicate submission detected. Your message was just received—please wait a moment before sending again.',
      });
    }

    const profile = loadProfile();
    const recipientEmail = profile?.contact?.email || profile?.personalInfo?.email;
    if (!recipientEmail || !isValidEmail(recipientEmail)) {
      return res.status(500).json({ error: 'Recipient email address is not configured in profile.json.' });
    }

    const smtpUser = (process.env.SMTP_USER || '').trim();
    const smtpPass = (process.env.SMTP_PASS || '').trim();
    const smtpHost = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
    const smtpPort = Number(process.env.SMTP_PORT) || 587;
    const smtpSecure = String(process.env.SMTP_SECURE || 'false').toLowerCase() === 'true';
    const fromName = (process.env.SMTP_FROM_NAME || 'Portfolio Contact Form').trim();

    if (!smtpUser || !smtpPass) {
      return res.status(503).json({
        error: `Email service is not configured yet on the server. Please reach out directly at ${recipientEmail}.`,
      });
    }

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpSecure,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    await transporter.sendMail({
      from: `"${fromName}" <${smtpUser}>`,
      to: recipientEmail,
      replyTo: cleanEmail,
      subject: `Portfolio Inquiry from ${cleanName}`,
      text: [
        `New message from your Personal AI Digital Twin Website`,
        `Name: ${cleanName}`,
        `Email: ${cleanEmail}`,
        '',
        'Message:',
        cleanMessage,
      ].join('\n'),
    });

    recentSubmissions.set(submissionKey, Date.now());
    for (const [key, ts] of recentSubmissions.entries()) {
      if (Date.now() - ts > DUPLICATE_WINDOW_MS) {
        recentSubmissions.delete(key);
      }
    }

    return res.json({
      ok: true,
      message: `Thank you, ${cleanName}! Your message has been delivered to ${recipientEmail}.`,
    });
  } catch (err) {
    console.error('Contact endpoint error:', err);
    return res.status(502).json({
      error: 'Could not deliver your email through the mail server. Please try again or use the direct email link.',
    });
  }
});

app.listen(PORT, () => {
  console.log(`Personal AI Digital Twin server running at http://localhost:${PORT}`);
});
