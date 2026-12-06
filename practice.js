(() => {
  'use strict';

  const state = {
    profile: null,
    isChatOpen: false,
    isChatLoading: false,
    isContactSubmitting: false,
    chatHistory: [],
  };

  const dom = {};

  function cacheDom() {
    dom.navBrandName = document.getElementById('nav-brand-name');
    dom.navToggle = document.getElementById('nav-toggle');
    dom.primaryNav = document.getElementById('primary-nav');
    dom.navLinks = Array.from(document.querySelectorAll('.nav-link'));
    dom.navOpenChat = document.getElementById('nav-open-chat');

    dom.profileErrorBanner = document.getElementById('profile-error-banner');

    dom.heroAvailabilityText = document.getElementById('hero-availability-text');
    dom.heroName = document.getElementById('hero-name');
    dom.heroRole = document.getElementById('hero-role');
    dom.heroTagline = document.getElementById('hero-tagline');
    dom.heroMeta = document.getElementById('hero-meta');
    dom.heroOpenChat = document.getElementById('hero-open-chat');
    dom.heroQuickPrompts = document.getElementById('hero-quick-prompts');

    dom.aboutShort = document.getElementById('about-short');
    dom.aboutFull = document.getElementById('about-full');
    dom.aboutCareerGoal = document.getElementById('about-career-goal');
    dom.aboutInterestsList = document.getElementById('about-interests-list');

    dom.skillsGrid = document.getElementById('skills-grid');
    dom.projectsGrid = document.getElementById('projects-grid');
    dom.educationList = document.getElementById('education-list');
    dom.learningList = document.getElementById('learning-list');

    dom.contactMessage = document.getElementById('contact-message');
    dom.contactEmailLink = document.getElementById('contact-email-link');
    dom.contactLocation = document.getElementById('contact-location');
    dom.contactPreferred = document.getElementById('contact-preferred');
    dom.socialLinksWrap = document.getElementById('social-links-wrap');
    dom.socialLinks = document.getElementById('social-links');

    dom.contactForm = document.getElementById('contact-form');
    dom.contactNameInput = document.getElementById('contact-name-input');
    dom.contactEmailInput = document.getElementById('contact-email-input');
    dom.contactMessageInput = document.getElementById('contact-message-input');
    dom.errorName = document.getElementById('error-name');
    dom.errorEmail = document.getElementById('error-email');
    dom.errorMessage = document.getElementById('error-message');
    dom.contactFormStatus = document.getElementById('contact-form-status');
    dom.contactSubmitBtn = document.getElementById('contact-submit-btn');

    dom.footerCopy = document.getElementById('footer-copy');

    dom.chatbotLauncher = document.getElementById('chatbot-launcher');
    dom.chatbotPanel = document.getElementById('chatbot-panel');
    dom.chatbotTitle = document.getElementById('chatbot-title');
    dom.chatbotSubtitle = document.getElementById('chatbot-subtitle');
    dom.chatbotMessages = document.getElementById('chatbot-messages');
    dom.chatbotSuggestions = document.getElementById('chatbot-suggestions');
    dom.chatbotTyping = document.getElementById('chatbot-typing');
    dom.chatbotForm = document.getElementById('chatbot-form');
    dom.chatbotInput = document.getElementById('chatbot-input');
    dom.chatbotSendBtn = document.getElementById('chatbot-send-btn');
    dom.chatbotCloseBtn = document.getElementById('chatbot-close-btn');
    dom.chatbotResetBtn = document.getElementById('chatbot-reset-btn');
  }

  function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (typeof text === 'string') el.textContent = text;
    return el;
  }

  function isSafeHttpUrl(url) {
    if (typeof url !== 'string' || !url.trim()) return false;
    try {
      const parsed = new URL(url.trim());
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }

  function formatLabel(key) {
    const labels = {
      github: 'GitHub',
      linkedin: 'LinkedIn',
      instagram: 'Instagram',
      portfolio: 'Portfolio',
    };
    return labels[key] || key.charAt(0).toUpperCase() + key.slice(1);
  }

  async function loadProfileData() {
    const response = await fetch('data/profile.json', { cache: 'no-cache' });
    if (!response.ok) {
      throw new Error(`Failed to load profile.json (${response.status})`);
    }
    return response.json();
  }

  function renderHero(profile) {
    const info = profile.personalInfo || {};
    const instructions = profile.chatbotInstructions || {};

    if (info.name) {
      document.title = `${info.name} — Personal AI Digital Twin`;
      dom.navBrandName.textContent = info.name;
      dom.heroName.textContent = info.name;
      dom.footerCopy.textContent = `${info.name} • Personal AI Digital Twin Portfolio`;
    }

    dom.heroAvailabilityText.textContent = info.availability || 'Portfolio Active';
    dom.heroRole.textContent = info.professionalTitle || '';
    dom.heroTagline.textContent = info.tagline || '';

    dom.heroMeta.replaceChildren();
    if (info.location) {
      dom.heroMeta.appendChild(createEl('span', 'meta-chip', `Location: ${info.location}`));
    }
    if (Array.isArray(info.languages) && info.languages.length > 0) {
      dom.heroMeta.appendChild(
        createEl('span', 'meta-chip', `Languages: ${info.languages.join(', ')}`)
      );
    }

    dom.heroQuickPrompts.replaceChildren();
    const prompts = Array.isArray(instructions.suggestedQuestions)
      ? instructions.suggestedQuestions.slice(0, 3)
      : [];

    prompts.forEach((question) => {
      const btn = createEl('button', 'quick-prompt-btn');
      btn.type = 'button';
      btn.appendChild(createEl('span', '', question));
      btn.appendChild(createEl('span', 'quick-prompt-arrow', '→'));
      btn.addEventListener('click', () => {
        openChatbot();
        sendChatQuestion(question);
      });
      dom.heroQuickPrompts.appendChild(btn);
    });
  }

  function renderAbout(profile) {
    const about = profile.about || {};
    dom.aboutShort.textContent = about.shortDescription || '';
    dom.aboutFull.textContent = about.fullDescription || '';
    dom.aboutCareerGoal.textContent = about.careerGoal || '';

    dom.aboutInterestsList.replaceChildren();
    if (Array.isArray(about.interests)) {
      about.interests.forEach((interest) => {
        dom.aboutInterestsList.appendChild(createEl('li', 'tag-item', interest));
      });
    }
  }

  function renderSkills(profile) {
    const categories = profile.technicalSkills || {};
    dom.skillsGrid.replaceChildren();

    Object.values(categories).forEach((category) => {
      if (!category || !Array.isArray(category.skills) || category.skills.length === 0) {
        return;
      }

      const card = createEl('article', 'glass-card skill-card');
      card.appendChild(createEl('h3', 'skill-card-title', category.title || 'Skills'));

      const hasDetailedLevels = category.skills.some(
        (item) => typeof item === 'object' && item !== null && item.name
      );

      if (hasDetailedLevels) {
        const list = createEl('ul', 'skill-items-list');
        category.skills.forEach((item) => {
          const row = createEl('li', 'skill-item-row');
          const name = typeof item === 'string' ? item : item.name;
          const level = typeof item === 'object' && item.level ? item.level : '';

          row.appendChild(createEl('span', 'skill-name', name));
          if (level) {
            const isLearning = level.toLowerCase().includes('learning');
            const badgeClass = isLearning
              ? 'skill-level-badge skill-level-learning'
              : 'skill-level-badge skill-level-foundational';
            row.appendChild(createEl('span', badgeClass, level));
          }
          list.appendChild(row);
        });
        card.appendChild(list);
      } else {
        const chipsWrap = createEl('div', 'skill-chips-wrap');
        category.skills.forEach((skillName) => {
          chipsWrap.appendChild(createEl('span', 'skill-chip', String(skillName)));
        });
        card.appendChild(chipsWrap);
      }

      dom.skillsGrid.appendChild(card);
    });
  }

  function renderProjectsAndLearning(profile) {
    const projects = Array.isArray(profile.projects) ? profile.projects : [];
    const education = Array.isArray(profile.education) ? profile.education : [];
    const learning = Array.isArray(profile.trainingAndLearning) ? profile.trainingAndLearning : [];

    // Projects
    dom.projectsGrid.replaceChildren();
    projects.forEach((project) => {
      const card = createEl('article', 'glass-card project-card');

      const topRow = createEl('div', 'project-top-row');
      const titleWrap = createEl('div');
      if (project.category) {
        titleWrap.appendChild(createEl('span', 'project-category', project.category));
      }
      titleWrap.appendChild(createEl('h4', 'project-title', project.name || 'Project'));
      topRow.appendChild(titleWrap);

      if (project.status) {
        topRow.appendChild(createEl('span', 'project-status-badge', project.status));
      }
      card.appendChild(topRow);

      if (project.description) {
        card.appendChild(createEl('p', 'project-description', project.description));
      }

      const detailsGrid = createEl('div', 'project-details-grid');

      if (Array.isArray(project.features) && project.features.length > 0) {
        const featCol = createEl('div');
        featCol.appendChild(createEl('h5', 'project-sublabel', 'Key Functionalities'));
        const featList = createEl('ul', 'project-features-list');
        project.features.forEach((feature) => {
          featList.appendChild(createEl('li', '', feature));
        });
        featCol.appendChild(featList);
        detailsGrid.appendChild(featCol);
      }

      if (Array.isArray(project.technologies) && project.technologies.length > 0) {
        const techCol = createEl('div');
        techCol.appendChild(createEl('h5', 'project-sublabel', 'Technologies Used'));
        const techList = createEl('div', 'tech-stack-list');
        project.technologies.forEach((tech) => {
          techList.appendChild(createEl('span', 'tech-pill', tech));
        });
        techCol.appendChild(techList);
        detailsGrid.appendChild(techCol);
      }

      card.appendChild(detailsGrid);

      const hasLiveUrl = isSafeHttpUrl(project.liveUrl);
      const hasGithubUrl = isSafeHttpUrl(project.githubUrl);

      if (project.deployment || hasLiveUrl || hasGithubUrl) {
        const footer = createEl('div', 'project-footer');
        footer.appendChild(
          createEl(
            'span',
            'project-deployment-note',
            project.deployment ? `Status: ${project.deployment}` : ''
          )
        );

        // Only render functional link buttons when valid URLs exist
        if (hasLiveUrl || hasGithubUrl) {
          const actions = createEl('div', 'project-actions');
          if (hasLiveUrl) {
            const liveLink = createEl('a', 'btn btn-cyan-outline', 'Live Site');
            liveLink.href = project.liveUrl.trim();
            liveLink.target = '_blank';
            liveLink.rel = 'noopener noreferrer';
            actions.appendChild(liveLink);
          }
          if (hasGithubUrl) {
            const codeLink = createEl('a', 'btn btn-secondary-amethyst', 'Source Code');
            codeLink.href = project.githubUrl.trim();
            codeLink.target = '_blank';
            codeLink.rel = 'noopener noreferrer';
            actions.appendChild(codeLink);
          }
          footer.appendChild(actions);
        }

        card.appendChild(footer);
      }

      dom.projectsGrid.appendChild(card);
    });

    // Education
    dom.educationList.replaceChildren();
    education.forEach((edu) => {
      const item = createEl('div', 'timeline-item');
      const inst = edu.campus ? `${edu.institution} (${edu.campus})` : edu.institution;
      item.appendChild(createEl('h4', 'timeline-title', edu.qualification || 'Education'));

      const metaParts = [inst, edu.field].filter(Boolean);
      item.appendChild(createEl('p', 'timeline-meta', metaParts.join(' — ')));

      const badgeParts = [edu.status, edu.completionYear].filter(Boolean);
      if (badgeParts.length > 0) {
        item.appendChild(createEl('span', 'timeline-badge', badgeParts.join(' • ')));
      }
      dom.educationList.appendChild(item);
    });

    // Continuous Learning
    dom.learningList.replaceChildren();
    learning.forEach((entry) => {
      const li = createEl('li', 'learning-item');
      li.appendChild(createEl('span', 'learning-name', entry.name || 'Course'));
      const statusText = [entry.status, entry.year].filter(Boolean).join(' • ');
      if (statusText) {
        li.appendChild(createEl('span', 'learning-status', statusText));
      }
      dom.learningList.appendChild(li);
    });
  }

  function renderContact(profile) {
    const contact = profile.contact || {};
    const info = profile.personalInfo || {};
    const social = profile.socialLinks || {};

    const email = contact.email || info.email || '';
    dom.contactMessage.textContent = contact.message || '';
    dom.contactLocation.textContent = contact.location || info.location || '';
    dom.contactPreferred.textContent = contact.preferredMethod || 'Email';

    if (email) {
      dom.contactEmailLink.textContent = email;
      dom.contactEmailLink.href = `mailto:${email}`;
    } else {
      dom.contactEmailLink.textContent = 'Not provided';
      dom.contactEmailLink.removeAttribute('href');
    }

    // Only render social links that have non-empty, valid URLs
    dom.socialLinks.replaceChildren();
    const validLinks = Object.entries(social).filter(([, url]) => isSafeHttpUrl(url));

    if (validLinks.length > 0) {
      validLinks.forEach(([key, url]) => {
        const a = createEl('a', 'social-link-btn', formatLabel(key));
        a.href = url.trim();
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        dom.socialLinks.appendChild(a);
      });
      dom.socialLinksWrap.hidden = false;
    } else {
      dom.socialLinksWrap.hidden = true;
    }
  }

  // =========================================================================
  // Navigation & Active Section Tracking
  // =========================================================================
  function setMobileNavOpen(isOpen) {
    dom.primaryNav.classList.toggle('is-open', isOpen);
    dom.navToggle.setAttribute('aria-expanded', String(isOpen));
  }

  function setupNavigation() {
    dom.navToggle.addEventListener('click', () => {
      const next = dom.navToggle.getAttribute('aria-expanded') !== 'true';
      setMobileNavOpen(next);
    });

    dom.navLinks.forEach((link) => {
      link.addEventListener('click', () => setMobileNavOpen(false));
    });

    document.addEventListener('click', (event) => {
      if (
        dom.primaryNav.classList.contains('is-open') &&
        !dom.primaryNav.contains(event.target) &&
        !dom.navToggle.contains(event.target)
      ) {
        setMobileNavOpen(false);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        setMobileNavOpen(false);
        if (state.isChatOpen) {
          closeChatbot();
        }
      }
    });

    const sections = Array.from(document.querySelectorAll('main > section[id]'));
    if ('IntersectionObserver' in window && sections.length > 0) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const id = entry.target.getAttribute('id');
            dom.navLinks.forEach((link) => {
              const matches = link.getAttribute('href') === `#${id}`;
              link.classList.toggle('active', matches);
            });
          });
        },
        { rootMargin: '-35% 0px -55% 0px', threshold: 0.01 }
      );
      sections.forEach((section) => observer.observe(section));
    }
  }

  // =========================================================================
  // Contact Form Validation & Submission
  // =========================================================================
  function clearContactFieldErrors() {
    dom.errorName.textContent = '';
    dom.errorEmail.textContent = '';
    dom.errorMessage.textContent = '';
  }

  function setContactStatus(type, text) {
    dom.contactFormStatus.hidden = !text;
    dom.contactFormStatus.textContent = text || '';
    dom.contactFormStatus.className = 'form-status';
    if (type === 'success') dom.contactFormStatus.classList.add('is-success');
    if (type === 'error') dom.contactFormStatus.classList.add('is-error');
  }

  function setContactSubmitting(submitting) {
    state.isContactSubmitting = submitting;
    dom.contactSubmitBtn.disabled = submitting;
    const label = dom.contactSubmitBtn.querySelector('.btn-label');
    const spinner = dom.contactSubmitBtn.querySelector('.btn-spinner');
    if (label) label.textContent = submitting ? 'Sending...' : 'Send Message';
    if (spinner) spinner.hidden = !submitting;
  }

  function validateContactInputs(name, email, message) {
    let valid = true;
    clearContactFieldErrors();

    if (name.length < 2) {
      dom.errorName.textContent = 'Please enter your name (at least 2 characters).';
      valid = false;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      dom.errorEmail.textContent = 'Please enter a valid email address.';
      valid = false;
    }

    if (message.length < 10) {
      dom.errorMessage.textContent = 'Please write a message of at least 10 characters.';
      valid = false;
    }

    return valid;
  }

  function setupContactForm() {
    dom.contactForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (state.isContactSubmitting) return;

      const name = dom.contactNameInput.value.trim();
      const email = dom.contactEmailInput.value.trim();
      const message = dom.contactMessageInput.value.trim();

      setContactStatus('', '');
      if (!validateContactInputs(name, email, message)) {
        return;
      }

      setContactSubmitting(true);
      try {
        const response = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, message }),
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok || !data.ok) {
          setContactStatus(
            'error',
            data.error || 'Failed to send your message. Please use the direct email link.'
          );
          return;
        }

        setContactStatus('success', data.message || 'Message delivered successfully.');
        dom.contactForm.reset();
        clearContactFieldErrors();
      } catch {
        setContactStatus(
          'error',
          'Could not reach the contact server. Please ensure the server is running or email directly.'
        );
      } finally {
        setContactSubmitting(false);
      }
    });
  }

  // =========================================================================
  // AI Chat Assistant
  // =========================================================================
  function appendChatMessage(role, text) {
    const bubbleClass =
      role === 'user'
        ? 'chat-bubble chat-bubble-user'
        : role === 'error'
          ? 'chat-bubble chat-bubble-error'
          : 'chat-bubble chat-bubble-assistant';

    const bubble = createEl('div', bubbleClass, text);
    dom.chatbotMessages.appendChild(bubble);
    dom.chatbotMessages.scrollTop = dom.chatbotMessages.scrollHeight;
  }

  function setChatLoading(loading) {
    state.isChatLoading = loading;
    dom.chatbotTyping.hidden = !loading;
    dom.chatbotInput.disabled = loading;
    dom.chatbotSendBtn.disabled = loading;
    if (loading) {
      dom.chatbotMessages.scrollTop = dom.chatbotMessages.scrollHeight;
    }
  }

  function openChatbot() {
    state.isChatOpen = true;
    dom.chatbotPanel.classList.add('is-open');
    dom.chatbotPanel.setAttribute('aria-hidden', 'false');
    dom.chatbotLauncher.setAttribute('aria-expanded', 'true');
    setMobileNavOpen(false);
    setTimeout(() => dom.chatbotInput.focus(), 180);
  }

  function closeChatbot() {
    state.isChatOpen = false;
    dom.chatbotPanel.classList.remove('is-open');
    dom.chatbotPanel.setAttribute('aria-hidden', 'true');
    dom.chatbotLauncher.setAttribute('aria-expanded', 'false');
  }

  function resetChatbot() {
    state.chatHistory = [];
    dom.chatbotMessages.replaceChildren();
    const welcome =
      state.profile?.chatbotInstructions?.welcomeMessage ||
      "Hi! Ask me anything about Bisma's skills, projects, or contact details.";
    appendChatMessage('assistant', welcome);
  }

  function renderChatbotConfig(profile) {
    const instructions = profile.chatbotInstructions || {};
    dom.chatbotTitle.textContent = instructions.assistantName || 'AI Assistant';
    dom.chatbotSubtitle.textContent = 'Grounded in portfolio profile';

    dom.chatbotSuggestions.replaceChildren();
    const suggestions = Array.isArray(instructions.suggestedQuestions)
      ? instructions.suggestedQuestions
      : [];

    suggestions.forEach((question) => {
      const chip = createEl('button', 'suggestion-chip', question);
      chip.type = 'button';
      chip.addEventListener('click', () => sendChatQuestion(question));
      dom.chatbotSuggestions.appendChild(chip);
    });

    resetChatbot();
  }

  async function sendChatQuestion(rawText) {
    const question = rawText.trim();
    if (!question || state.isChatLoading) return;

    appendChatMessage('user', question);
    dom.chatbotInput.value = '';
    setChatLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: question,
          history: state.chatHistory.slice(-6),
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.reply) {
        throw new Error(data.error || 'Assistant could not generate a response.');
      }

      state.chatHistory.push({ role: 'user', text: question });
      state.chatHistory.push({ role: 'assistant', text: data.reply });
      appendChatMessage('assistant', data.reply);
    } catch (err) {
      appendChatMessage(
        'error',
        err.message || 'Unable to connect to the assistant right now. Please try again.'
      );
    } finally {
      setChatLoading(false);
      if (state.isChatOpen) {
        dom.chatbotInput.focus();
      }
    }
  }

  function setupChatbot() {
    dom.chatbotLauncher.addEventListener('click', () => {
      if (state.isChatOpen) {
        closeChatbot();
      } else {
        openChatbot();
      }
    });

    dom.navOpenChat.addEventListener('click', openChatbot);
    dom.heroOpenChat.addEventListener('click', openChatbot);
    dom.chatbotCloseBtn.addEventListener('click', closeChatbot);
    dom.chatbotResetBtn.addEventListener('click', resetChatbot);

    dom.chatbotForm.addEventListener('submit', (event) => {
      event.preventDefault();
      sendChatQuestion(dom.chatbotInput.value);
    });
  }

  // =========================================================================
  // Initialization
  // =========================================================================
  async function init() {
    cacheDom();
    setupNavigation();
    setupContactForm();
    setupChatbot();

    try {
      const profile = await loadProfileData();
      state.profile = profile;
      renderHero(profile);
      renderAbout(profile);
      renderSkills(profile);
      renderProjectsAndLearning(profile);
      renderContact(profile);
      renderChatbotConfig(profile);
    } catch (error) {
      console.error('Initialization error:', error);
      dom.profileErrorBanner.hidden = false;
      dom.profileErrorBanner.textContent =
        'Unable to load portfolio data (data/profile.json). Please make sure the local server is running.';
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
