# Plotwise Dimension Compass

Create a modern, professional, fully responsive web application called PlotWise AI.

PROJECT DESCRIPTION

PlotWise AI is an AI-powered architectural assistant designed for architecture students, architects, interior designers, and construction professionals.

The main purpose is to help users find architectural dimensions, understand room planning parameters, and perform basic architectural calculations.

Users should be able to ask questions in Russian or Kazakh and receive clear, structured answers.

The website must look like a real professional architecture technology startup, not a generic chatbot.

1. DESIGN AND VISUAL STYLE

Create a premium minimalist architecture-inspired interface.

Color palette:

Dark navy: #172D45

Primary blue: #4B83B7

Light blue: #DCEAF5

White: #FFFFFF

Light gray: #F2F5F8

Design requirements:

Clean and spacious layouts.

Modern typography.

Rounded cards and buttons.

Subtle shadows.

Smooth hover effects.

Elegant transitions.

Architectural line drawings and geometric illustrations.

Professional dashboard appearance.

Avoid excessive gradients, bright colors, and unnecessary decorations.

2. NAVIGATION

Create a navigation bar with:

PlotWise AI logo.

Home.

AI Assistant.

Dimensions Library.

Calculator.

Language switcher (RU / KZ).

The navigation must work correctly.

3. HOME PAGE

Create an attractive landing page.

Main heading:
"Design Smarter. Build Better."

Subtitle:
"Your intelligent assistant for architectural dimensions and planning."

Add a prominent button:
"Start Designing"

When clicked, it should open the AI Assistant page.

Add three feature cards:

AI Architectural Assistant.

Architectural Dimensions Library.

Smart Measurement Calculator.

Include a modern architectural illustration or building blueprint visual.

4. AI ASSISTANT PAGE

This is the most important feature.

Create a clean chatbot interface.

The interface should include:

Chat message history.

A large text input.

Send button.

New Chat button.

Suggested questions.

AI response cards.

Suggested questions:

What are typical bedroom dimensions?

What are standard door dimensions?

How do I calculate room area?

What should I consider when designing stairs?

What are common corridor dimensions?

The AI should:

Understand architectural questions.

Respond in the language selected by the user.

Provide structured and easy-to-understand answers.

Explain measurements and calculations.

Distinguish recommended dimensions from legally required dimensions.

Ask clarifying questions when necessary.

Never invent building regulations or claim unsupported measurements are legally mandatory.

When a regulatory question is asked, show the source document and applicable clause if available. If no verified source is available, clearly state that the information needs verification.

IMPORTANT: Do not create fake AI responses or pretend that a live AI API is connected. Build the chat interface so it can be connected to a real AI model later. If a demo mode is used, clearly label it as demo mode.

5. DIMENSIONS LIBRARY

Create a searchable architectural reference library.

Categories:

Bedrooms and living rooms.

Kitchens and bathrooms.

Doors and windows.

Stairs and corridors.

Furniture and ergonomics.

Public buildings.

Each category should have attractive cards.

Each reference entry should display:

Element name.

Measurement.

Unit (meters or centimeters).

Short explanation.

Source or reference status.

Allow users to search and filter categories.

Do not invent regulatory values. Clearly label illustrative examples and verified normative information separately.

6. CALCULATOR

Create a working architectural calculator.

Include:

Length input.

Width input.

Area calculation.

Volume calculation using length, width, and height.

Unit labels.

Use real mathematical calculations.

Display results in a clean result card.

Validate inputs and prevent invalid values.

7. MULTILINGUAL SUPPORT

Implement a working language switcher.

Languages:

Russian.

Kazakh.

All navigation, headings, buttons, descriptions, placeholders, and system messages must change when the user switches languages.

Remember the selected language while navigating between pages.

8. RESPONSIVENESS

The website must work on:

Desktop.

Laptop.

Tablet.

Mobile phones.

Use a responsive navigation menu for smaller screens.

9. FUNCTIONAL REQUIREMENTS

All navigation links and buttons must work.

Search must filter library entries.

Calculator must perform real calculations.

Chat interface must support sending messages and displaying responses.

New Chat must clear the current conversation.

Language switching must update the interface.

Use reusable components and clean code.

10. FINAL GOAL

Create a polished and professional MVP of PlotWise AI.

Prioritize simplicity, usability, architectural identity, and a high-quality visual design.

The website should look convincing enough to be presented as a university startup project.

Start by building the complete frontend and functional demo interactions. Keep the architecture ready for future integration with a real AI API and a verified architectural knowledge base.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://plotwise-dimension-compass.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/0ce8363d-62b0-5813-83a8-4ed4d77bcf52).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
