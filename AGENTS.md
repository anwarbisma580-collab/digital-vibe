

# AGENTS.md

## Project Name
Personal AI Digital Twin Website

## Project Objective
Build a modern personal portfolio website that represents an individual's professional identity and acts as an AI-powered digital assistant.

## Technology Stack
- HTML5
- CSS3
- JavaScript
- JSON



Only introduce additional libraries or packages when they provide meaningful functionality.

## Website Sections
1. Hero Section
2. About Me
3. Skills
4. Professional Experience
7. Contact
8. AI Chat Assistant

## Design Requirements
- Colour theme and proportionality should be as:
  70% Jet Black(#050505),20% Amethyst(#3B0A6B),10% Cyan(#00E5FF)
- Minimalist but visually engaging.
- Dark-themed interface.
- High contrast.
- Modern and professional UI    
- Consistent visual identity across all sections.
- Use elegant serif typography for large headings.
- Use clean sans-serif typography for body text.
- Maintain consistent font sizes and weights.
- Use readable line spacing.
- Create clear heading hierarchies.
- Subtle purple gradients.
- Cyan glowing button borders.
- Use glassmorphism only where it improves the visual experience.
- Gentle transitions when opening and closing the chatbot.
- Soft shadows.
- Keep buttons touch-friendly.
- Avoid horizontal scrolling.
- Ensure buttons and links are easy to identify.
- Maintain readable text contrast.
- Don't use cyan text on every background.
- Responsive design
- Smooth animations
- Mobile-friendly layout
- Clean typography

## Coding Rules
- use .env file for storing API keys and sensitive credentials.
- Create a .env.example file containing the required environment variable names - - - - without actual credentials.
- Add .env and other sensitive environment files to .gitignore.
- Never hardcode API keys, passwords, tokens or private credentials into HTML, CSS, - - ovJavaScript or public JSON files.
- Maintain the specified section order.
- Use semantic HTML and reusable components.
- Ensure all navigation links and buttons work correctly.
- Implement smooth scrolling between sections.
- Make every section responsive across mobile, tablet, and desktop.
- Maintain consistent spacing, typography, colors, and visual hierarchy.
- Do not create unnecessary sections without a clear reason.
- Use placeholder content instead of inventing personal information
- Write clean and reusable code.
- Keep HTML, CSS and JavaScript separate.
- Use meaningful variable names.
- Only introduce additional libraries or packages when they provide meaningful functionality.
- Avoid unnecessary dependencies.
- Make all buttons functional.
- Test responsiveness.;/. ,


# AI Agent Workflow and Implementation Instructions

## Phase 1: Analyze Project Requirements

Before making any changes, carefully analyze the complete project requirements.

1. Inspect the existing project directory, folder structure, source files and dependencies.
2. Identify the existing technology stack and project configuration.
3. Review the provided profile.json file and understand its data structure.
4. Understand all required website sections and design specifications.
5. Analyze the chatbot's requirements and determine how it will access profile information.
6. Determine the technical approach for implementing the contact form and email delivery.
7. Identify potential compatibility, performance, security and responsiveness issues.

Do not overwrite existing files or change the technology stack without a valid reason.
Never invent personal information when profile data is unavailable.

## Phase 2: Create an Implementation Plan

Before writing or modifying code, create a structured implementation plan.
The plan should include:

- Project architecture and folder structure.
- Required reusable components.
- Frontend development approach.
- Profile data integration.
- Chatbot implementation strategy.
- Contact form and email integration.
- Responsive design strategy.
- Required dependencies and configuration.
- Testing and debugging procedures.

Ensure that every project requirement is addressed in the implementation plan.
Present the plan before making major architectural changes.

## Phase 3: Chatbot Implementation

Develop an AI-powered portfolio chatbot using profile.json as its primary source of personal information.
Requirements:

1. Load profile.json when the application initializes.
2. Use the profile data to answer questions about my name, background, skills, projects and contact information.
3. Provide natural, concise and relevant responses.
4. Make responses available as quickly as reasonably possible.
5. Restrict the chatbot to portfolio-related topics.
6. Never fabricate personal information, achievements, experience or skills.
7. If information is unavailable, clearly communicate that it is not provided.
8. in AI chat bot there should be welcome message and suggested questions and also a typing indicator when AI is generating response
10. Implement loading states and graceful error handling.
11. never expose API keys and secrets.

Use an appropriate AI API or conversational architecture for natural-language understanding. Keep API credentials secure and never expose secret keys in frontend code.

## Phase 4: Contact Section and Email Integration

Implement a fully functional and responsive contact section.

Requirements:

1. Retrieve the recipient email address dynamically from profile.json.
2. Include name, email and message fields.
3. Validate all required inputs.
4. Send messages to the configured recipient email address using a secure email delivery solution.
5. Include loading, success and error states.
6. Prevent duplicate submissions where appropriate.
7. Include a direct email link using the same email address.
8. Ensure API keys and email credentials remain on the server or in secure environment variables.
9. Never display a successful submission message unless the email service confirms success.

Do not use a non-functional contact form or pretend that an email has been delivered.

## Phase 5: Responsive Application Development

Ensure the entire application is fully responsive.
Test and optimize:

- Desktop computers.
- Laptops.
- Tablets.
- Mobile phones.

Every section and component must adapt correctly to different viewport sizes.
Pay particular attention to:

- Mobile navigation.
- Project card layouts.
- Contact form usability.
- Chatbot positioning and dimensions.
- Touch-friendly buttons and controls.

Prevent horizontal overflow, overlapping elements and broken layouts.

## Phase 6: Testing and Verification

After implementation:

1. Verify that every website section renders correctly.
2. Test all navigation links and interactive buttons.
3. Verify that profile.json loads successfully.
4. Ask the chatbot questions about different profile fields and verify its responses.
5. Test unrelated questions and missing information.
6. Test the contact form and verify actual email delivery.
7. Test form validation and error handling.
8. Check the application at different screen sizes.
9. Check browser console errors and terminal errors.
10. Fix identified issues before declaring the project complete.

## Final Execution Rule

Follow the implementation plan systematically.

Prioritize functionality, maintainability, security, accessibility and responsive behavior alongside visual quality.

Do not consider a feature complete simply because its interface looks correct. Verify that its actual functionality works.

Provide a concise summary of completed work, remaining configuration requirements and any unresolved issues.







