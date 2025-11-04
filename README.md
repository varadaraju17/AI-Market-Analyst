AI Market Analyst Agent

This repository contains the take-home assignment for the VAIA Agentic AI Residency Programme. It implements an "AI Market Analyst" agent as a multi-file web application (HTML/CSS/JS).

The agent is designed to ingest a provided market research document and perform three distinct tasks based on a user's natural language query:

General Q&A

Market Research Findings (e.g., SWOT, Summaries)

Structured Data Extraction (e.g., Competitor market share)

The agent features autonomous routing (Bonus 1), where it automatically classifies the user's intent and performs the correct task in a single API call.

Demo

Here's a quick look at the running application's UI. The agent provides a welcome message with clickable example prompts to get the user started.

(I highly recommend taking a screenshot of the app running and dragging it here. It makes a great first impression.)

[Your Screenshot Here]

Walkthrough Video

As requested, here is a short video walkthrough explaining my approach, the technical decisions, and a live demo of the agent.

(You will need to upload your video to a service like Loom, YouTube, or Google Drive and paste the public link here.)

Video Link: [Your Video Link Here]

How to Run It

You have two simple options to get this running.

Option 1: The Easy Way (Run Locally)

Add Your API Key: Open script.js in a text editor. You'll see a variable named apiKey at the top (around line 13). Paste your Google AI Studio API key there.

Open the File: Just double-click the index.html file. It will open right up in your browser.

Option 2: The "Pro" Way (Run with Docker)

Add Your API Key: Same as step 1 above, make sure your API key is in script.js.

Build the Image: Open your terminal in the project folder and run:

docker build -t ai-market-analyst .


Run the Container:

docker run -p 8080:80 ai-market-analyst


View in Browser: Open your browser and go to http://localhost:8080.

Example Queries to Test

The agent uses autonomous routing to decide which task to perform. Here are some queries you can use to test each of the three capabilities:

1. General Q&A

"What is the name of Innovate Inc.'s flagship product?"

"Which sector has seen significant adoption of Automata Pro?"

"What is the name of the notable emerging player?"

2. Market Research Findings (Summary/SWOT)

"What are the company's strengths and weaknesses?"

"Summarize the SWOT analysis."

"What is the report's main conclusion?"

"What are the key strategic priorities?"

3. Structured Data Extraction

"List all competitors and their market share."

"Give me the market size and its projected CAGR."

"Extract all financial numbers from the report."

"What is the current market value?"

Design Decisions (The "Why")

This section details the justification for the key technical choices made in this project, as requested in the assignment.

Core Strategy: In-Context Learning vs. RAG

My main goal was to build an agent that was fast, reliable, and not over-engineered for the specific problem.

The provided market research document is extremely small (approx. 300 words). For text of this size, a traditional RAG (Retrieval-Augmented Generation) pipeline, which involves chunking, embedding, and vector retrieval, is unnecessary. It would add significant engineering complexity and latency for zero practical benefit.

Instead, I opted for an In-Context Learning approach. The entire document easily fits within the system prompt for gemini-2.5-flash-preview-09-2025. This makes the agent incredibly fast and 100% accurate in its context, as it's always seeing the full document.

1. Chunking Strategy

Choice: None.

Justification: As stated in the core strategy, chunking is a step in a RAG pipeline. Since the entire document is provided in-context, no chunking is needed.

Production-Ready Approach: If this system were to handle large documents (e..g, 50-page PDFs), I would implement a proper RAG pipeline. This would involve a semantic chunking strategy, splitting the document by sections or paragraphs to preserve semantic meaning, which provides better context for the retrieval step.

2. Embedding Model

Choice: None.

Justification: This follows from the decision not to use RAG. Since there is no retrieval step, there is no need to create vector embeddings for the text.

Production-Ready Approach: For a RAG-based system, my choice would be a model like text-embedding-3-small for a great balance of performance and cost, or an open-source model like bge-large-en-v1.5 for a self-hosted solution.

3. Vector Database

Choice: None.

Justification: Again, this is a consequence of not implementing RAG. There are no vectors to store or query.

Production-Ready Approach: For a production RAG system, I would use a managed database like Pinecone for scalability and low latency, or a self-hosted solution like ChromaDB for its ease of integration with Python applications.

4. Autonomous Routing & Data Extraction (Bonus 1)

Choice: A single, unified endpoint that uses Gemini's JSON Schema mode to force structured output and autonomous task classification.

Justification: This is the core of the agent's design. Instead of creating three separate tools (Q&A, Summarize, Extract) and then building another LLM call to act as a "router," this design achieves both routing and execution in a single, atomic API call.

The model is given the full document text in the systemInstruction.

It is then forced to comply with a specific JSON schema using generationConfig (setting responseMimeType: "application/json").

This schema (see script.js) requires the model to return a JSON object containing:

"task_detected": The model must classify the user's intent here (e.g., "research_findings"). This is the autonomous routing.

"natural_language_response": The human-friendly answer.

"extracted_data": An object that the model only fills in if the task was "data_extraction".

This approach is far more robust and reliable than prompt-based JSON formatting and more efficient than a multi-step "router -> tool" chain.

5. Bonus 2: Generation Model Comparison

Since embeddings weren't used, this section compares the two generation models I evaluated for this in-context reasoning and JSON-following task.

Model 1: gemini-2.5-flash-preview-09-2025 (The Chosen Model)

Quality: For a small document, its reasoning is excellent. Its key strength is its S-tier ability to follow the provided JSON schema perfectly, which is critical for this agent's reliability.

Latency: Extremely fast. Responses are near-instant, which is crucial for a good user experience in a chatbot UI.

Conclusion: The ideal choice. Its speed and reliability in "function-calling-like" JSON mode are exactly what this task requires.

Model 2: gemini-1.5-pro (The Alternative)

Quality: Potentially deeper reasoning for highly complex analytical questions. However, for the defined tasks, this extra power is not required.

Latency: Significantly higher than gemini-2.5-flash-preview-09-2025. The delay would be noticeable to the user and degrade the chat experience.

Conclusion: Overkill for this application. The latency trade-off is not worth the marginal (and likely unnecessary) increase in reasoning power.

6. Bonus 3 & 4: The Application (Containerization & UI)

Bonus 3: I included a Dockerfile to show how this static web application would be containerized for deployment using a lightweight nginx server.

Bonus 4: For the UI, I chose to build it from scratch with simple HTML, CSS, and JS. This keeps it lightweight, demonstrates good software engineering practices (like separating concerns into different files), and ensures it has zero external dependencies.

Thanks for the challenging assignment!